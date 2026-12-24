"""Turns the CSVs into the small JSON files the site reads.

Team names and managers' initials only: full names, entry ids and the league id are dropped here.
Run: python scripts/build_site.py [csv_folder] [output_folder]
"""
import csv, hashlib, json, re, sys, unicodedata
from collections import Counter, defaultdict
from pathlib import Path

import extras

ROOT = Path(__file__).resolve().parent.parent

# Editorial choice, not data: teams that may be teased for making no transfers.
INACTIVITY_JOKE_OK = {'smithers-short-ones'}

# How many players outside the league's squads to include, by season points.
EXTRA_PLAYERS = 150


def num(v):
    if v == '' or v is None:
        return None
    f = float(v)
    return int(f) if f == int(f) else f


def initials(name):
    """First and last initials. The only trace of a manager's name that is published."""
    w = name.split()
    return ''.join(x[0] for x in ([w[0], w[-1]] if len(w) > 1 else w)).upper()


def slugify(name):
    s = unicodedata.normalize('NFKD', name).encode('ascii', 'ignore').decode()
    return re.sub(r'[^a-z0-9]+', '-', s.lower().replace("'", '')).strip('-') or 'team'


def identities(managers, weekly, old):
    """Keeps each team's link, colour and tag from one week to the next.

    A team is recognised by its weekly scores, so a change of team name does not break shared links.
    """
    was = {}
    if old:
        rows = defaultdict(dict)
        c = old['weekly']['cols']
        for r in old['weekly']['rows']:
            rows[r[c.index('m')]][r[c.index('gw')]] = (r[c.index('gross')], r[c.index('total')])
        was = {n: (m, rows[n]) for n, m in enumerate(old['managers'])}
    out, slugs, colours, tags = {}, set(), set(), set()
    for m in managers:
        now = {int(r['gw']): (num(r['gross_points']), num(r['total_points'])) for r in weekly if r['entry_id'] == m['entry_id']}
        hits = [p for p, scores in was.values() if scores and all(now.get(g) == v for g, v in scores.items())]
        same = hits if len(hits) == 1 else [p for p, _ in was.values() if p['name'] == m['team_name']]
        if same:
            p = same[0]
            out[m['entry_id']] = [p['slug'], p['tag'], p['colour']]
            slugs.add(p['slug']); tags.add(p['tag']); colours.add(p['colour'])
    for m in managers:
        if m['entry_id'] in out:
            continue
        base = slug = slugify(m['team_name'])
        n = 2
        while slug in slugs:
            slug = f'{base}-{n}'; n += 1
        letters = slug.replace('-', '').upper()
        options = [letters[:3]] + [letters[:2] + x for x in letters[3:]] + [letters[:2] + str(d) for d in range(10)]
        tag = next((t for t in options if t not in tags), letters[:3])
        colour = next(i for i in range(99) if i not in colours)
        slugs.add(slug); tags.add(tag); colours.add(colour)
        out[m['entry_id']] = [slug, tag, colour]
    return out


