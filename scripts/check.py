"""Data checks and privacy checks. Exits with an error if anything is wrong.

Run: python scripts/check.py            data, then every file git would commit
     python scripts/check.py --push     the same, plus every commit not yet on GitHub (the pre-push hook runs this)
"""
import csv, json, re, subprocess, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import extras

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'private'
EMAIL = re.compile(r'[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}', re.I)
# Machine addresses that belong to nobody.
SAFE_EMAIL = re.compile(r'(?:.+@users\.noreply\.github\.com|noreply@github\.com|noreply@anthropic\.com)$', re.I)


def read(folder, n):
    with open(Path(folder) / f'{n}.csv', encoding='utf-8', newline='') as f:
        return list(csv.DictReader(f))


def data_problems(src, site=None):
    bad = []
    managers, weekly = read(src, 'managers'), read(src, 'manager_gameweeks')
    team = {m['entry_id']: m['team_name'] for m in managers}
    net, counted = Counter(), Counter()
    for r in weekly:
        net[r['entry_id']] += int(r['net_points'])
    for m in managers:
        if net[m['entry_id']] != int(m['total_points']):
            bad.append(f"{m['team_name']}: net points add to {net[m['entry_id']]}, table says {m['total_points']}")
    for p in read(src, 'picks'):
        counted[p['gw'], p['entry_id']] += int(p['points_counted'])
    for r in weekly:
        if counted[r['gw'], r['entry_id']] != int(r['gross_points']):
            bad.append(f"{r['team_name']} GW{r['gw']}: picks add to {counted[r['gw'], r['entry_id']]}, score was {r['gross_points']}")
    bad += armbands(src)
    h = {(r['entry_id'], r['opponent_entry_id']): r for r in read(src, 'head_to_head_summary')}
    mirror = {'played': 'played', 'won': 'lost', 'drawn': 'drawn', 'points_for': 'points_against', 'biggest_win': 'biggest_loss'}
    for (a, b), r in h.items():
        o = h.get((b, a))
        if not o or any(r[x] != o[y] or r[y] != o[x] for x, y in mirror.items()) or int(r['difference']) != -int(o['difference']):
            bad.append(f'Head to head does not mirror: {team[a]} v {team[b]}')
    if len(h) != len(managers) * (len(managers) - 1):
        bad.append(f'Head to head has {len(h)} records for {len(managers)} teams')
    bad += extras.subs_problems(lambda n: read(src, n))
    if site:
        core = json.loads((Path(site) / 'core.json').read_text(encoding='utf-8'))
        c = core['weekly']['cols']
        for n, m in enumerate(core['managers']):
            s = sum(r[c.index('net')] for r in core['weekly']['rows'] if r[c.index('m')] == n)
            if s != m['points']:
                bad.append(f"Site data: {m['name']} adds to {s}, table says {m['points']}")
        if len(core['weekly']['rows']) != len(weekly):
            bad.append('Site data: weekly rows do not match the CSV')
    return bad


def armbands(src):
    """FPL's rule: the vice-captain takes over only if the captain does not play. A captain who plays and scores 0 keeps it."""
    squad, bad = defaultdict(list), []
    played = {(r['player_id'], r['gw']): extras.featured(r) for r in read(src, 'player_gameweeks')}
    for p in read(src, 'picks'):
        squad[p['entry_id'], p['gw']].append(p)
    for r in read(src, 'manager_gameweeks'):
        team = squad[r['entry_id'], r['gw']]
        cap, vice = (next(p for p in team if p[k] == '1') for k in ('is_captain', 'is_vice_captain'))
        wearer = next((p for p in (cap, vice) if played.get((p['player_id'], r['gw']))), None)
        times = 3 if r['chip'] == '3xc' else 2
        want = {wearer['player_id']: times} if wearer else {}
        points = int(wearer['player_points']) if wearer else 0
        if {p['player_id']: int(p['multiplier']) for p in team if int(p['multiplier']) > 1} != want or [int(r['captain_base_points']), int(r['captain_total_points'])] != [points, points * times]:
            bad.append(f"{r['team_name']} GW{r['gw']}: the captain's points do not follow the vice-captain rule")
    return bad


def plain(s):
    s = ''.join(ch for ch in unicodedata.normalize('NFKD', s) if not unicodedata.combining(ch))
    return re.sub(r'[\s_+.\-]+', ' ', s).casefold()


