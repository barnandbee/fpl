"""What-if tables, luck and title odds. Everything here is worked out from the CSVs.

Written to data/extras.json by build_site.py.
"""
import math, random, re
from collections import defaultdict
from datetime import datetime, timedelta
from statistics import median

GOAL = {'GKP': 10, 'DEF': 6, 'MID': 5, 'FWD': 4}      # FPL points per goal
ASSIST = 3
SHEET = {'GKP': 4, 'DEF': 4, 'MID': 1, 'FWD': 0}      # FPL points per clean sheet
MIN_PLAY = {'GKP': 1, 'DEF': 3, 'MID': 2, 'FWD': 1}
SIMS = 10000
SIMS_PAST = 2000
MIN_WEEKS = 4       # too little to go on before this


def featured(r):
    """FPL counts a player as having played if they were on for a minute or were booked, even from the bench."""
    return int(r['minutes']) > 0 or int(r['yellow_cards']) > 0 or int(r['red_cards']) > 0


def original_slots(team, subs):
    """Undoes auto-subs, giving the order the manager actually picked."""
    slot = {p['player_id']: int(p['squad_slot']) for p in team}
    for s in reversed(subs):
        a, b = s['player_in_id'], s['player_out_id']
        slot[a], slot[b] = slot[b], slot[a]
    return sorted(slot, key=slot.get)


def auto_subs(order, pos, played):
    """FPL's rules: bench in order, a legal formation, keeper only for keeper. Returns the eleven that count."""
    xi, bench = list(order[:11]), list(order[11:])
    for out in list(xi):
        if played(out):
            continue
        for b in bench:
            if not played(b) or (pos[out] == 'GKP') != (pos[b] == 'GKP'):
                continue
            new = [b if p == out else p for p in xi]
            if all(sum(pos[p] == k for p in new) >= n for k, n in MIN_PLAY.items()):
                xi = new
                bench.remove(b)
                break
    return xi


def frozen(order, cap, vice, pos, pts, played, g):
    """The score if this team had simply been left alone in gameweek g."""
    xi = auto_subs(order, pos, lambda p: played.get((p, g), False))
    arm = cap if played.get((cap, g), False) else vice
    return sum(pts.get((p, g), 0) for p in xi) + (pts.get((arm, g), 0) if arm in xi else 0)


def simulate(weeks, totals, left, n, seed):
    """Plays the rest of the season n times.

    Each run first re-draws which past weeks to trust, so a short season gives cautious odds. It then plays every
    remaining week as a copy of one of those, keeping all teams' scores from the same week together, because
    teams share players and rise and fall together. Returns each team's chance of each finishing position.
    """
    rnd = random.Random(seed)
    k, seen = len(totals), len(weeks)
    count = [[0.0] * k for _ in range(k)]
    for _ in range(n):
        trust = rnd.choices(weeks, k=seen)
        end = totals[:]
        for w in (rnd.choices(trust, k=left) if left else ()):
            for i in range(k):
                end[i] += w[i]
        order = sorted(range(k), key=lambda i: -end[i])
        a = 0
        while a < k:                      # teams level on points share the positions between them
            b = a
            while b + 1 < k and end[order[b + 1]] == end[order[a]]:
                b += 1
            for i in order[a:b + 1]:
                for r in range(a, b + 1):
                    count[i][r] += 1 / (b - a + 1)
            a = b + 1
    return [[round(100 * x / n, 1) for x in row] for row in count]


def steady(gaps, idle):
    """How much of each team's average to believe. Part of any good run is luck, so averages are pulled towards the group.

    The pull is measured, not chosen: it compares the spread between teams with the week-to-week noise within them.
    Teams that make no transfers are their own group. Returns the points a week to add to each team.
    """
    mean = {t: sum(v) / len(v) for t, v in gaps.items()}
    busy = [t for t in gaps if t not in idle]
    if len(busy) < 3:
        return dict.fromkeys(gaps, 0)
    mid = sum(mean[t] for t in busy) / len(busy)
    noise = sum(sum((x - mean[t]) ** 2 for x in gaps[t]) / (len(gaps[t]) - 1) / len(gaps[t]) for t in busy) / len(busy)
    between = sum((mean[t] - mid) ** 2 for t in busy) / (len(busy) - 1)
    keep = max(0, between - noise) / between if between else 0
    out = {}
    for g in (busy, [t for t in gaps if t in idle]):
        for t in g:
            c = sum(mean[x] for x in g) / len(g)
            out[t] = (c - mean[t]) * (1 - keep)
    return out


