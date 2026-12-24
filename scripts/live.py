"""Scores so far in a gameweek that is not over yet. Writes data/live.json and nothing else.

Run: python scripts/live.py

With the private files from a weekly update it uses those. Without them, as on GitHub, it takes the league ID from
FPL_LEAGUE_ID and finds the teams from the league table. Logs there are public, so nothing private is ever printed.

Everything here is provisional. A substitute or vice-captain comes in only once the player they replace is certain not
to feature, meaning all of that player's matches are over. The completed weeks in the other files are not touched.
"""
import csv, json, os, re, sys, traceback
from datetime import datetime, timezone
from pathlib import Path

import build_site, check, extras, fetch_fpl

ROOT = Path(__file__).resolve().parent.parent
PRIVATE = ROOT / 'private'
OUT = ROOT / 'data' / 'live.json'
POSITION = {1: 'GKP', 2: 'DEF', 3: 'MID', 4: 'FWD'}
DONE, NOW, TODO, OUT_OF_IT = 'done', 'now', 'todo', 'out'


def current(boot):
    """The gameweek whose deadline has passed but whose scores FPL has not finished checking."""
    return next((e for e in boot['events'] if e['is_current'] and not (e['finished'] and e['data_checked'])), None)


def match_state(f):
    return DONE if f['finished'] or f['finished_provisional'] else NOW if f['started'] else TODO


def early_bonus(fixtures, live):
    """Bonus points FPL has not added yet, for matches that are over: 3, 2 and 1 for the best three, ties sharing the higher award."""
    paid = {x['fixture'] for p in live for x in p['explain'] if any(s['identifier'] == 'bonus' for s in x['stats'])}
    out = {}
    for f in fixtures:
        if match_state(f) != DONE or f['id'] in paid:
            continue
        bps = next((s['h'] + s['a'] for s in f['stats'] if s['identifier'] == 'bps'), [])
        for p in bps:
            above = sum(q['value'] > p['value'] for q in bps)
            if above < 3:
                out[p['element']] = out.get(p['element'], 0) + 3 - above
    return out


def score(picks, chip, state, points, pos):
    """The eleven (or fifteen) that count as things stand, and what each is multiplied by."""
    team = [{'player_id': p['element'], 'squad_slot': p['position']} for p in picks['picks']]
    subs = [{'player_in_id': s['element_in'], 'player_out_id': s['element_out']} for s in picks['automatic_subs']]
    order = extras.original_slots(team, subs)
    count = order if chip == 'bboost' else extras.auto_subs(order, pos, lambda p: state[p] != OUT_OF_IT)
    cap = next(p['element'] for p in picks['picks'] if p['is_captain'])
    vice = next(p['element'] for p in picks['picks'] if p['is_vice_captain'])
    arm = cap if state[cap] != OUT_OF_IT else vice
    times = {p: (3 if chip == '3xc' else 2) if p == arm and state[p] != OUT_OF_IT else 1 for p in count}
    return order, times, cap, vice, sum(points[p] * n for p, n in times.items())


def snapshot(boot, fixtures, live, squads, before, slugs, at):
    """squads: {entry: picks}. before: {entry: total before this gameweek}. slugs: {entry: page address}."""
    gw = current(boot)['id']
    clubs = {t['id']: t['short_name'] for t in boot['teams']}
    info = {p['id']: p for p in boot['elements']}
    pos = {i: POSITION[p['element_type']] for i, p in info.items()}
    games = {}
    for f in fixtures:
        for t in (f['team_h'], f['team_a']):
            games.setdefault(t, []).append(match_state(f))
    extra = early_bonus(fixtures, live)
    got = {p['id']: p['stats'] for p in live}
    nothing = {'minutes': 0, 'yellow_cards': 0, 'red_cards': 0, 'total_points': 0}
    state, points = {}, {}
    for picks in squads.values():
        for x in picks['picks']:
            p = x['element']
            mine, s = games.get(info[p]['team'], []), got.get(p, nothing)
            state[p] = NOW if NOW in mine else TODO if TODO in mine else DONE if extras.featured(s) else OUT_OF_IT
            points[p] = s['total_points'] + extra.get(p, 0)
    teams = []
    for entry, picks in squads.items():
        chip, hit = picks['active_chip'], picks['entry_history']['event_transfers_cost']
        order, times, cap, vice, total = score(picks, chip, state, points, pos)
        teams.append({'m': slugs[entry], 'before': before[entry], 'hit': hit, 'chip': chip, 'net': total - hit, 'cap': cap, 'vice': vice,
                      'left': sum(state[p] == TODO for p in times), 'now': sum(state[p] == NOW for p in times),
                      'squad': [[p, times.get(p, 0), points[p], state[p]] for p in order]})
    return {'gw': gw, 'at': at, 'bonus': bool(extra),
            'matches': [[clubs[f['team_h']], clubs[f['team_a']], f['team_h_score'], f['team_a_score'], match_state(f), f['kickoff_time']]
                        for f in sorted(fixtures, key=lambda f: (f['kickoff_time'] or '9', f['id']))],
            'teams': teams, 'players': {p: [info[p]['web_name'], clubs[info[p]['team']], pos[p]] for p in sorted(state)}}