def secrets():
    """(label, pattern) pairs. Labels never include the value, so nothing private is printed."""
    f = PRIVATE / 'managers.csv'
    if not f.exists():
        raise SystemExit('STOP: private/managers.csv is missing, so names cannot be checked. Run the update first.')
    cfg = PRIVATE / 'config.json'
    return patterns(read(PRIVATE, 'managers'), json.loads(cfg.read_text(encoding='utf-8'))['league'] if cfg.exists() else None)


def patterns(managers, league=None):
    """What to look for, from rows of team_name, manager and entry_id."""
    out = []
    for m in managers:
        if not m['manager'].strip():
            continue
        out.append((f"manager name for {m['team_name']}", re.compile(re.escape(plain(m['manager']).strip()))))
        out.append((f"entry id for {m['team_name']}", re.compile(rf"(?<!\d){re.escape(m['entry_id'])}(?!\d)")))
    if league:
        out.append(('league id', re.compile(rf"(?<!\d){league}(?!\d)")))
    return out


def beside_pixels(blob):
    """A WebP picture without its compressed pixels, where random bytes can look like an address. Metadata stays in."""
    out, i = b'', 12
    if blob[:4] != b'RIFF' or blob[8:12] != b'WEBP':
        return blob
    while i + 8 <= len(blob):
        n = int.from_bytes(blob[i + 4:i + 8], 'little')
        if blob[i:i + 4] not in (b'VP8 ', b'VP8L', b'ALPH'):
            out += blob[i:i + 8 + n]
        i += 8 + n + n % 2
    return out + blob[i:]


def scan(blob, where, pats):
    bad = []
    text = blob.decode('utf-8', 'ignore')
    # Font files are compressed, so only text can match by accident there; names and emails are still searched.
    texts = {plain(text)}
    if '\\u' in text:
        texts.add(plain(re.sub(r'\\u([0-9a-fA-F]{4})', lambda m: chr(int(m[1], 16)), text)))
    for label, p in pats:
        if any(p.search(t) for t in texts):
            bad.append(f'{where}: contains {label}')
    if not where.endswith('.woff2'):
        for e in EMAIL.findall(beside_pixels(blob).decode('utf-8', 'ignore')):
            if not SAFE_EMAIL.match(e):
                bad.append(f'{where}: contains an email address')
                break
    return bad


def git(*a, **k):
    return subprocess.run(['git', *a], cwd=ROOT, check=True, capture_output=True, **k).stdout


def file_problems():
    """Every file git tracks or would add. Both the working copy and the staged copy are read."""
    pats, bad = secrets(), []
    names = [n for n in git('ls-files', '-co', '--exclude-standard', '-z').decode('utf-8').split('\0') if n]
    for n in sorted(set(names)):
        if n.endswith(('.csv', '_raw.json', '.zip')) or n.split('/')[0] in ('private', 'raw', 'FPL'):
            bad.append(f'{n}: source data must not be committed')
        bad += scan(n.encode(), f'file name {n}', pats)
        if (ROOT / n).is_file():
            bad += scan((ROOT / n).read_bytes(), n, pats)
    for line in git('ls-files', '-s', '-z').decode('utf-8').split('\0'):
        if line:
            meta, n = line.split('\t', 1)
            bad += scan(git('cat-file', 'blob', meta.split()[1]), f'{n} (staged)', pats)
    return bad, len(set(names))


def commit_problems():
    """Every commit that is not on GitHub yet: author details, message and contents."""
    pats, bad = secrets(), []
    commits = git('rev-list', 'HEAD', '--not', '--remotes').decode().split()
    for c in commits:
        bad += scan(git('show', '-s', '--format=%an%n%ae%n%cn%n%ce%n%B', c), f'commit {c[:8]} details', pats)
    if commits:
        for line in git('rev-list', '--objects', 'HEAD', '--not', '--remotes').decode('utf-8').splitlines():
            sha, _, n = line.partition(' ')
            if n and git('cat-file', '-t', sha).strip() == b'blob':
                bad += scan(git('cat-file', 'blob', sha), f'{n} (committed)', pats)
    return bad, len(commits)


def report(title, bad):
    print(('OK    ' if not bad else 'STOP  ') + title)
    for b in dict.fromkeys(bad):
        print('      ' + b)
    return bool(bad)


if __name__ == '__main__':
    fail = report('points, captains and head-to-head records add up', data_problems(PRIVATE, ROOT / 'data'))
    b, n = file_problems()
    fail |= report(f'no names, ids or emails in {n} files', b)
    if '--push' in sys.argv:
        b, n = commit_problems()
        fail |= report(f'no names, ids or emails in {n} new commits', b)
    sys.exit(fail)