def build(read, ix):
    weekly, picks = read('manager_gameweeks'), read('picks')
    gws = sorted({int(r['gw']) for r in weekly})
    season = len(read('gameweeks'))
    teams = list(ix)
    row = {(r['entry_id'], int(r['gw'])): r for r in weekly}
    squad = defaultdict(list)
    for p in picks:
        squad[p['entry_id'], int(p['gw'])].append(p)
    subs = defaultdict(list)
    for s in read('auto_subs'):
        subs[s['entry_id'], int(s['gw'])].append(s)
    pw = {(r['player_id'], int(r['gw'])): r for r in read('player_gameweeks')}
    pts = {k: int(r['total_points']) for k, r in pw.items()}
    played = {k: featured(r) for k, r in pw.items()}
    pos = {p['player_id']: p['position'] for p in read('players')}

    # ---------- what if ----------
    whatif = []
    for t in teams:
        mine = [g for g in gws if (t, g) in row]
        first = squad[t, mine[0]]
        order = original_slots(first, subs[t, mine[0]])
        cap = next(p['player_id'] for p in first if p['is_captain'] == '1')
        vice = next(p['player_id'] for p in first if p['is_vice_captain'] == '1')
        bonus = lambda g: sum((int(p['multiplier']) - 1) * int(p['player_points']) for p in squad[t, g] if int(p['multiplier']) > 1)
        still = [frozen(order, cap, vice, pos, pts, played, g) for g in mine]
        whatif.append({
            'actual': sum(int(row[t, g]['net_points']) for g in mine),
            'nohits': sum(int(row[t, g]['gross_points']) for g in mine),
            'nocaptain': sum(int(row[t, g]['net_points']) - bonus(g) for g in mine),
            'untouched': sum(still),
        })

    # ---------- luck: goals, assists and clean sheets against the chances behind them ----------
    def parts(r):
        k = pos[r['player_id']]
        full = int(r['minutes']) >= 60
        return {'goals': (int(r['goals_scored']) * GOAL[k], float(r['expected_goals'] or 0) * GOAL[k]),
                'assists': (int(r['assists']) * ASSIST, float(r['expected_assists'] or 0) * ASSIST),
                'sheets': (int(r['clean_sheets']) * SHEET[k], math.exp(-float(r['expected_goals_conceded'] or 0)) * SHEET[k] if full else 0)}
    names = ('goals', 'assists', 'sheets')
    real, due = dict.fromkeys(names, 0), dict.fromkeys(names, 0)
    for (p, g), r in pw.items():
        if p in pos and int(r['minutes']):
            for n, (a, b) in parts(r).items():
                real[n] += a; due[n] += b
    scale = {n: real[n] / due[n] if due[n] else 1 for n in names}     # so an average Premier League player is on zero
    luck, players = [], defaultdict(lambda: defaultdict(float))
    for t in teams:
        tot = dict.fromkeys(names, 0)
        for (e, g), team in squad.items():
            if e != t:
                continue
            for p in team:
                m, r = int(p['multiplier']), pw.get((p['player_id'], g))
                if m and r:
                    for n, (a, b) in parts(r).items():
                        d = m * (a - b * scale[n])
                        tot[n] += d
                        players[t][p['player_id']] += d
        best = sorted(players[t].items(), key=lambda x: -x[1])
        luck.append({**{n: round(v, 1) for n, v in tot.items()}, 'total': round(sum(tot.values()), 1),
                     'most': [[int(p), round(v, 1)] for p, v in best[:2]], 'least': [[int(p), round(v, 1)] for p, v in best[:-3:-1]]})

    # weeks won against weeks deserved: could this score have won in a typical week?
    over = {(t, g): int(row[t, g]['vs_global_average']) for t, g in row}
    for n, t in enumerate(teams):
        deserved = 0
        for g in gws:
            if (t, g) not in row:
                continue
            chance = 1.0
            for o in teams:
                if o != t and (o, g) in row:
                    theirs = [over[o, x] for x in gws if (o, x) in row]
                    chance *= sum(1 if over[t, g] > v else .5 if over[t, g] == v else 0 for v in theirs) / len(theirs)
            deserved += chance
        luck[n]['deserved'] = round(deserved, 1)

    # ---------- odds ----------
    def odds(upto, n):
        seen = [g for g in gws if g <= upto]
        here = [t for t in teams if (t, upto) in row]
        avg = {g: sum(int(row[t, g]['net_points']) for t in here if (t, g) in row) / sum((t, g) in row for t in here) for g in seen}
        weeks = []
        gap = {t: [int(row[t, g]['net_points']) - avg[g] for g in seen if (t, g) in row] for t in here}
        for g in seen:          # a week before a team joined is filled with that team's usual gap to the average
            weeks.append([int(row[t, g]['net_points']) if (t, g) in row else avg[g] + sum(gap[t]) / len(gap[t]) for t in here])
        idle = {t for t in here if not any(int(row[t, g]['transfers']) or row[t, g]['chip'] for g in seen if (t, g) in row)}
        shift = steady(gap, idle)
        weeks = [[v + shift[t] for v, t in zip(w, here)] for w in weeks]
        res = simulate(weeks, [int(row[t, upto]['total_points']) for t in here], season - upto, n, f'{upto}')
        return {ix[t]: r for t, r in zip(here, res)}
    now, past = None, []
    if len(gws) >= MIN_WEEKS:
        now = odds(gws[-1], SIMS)
        for g in gws:
            if g < MIN_WEEKS:
                continue
            # from gameweek 17 on, a week keeps the odds it was published with. Earlier ones were worked out with fewer runs
            o = now if g == gws[-1] else odds(g, SIMS if g >= 17 else SIMS_PAST)
            k = len(o)
            past.append([g, [[round(o[i][0], 1), round(sum(o[i][:3]), 1), round(o[i][k - 1], 1)] if i in o else None for i in range(len(teams))]])
    return {'weeks': season, 'whatif': whatif, 'luck': luck, 'sims': SIMS, 'odds': [now[i] for i in range(len(teams))] if now else None, 'oddsByWeek': past, 'odd': oddities(read, ix), 'clubs': club_points(read, ix), 'habits': habits(read, ix), 'events': events(read)}