def private_teams(core):
    def read(n):
        with open(PRIVATE / f'{n}.csv', encoding='utf-8', newline='') as f:
            return list(csv.DictReader(f))
    managers = read('managers')
    slugs = {e: v[0] for e, v in build_site.identities(managers, read('manager_gameweeks'), core).items()}
    return slugs, {}, check.secrets()


def league_teams(league_id, core):
    """The same three things, worked out from the league table when there are no private files."""
    rows, page = [], 1
    while True:
        table = fetch_fpl.get(f'leagues-classic/{league_id}/standings/?page_standings={page}')['standings']
        rows += table['results']
        if not table['has_next']:
            break
        page += 1
    managers = [{'entry_id': str(r['entry']), 'team_name': r['entry_name'], 'manager': r['player_name']} for r in rows]
    histories = {m['entry_id']: fetch_fpl.get(f"entry/{m['entry_id']}/history/")['current'] for m in managers}
    weekly = [{'entry_id': e, 'gw': x['event'], 'gross_points': x['points'], 'total_points': x['total_points']}
              for e, h in histories.items() for x in h if x['event'] in core['gws']]
    found = build_site.identities(managers, weekly, core)
    known = {m['slug'] for m in core['managers']}
    slugs = {e: v[0] for e, v in found.items() if v[0] in known}
    if len(rows) > len(slugs):
        print(f'{len(rows) - len(slugs)} team(s) not on the site yet were left out.')
    return slugs, histories, check.patterns(managers, league_id)


def main():
    boot = fetch_fpl.get('bootstrap-static/')
    event = current(boot)
    if not event:
        league = os.environ.get('FPL_LEAGUE_ID', '').strip()
        if os.environ.get('GITHUB_ACTIONS'):     # so a test run between gameweeks still proves the setup works
            core = build_site.load_core(ROOT / 'data')
            if not league.isdigit():
                raise fetch_fpl.FetchError('No league ID. Add the FPL_LEAGUE_ID secret.')
            print(f"League found: {len(league_teams(league, core)[0])} of {len(core['managers'])} teams matched.")
        print('No gameweek is being played. Nothing was changed.')
        return 0
    g = event['id']
    core = build_site.load_core(ROOT / 'data')
    if (PRIVATE / 'managers.csv').exists():
        slugs, histories, private = private_teams(core)
    else:
        league = os.environ.get('FPL_LEAGUE_ID', '').strip()
        if not league.isdigit():
            raise fetch_fpl.FetchError('No league ID. On GitHub, add the FPL_LEAGUE_ID secret; otherwise run the weekly update first.')
        slugs, histories, private = league_teams(league, core)
    squads, before = {}, {}
    for e in slugs:
        picks = fetch_fpl.get(f'entry/{e}/event/{g}/picks/', allow_404=True)
        if picks and len(picks['picks']) == 15:
            squads[e] = picks
            history = histories.get(e) or fetch_fpl.get(f'entry/{e}/history/')['current']
            before[e] = next((x['total_points'] for x in history if x['event'] == g - 1), 0)
    missing = [m['name'] for m in core['managers'] if m['slug'] not in {slugs[e] for e in squads}]
    if missing:
        raise fetch_fpl.FetchError(f"No line-up for gameweek {g} from: {', '.join(missing)}.")
    fixtures = fetch_fpl.get(f'fixtures/?event={g}')
    live = fetch_fpl.get(f'event/{g}/live/')['elements']
    out = snapshot(boot, fixtures, live, squads, before, slugs, datetime.now(timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'))
    body = json.dumps(out, ensure_ascii=False, separators=(',', ':')) + '\n'
    leaks = check.scan(body.encode(), 'data/live.json', private)
    if leaks:
        raise fetch_fpl.FetchError('; '.join(leaks))
    if OUT.exists() and {**json.loads(OUT.read_text(encoding='utf-8')), 'at': None} == {**json.loads(body), 'at': None}:
        print(f'Gameweek {g}: no change since the last update.')
        return 0
    OUT.write_text(body, encoding='utf-8', newline='\n')
    over = sum(m[4] == DONE for m in out['matches'])
    print(f"Gameweek {g}: {over} of {len(out['matches'])} matches over, {len(out['teams'])} teams. Written to data/live.json.")
    return 0


if __name__ == '__main__':
    try:
        sys.exit(main())
    except fetch_fpl.FetchError as e:
        # entry and league IDs appear in FPL addresses, so long numbers are blanked before printing
        print(f"\nSTOPPED: {re.sub(r'[0-9]{5,}', '…', str(e))}\n\ndata/live.json was not changed.")
        sys.exit(1)
    except Exception as e:
        if not os.environ.get('GITHUB_ACTIONS'):
            raise
        at = traceback.extract_tb(e.__traceback__)[-1]
        print(f'\nSTOPPED: {type(e).__name__} at {Path(at.filename).name} line {at.lineno}. data/live.json was not changed.')
        sys.exit(1)
