"""The weekly update: fetch, rebuild, check, commit. It never pushes.

The new data is built and checked in private/.incoming first. The old data stays in place unless everything passes.
"""
import argparse, json, re, shutil, subprocess, sys
from pathlib import Path

import build_site, check, check_structure, fetch_fpl

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'private'
STAGE = PRIVATE / '.incoming'


def league_id(arg):
    cfg = PRIVATE / 'config.json'
    if not arg and cfg.exists():
        arg = str(json.loads(cfg.read_text(encoding='utf-8'))['league'])
    while not (arg or '').isdigit():
        arg = input('League ID (the number in the league page address on the FPL site): ').strip()
    PRIVATE.mkdir(exist_ok=True)
    cfg.write_text(json.dumps({'league': int(arg)}), encoding='utf-8')
    return int(arg)


def git(*a):
    return subprocess.run(['git', *a], cwd=ROOT, capture_output=True, text=True, encoding='utf-8')


def private_identity():
    """Commits here use a GitHub no-reply address, and run the checks before any push. This folder only."""
    git('config', 'core.hooksPath', 'scripts/hooks')
    if not check.SAFE_EMAIL.match(git('config', '--local', 'user.email').stdout.strip()):
        m = re.search(r'github\.com[/:]([\w-]+)/', git('remote', 'get-url', 'origin').stdout)
        if m:
            git('config', '--local', 'user.name', m[1])
            git('config', '--local', 'user.email', f'{m[1]}@users.noreply.github.com')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--league')
    ap.add_argument('--no-commit', action='store_true')
    ap.add_argument('--no-fetch', action='store_true', help='rebuild from the raw file already in private/raw')
    a = ap.parse_args()
    private_identity()
    league = None if a.no_fetch else league_id(a.league)
    shutil.rmtree(STAGE, ignore_errors=True)
    (STAGE / 'raw').mkdir(parents=True)

    print('1. Fetching' if not a.no_fetch else '1. Using the saved download')
    if a.no_fetch:
        raw = json.loads((PRIVATE / 'raw' / 'banter_league_raw.json').read_text(encoding='utf-8'))
    else:
        raw = fetch_fpl.fetch(league)
    bad = check_structure.problems(raw)
    if bad:
        raise fetch_fpl.FetchError('The FPL data has changed shape:\n  ' + '\n  '.join(bad))
    with open(STAGE / 'raw' / 'banter_league_raw.json', 'w', encoding='utf-8') as f:
        json.dump(raw, f, ensure_ascii=False)

    print('2. Building the CSVs')
    shutil.copy(ROOT / 'scripts' / 'build_csvs.py', STAGE / 'raw')
    r = subprocess.run([sys.executable, '-X', 'utf8', str(STAGE / 'raw' / 'build_csvs.py')], capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        raise RuntimeError('build_csvs.py failed:\n' + r.stderr[-1500:])

    print('3. Building the site data')
    old = build_site.load_core(ROOT / 'data')
    build_site.build(STAGE, STAGE / 'site', old)
    new = build_site.load_core(STAGE / 'site')
    if old and new['gws'][-1] < old['gws'][-1]:
        raise RuntimeError(f"The new data stops at GW{new['gws'][-1]}, but the site already has GW{old['gws'][-1]}.")

    print('4. Checking')
    if check.report('points and head-to-head records add up', check.data_problems(STAGE, STAGE / 'site')):
        raise RuntimeError('The numbers do not add up.')

    # Everything passed, so swap the new data in.
    for f in STAGE.glob('*.csv'):
        f.replace(PRIVATE / f.name)
    (PRIVATE / 'raw').mkdir(exist_ok=True)
    for f in (STAGE / 'raw').iterdir():
        f.replace(PRIVATE / 'raw' / f.name)
    (ROOT / 'data').mkdir(exist_ok=True)
    for f in (STAGE / 'site').iterdir():
        f.replace(ROOT / 'data' / f.name)
    shutil.rmtree(STAGE, ignore_errors=True)

    b, n = check.file_problems()
    if check.report(f'no names, ids or emails in {n} files', b):
        print('\nSomething private would be published. Do not push until this is fixed.')
        return 1

    gw = new['gws'][-1]
    if not git('status', '--porcelain', '--', 'data').stdout.strip():
        print(f'\nNothing has changed. The site already has gameweek {gw}.')
        return 0
    if a.no_commit:
        print(f'\nSite data is ready up to gameweek {gw}. Nothing has been committed.')
        return 0
    git('add', '--', 'data')
    c = git('commit', '-m', f'Update data to gameweek {gw}', '--', 'data')
    if c.returncode:
        print('\nThe data is ready but could not be committed:\n' + c.stderr + c.stdout)
        return 1
    print(f'\nReady up to gameweek {gw}. Publish it with:\n\n  git push\n')
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except (fetch_fpl.FetchError, RuntimeError) as e:
        shutil.rmtree(STAGE, ignore_errors=True)
        print(f'\nSTOPPED: {e}\n\nThe old data has been kept. Nothing was changed.')
        sys.exit(1)
    except KeyboardInterrupt:
        shutil.rmtree(STAGE, ignore_errors=True)
        print('\nCancelled. The old data has been kept.')
        sys.exit(1)