def build(src, dest, old_core=None):
    src, dest = Path(src), Path(dest)

    def read(n):
        with open(src / f'{n}.csv', encoding='utf-8', newline='') as f:
            return list(csv.DictReader(f))

    managers, weekly, picks = read('managers'), read('manager_gameweeks'), read('picks')
    managers.sort(key=lambda m: (num(m['league_rank']), m['team_name']))
    ids = identities(managers, weekly, old_core)
    ix = {m['entry_id']: n for n, m in enumerate(managers)}
    gws = sorted({int(r['gw']) for r in weekly})
    calendar = read('gameweeks')
    players = read('players')
    by_name = defaultdict(list)
    for p in players:
        by_name[p['player']].append(int(p['player_id']))

    first = calendar[0]['deadline_utc'][:4]
    upcoming = [g for g in calendar if int(g['gw']) > gws[-1]]

    # who actually got the armband multiplier
    scorer = {(p['gw'], p['entry_id']): int(p['player_id']) for p in picks if int(p['multiplier']) > 1}
    cols = {'gw': 'gw', 'm': None, 'gross': 'gross_points', 'hit': 'hit_cost', 'net': 'net_points', 'total': 'total_points',
            'gwRank': 'gw_rank_in_league', 'rank': 'league_rank', 'move': 'league_rank_change', 'gap': 'gap_to_leader',
            'vsAvg': 'vs_global_average', 'gwGlobal': 'gw_rank_global', 'overall': 'overall_rank', 'transfers': 'transfers', 'bench': 'points_on_bench',
            'best': 'best_possible_points', 'missed': 'points_missed', 'capId': 'captain_id', 'capMult': 'captain_multiplier',
            'capBase': 'captain_base_points', 'capTotal': 'captain_total_points', 'gkp': 'gkp_points', 'def': 'def_points',
            'mid': 'mid_points', 'fwd': 'fwd_points', 'value': 'team_value', 'bank': 'bank', 'scapId': None, 'chip': None}
    rows = []
    for r in weekly:
        row = [num(r[v]) if v else None for v in cols.values()]
        names = list(cols)
        row[names.index('m')] = ix[r['entry_id']]
        row[names.index('scapId')] = scorer.get((r['gw'], r['entry_id']))
        row[names.index('chip')] = r['chip'] or None
        rows.append(row)

    past = defaultdict(list)
    for r in read('past_seasons'):
        past[r['entry_id']].append([r['season'], num(r['total_points']), num(r['overall_rank'])])

    core = {
        'season': f'{first}/{(int(first) + 1) % 100:02d}',
        'gws': gws,
        'next': {'gw': int(upcoming[0]['gw']), 'deadline': upcoming[0]['deadline_utc']} if upcoming else None,
        'managers': [{
            'slug': ids[m['entry_id']][0], 'name': m['team_name'], 'tag': ids[m['entry_id']][1], 'colour': ids[m['entry_id']][2],
            'start': num(m['started_gw']), 'rank': num(m['league_rank']), 'points': num(m['total_points']), 'overall': num(m['overall_rank']),
            'transfers': num(m['total_transfers']), 'hits': num(m['total_hits_cost']), 'bench': num(m['total_bench_points']),
            'value': num(m['team_value']), 'bank': num(m['bank']), 'won': num(m['gws_won']), 'last': num(m['gws_last']),
            'top': num(m['gws_top_of_league']), 'bestWeek': num(m['best_gw_net']), 'worstWeek': num(m['worst_gw_net']),
            'joke': ids[m['entry_id']][0] in INACTIVITY_JOKE_OK, 'past': past[m['entry_id']],
            'by': initials(m['manager']),
            'crest': (ROOT / 'crests' / f"{ids[m['entry_id']][0]}.svg").exists(),
        } for m in managers],
        'weeks': [{'gw': int(g['gw']), 'month': g['month'], 'average': num(g['global_average']), 'highest': num(g['global_highest']),
                   'league': num(g['league_average_net'])} for g in calendar if int(g['gw']) in gws],
        'months': [[g['month'], int(g['gw'])] for g in calendar],
        'weekly': {'cols': list(cols), 'rows': rows},
        'h2h': {'cols': ['a', 'b', 'played', 'won', 'drawn', 'lost', 'pf', 'pa', 'diff', 'bigWin', 'bigLoss', 'shared'],
                'rows': [[ix[r['entry_id']], ix[r['opponent_entry_id']]] + [num(r[k]) for k in (
                    'played', 'won', 'drawn', 'lost', 'points_for', 'points_against', 'difference', 'biggest_win', 'biggest_loss', 'avg_shared_players')]
                    for r in read('head_to_head_summary')]},
    }

    squads = defaultdict(dict)
    for p in picks:
        flag = 1 if p['is_captain'] == '1' else 2 if p['is_vice_captain'] == '1' else 0
        squads[p['gw']].setdefault(str(ix[p['entry_id']]), []).append(
            [int(p['player_id']), int(p['squad_slot']), int(p['multiplier']), flag, int(p['minutes']), int(p['player_points']), num(p['price'])])
    subs = [[int(r['gw']), ix[r['entry_id']], int(r['player_in_id']), int(r['player_out_id']), num(r['points_gained'])] for r in read('auto_subs')]

    transfers = read('transfers')

    def replaced_id(t):
        """Follows the chain back when a player was bought and moved on before the same deadline."""
        out, when, seen = t['player_out_id'], t['time_utc'], set()
        while out not in seen:
            seen.add(out)
            prior = [u for u in transfers if u['entry_id'] == t['entry_id'] and u['gw'] == t['gw'] and u['player_in_id'] == out and u['time_utc'] < when]
            if not prior:
                break
            out = max(prior, key=lambda u: u['time_utc'])['player_out_id']
        return int(out)

    tcols = {'gw': 'gw', 'm': None, 'chip': None, 'in': None, 'out': None, 'final': 'in_final_squad', 'hit': 'hit_cost_share',
             'net1': 'net_points_1gw', 'net3': 'net_points_3gw', 'net5': 'net_points_5gw', 'held': 'gws_held', 'still': 'still_owned',
             'netHeld': 'net_points_while_held', 'inPrice': 'player_in_price', 'outPrice': 'player_out_price'}
    trows = []
    for t in transfers:
        row = {k: num(t[v]) if v else None for k, v in tcols.items()}
        row.update(m=ix[t['entry_id']], chip=t['chip'] or None, out=replaced_id(t))
        row['in'] = int(t['player_in_id'])
        trows.append([row[k] for k in tcols])

    scols = {'m': None, 'p': 'player_id', 'from': 'from_gw', 'to': 'to_gw', 'still': 'still_owned', 'owned': 'gws_owned', 'started': 'gws_started',
             'captained': 'gws_captained', 'initial': None, 'buy': 'buy_price', 'sell': 'sell_price', 'points': 'player_points', 'counted': 'points_counted',
             'benched': 'points_left_on_bench', 'perGw': 'points_per_gw', 'perGwM': 'points_per_gw_per_million'}
    srows = []
    for s in read('player_ownership_spells'):
        row = {k: num(s[v]) if v else None for k, v in scols.items()}
        row.update(m=ix[s['entry_id']], initial=int(s['bought_as'] == 'initial squad'))
        srows.append([row[k] for k in scols])
    chips = [[int(r['gw']), ix[r['entry_id']], r['chip'], num(r['net_points']), num(r['gw_rank_in_league']), num(r['chip_points_gained'])] for r in read('chips')]

    keep = {int(p['player_id']) for p in players if p['ever_owned_in_league'] == '1'} | {t[tcols_i] for t in trows for tcols_i in (3, 4)}
    keep |= {int(p['player_id']) for p in players[:EXTRA_PLAYERS]}
    pcols = {'id': 'player_id', 'name': 'player', 'full': 'full_name', 'club': 'club', 'pos': 'position', 'start': 'price_start', 'now': 'price_now',
             'change': 'price_change', 'points': 'total_points', 'ppm': 'points_per_million', 'ppg': 'points_per_game', 'form': 'form',
             'global': 'global_ownership_pct', 'owned': 'ever_owned_in_league', 'ownersNow': 'league_owners_now', 'mins': 'minutes',
             'goals': 'goals_scored', 'assists': 'assists', 'cs': 'clean_sheets', 'bonus': 'bonus'}
    text = {'name', 'full', 'club', 'pos'}
    prows = [[p[v] if k in text else num(p[v]) for k, v in pcols.items()] for p in players if int(p['player_id']) in keep]

    hist = defaultdict(list)
    for r in read('player_gameweeks'):
        if int(r['player_id']) in keep:
            hist[r['player_id']].append([int(r['gw']), r['opponent']] + [num(r[k]) for k in ('total_points', 'minutes', 'goals_scored', 'assists', 'clean_sheets', 'bonus', 'price')])

    files = {
        'squads.json': {'cols': ['p', 'slot', 'mult', 'flag', 'mins', 'pts', 'price'], 'gws': squads, 'subs': subs},
        'moves.json': {'transfers': {'cols': list(tcols), 'rows': trows}, 'spells': {'cols': list(scols), 'rows': srows},
                       'chips': {'cols': ['gw', 'm', 'chip', 'net', 'gwRank', 'gained'], 'rows': chips}},
        'players.json': {'cols': list(pcols), 'rows': prows, 'clubs': {c['club']: c['club_name'] for c in read('clubs')}},
        'extras.json': extras.build(read, ix),
        'player-weeks.json': {'cols': ['gw', 'opp', 'pts', 'mins', 'goals', 'assists', 'cs', 'bonus', 'price'], 'rows': hist},
    }
    dump = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':'))
    core['version'] = hashlib.sha256(''.join(dump(files[k]) for k in sorted(files)).encode()).hexdigest()[:10]
    files['core.json'] = core
    dest.mkdir(parents=True, exist_ok=True)
    for n, o in files.items():
        body = dump(o) + '\n'
        with open(dest / n, 'w', encoding='utf-8', newline='\n') as f:
            f.write(body)
        print(f'{n:20}{len(body.encode()) / 1024:7.0f} KB')


def load_core(folder):
    p = Path(folder) / 'core.json'
    if not p.exists():
        return None
    with open(p, encoding='utf-8') as f:
        return json.load(f)


if __name__ == '__main__':
    a = sys.argv[1:]
    out = Path(a[1]) if len(a) > 1 else ROOT / 'data'
    build(a[0] if a else ROOT / 'private', out, load_core(ROOT / 'data'))