when = lambda s: datetime.fromisoformat(s.replace('Z', '+00:00'))
LANES = [96, 48, 24, 6, 1]      # hours before the deadline where one lane of the chart ends and the next begins
ONE_TRIP = timedelta(hours=1)


def uk(t):
    """UTC to UK clock time. Worked out here because Windows Python has no time zone data of its own."""
    def last_sunday(month):
        d = t.replace(month=month, day=31, hour=1, minute=0, second=0, microsecond=0)
        return d - timedelta(days=(d.weekday() + 1) % 7)
    return t + timedelta(hours=1) if last_sunday(3) <= t < last_sunday(10) else t


def habits(read, ix):
    """When each team does its business. Moves within an hour of each other are one trip, so a Wildcard counts once.
    Only totals are written out: the exact times stay in the private files."""
    deadline = {g['gw']: when(g['deadline_utc']) for g in read('gameweeks')}
    trips, moves = [[] for _ in ix], [0] * len(ix)
    for t in sorted(read('transfers'), key=lambda t: when(t['time_utc'])):
        i, at = ix[t['entry_id']], when(t['time_utc'])
        moves[i] += 1
        if trips[i] and trips[i][-1][0] == t['gw'] and at - trips[i][-1][1] <= ONE_TRIP:
            trips[i].pop()
        trips[i].append((t['gw'], at))
    out = []
    for mine, n in zip(trips, moves):
        left = [(deadline[g] - at).total_seconds() / 3600 for g, at in mine]
        lanes, days = [0] * (len(LANES) + 1), [0] * 7
        for x in left:
            lanes[sum(x < edge for edge in LANES)] += 1
        for _, at in mine:
            days[uk(at).weekday()] += 1
        out.append({'trips': len(mine), 'moves': n, 'lanes': lanes, 'days': days, 'night': sum(uk(at).hour < 6 for _, at in mine), 'typical': round(median(left)) if left else None})
    return out


def events(read):
    """Red cards, own goals and missed penalties by players whose points counted for someone: {gameweek: [[player, what]]}."""
    used, out = {(p['gw'], p['player_id']) for p in read('picks') if int(p['multiplier'])}, defaultdict(list)
    for r in read('player_gameweeks'):
        if (r['gw'], r['player_id']) in used:
            out[int(r['gw'])] += [[int(r['player_id']), what] for what, col in (('red', 'red_cards'), ('og', 'own_goals'), ('pen', 'penalties_missed')) if int(r[col])]
    return {g: sorted(out[g]) for g in sorted(out)}


def oddities(read, ix):
    """Small facts for the stranger awards: cards, missed penalties, chances wasted, early exits and how close a transfer came to the deadline."""
    out = [{'yellow': 0, 'red': 0, 'pens': [], 'late': None, 'xg': 0, 'goals': 0, 'baths': 0} for _ in ix]
    form = {(r['player_id'], r['gw']): r for r in read('player_gameweeks')}
    for p in read('picks'):
        r = form.get((p['player_id'], p['gw']))
        if r and int(p['multiplier']):
            o = out[ix[p['entry_id']]]
            o['yellow'] += int(r['yellow_cards'])
            o['red'] += int(r['red_cards'])
            o['pens'] += [[int(p['player_id']), int(p['gw'])]] * int(r['penalties_missed'])
            o['xg'] += float(r['expected_goals'])
            o['goals'] += int(r['goals_scored'])
            # two matches in one week cannot be told apart, so only single-match weeks count
            o['baths'] += len(matches(r)) == 1 and int(r['starts']) == 1 and int(r['minutes']) < 60
    deadline = {g['gw']: when(g['deadline_utc']) for g in read('gameweeks')}
    for t in read('transfers'):
        left = (deadline[t['gw']] - when(t['time_utc'])).total_seconds()
        o = out[ix[t['entry_id']]]
        if left >= 0 and (o['late'] is None or left < o['late'][0]):
            o['late'] = [left, int(t['gw']), int(t['player_in_id']), int(t['player_out_id'])]
    for o in out:
        if o['late']:
            o['late'][0] = int(o['late'][0] // 60)
        o['xg'] = round(o['xg'], 2)
    return out


matches = lambda r: re.findall(r'\d+', r['fixture_ids'])


def bottom_club(read, upto):
    """The club last in the Premier League after gameweek `upto`: on points, then goal difference, then goals scored."""
    table = {}
    for f in read('fixtures'):
        if f['gw'] and int(f['gw']) <= upto and f['finished'] == 'True':
            h, a = int(f['home_score']), int(f['away_score'])
            for club, x, y in ((f['home'], h, a), (f['away'], a, h)):
                t = table.setdefault(club, [0, 0, 0])
                t[0] += 3 * (x > y) + (x == y)
                t[1] += x - y
                t[2] += x
    return min(table, key=lambda c: (table[c], c)) if table else None


def club_points(read, ix):
    """Points each team counted from Man City players and from the bottom club's, as {club: [{player: points} for each team]}.

    Players change clubs, and the feed lists only the current one, so the club comes from the match they played in.
    """
    picks = read('picks')
    end = bottom_club(read, max(int(p['gw']) for p in picks))
    out = {c: [{} for _ in ix] for c in dict.fromkeys(['MCI', end]) if c}
    sides = {f['fixture_id']: (f['home'], f['away']) for f in read('fixtures')}
    form = {(r['player_id'], r['gw']): r for r in read('player_gameweeks')}
    for p in picks:
        r = form.get((p['player_id'], p['gw']))
        if not r or not int(p['multiplier']) or not matches(r):
            continue
        # "COV (H)" means at home to Coventry; nobody can move clubs between two matches of the same gameweek
        club = sides[matches(r)[0]]['(H)' not in r['opponent'].split(')')[0] + ')']
        if club in out:
            mine = out[club][ix[p['entry_id']]]
            mine[p['player_id']] = mine.get(p['player_id'], 0) + int(r['total_points']) * int(p['multiplier'])
    return {'bottom': end, 'points': out}


def subs_problems(read):
    """Replays every real gameweek through auto_subs. If it matches FPL each time, the what-if table can be trusted."""
    pos = {p['player_id']: p['position'] for p in read('players')}
    played = {(r['player_id'], r['gw']): featured(r) for r in read('player_gameweeks')}
    squad, subs, bad = defaultdict(list), defaultdict(list), []
    for p in read('picks'):
        squad[p['entry_id'], p['gw'], p['team_name']].append(p)
    for s in read('auto_subs'):
        subs[s['entry_id'], s['gw']].append(s)
    for (e, g, name), team in squad.items():
        if team[0]['chip'] == 'bboost':
            continue
        xi = auto_subs(original_slots(team, subs[e, g]), pos, lambda p: played.get((p, g), False))
        if set(xi) != {p['player_id'] for p in team if int(p['multiplier'])}:
            bad.append(f'{name} GW{g}: auto-subs do not match FPL')
    return bad
