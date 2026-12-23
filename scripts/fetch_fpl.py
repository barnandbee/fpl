"""Downloads the league from the public FPL API into banter_league_raw.json.

No login. Only gameweeks that are finished and data-checked are kept.
Any missing piece raises FetchError, so a partial download is never saved.
"""
import json, time, urllib.error, urllib.request
from datetime import datetime, timezone

BASE = 'https://fantasy.premierleague.com/api/'
PAUSE = 0.4
TRIES = 5


class FetchError(Exception):
    pass


def get(path, allow_404=False):
    """One polite request, retried with a growing wait."""
    last = None
    for attempt in range(TRIES):
        time.sleep(PAUSE if attempt == 0 else min(60, 3 * 2 ** attempt))
        try:
            req = urllib.request.Request(BASE + path, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'})
            with urllib.request.urlopen(req, timeout=45) as r:
                return json.loads(r.read().decode('utf-8'))
        except urllib.error.HTTPError as e:
            if e.code == 404:
                if allow_404:
                    return None
                raise FetchError(f'{path} was not found (404).')
            last = f'HTTP {e.code}' + (' (FPL is probably updating the game; try later)' if e.code == 503 else '')
        except (urllib.error.URLError, TimeoutError, ConnectionError, ValueError, OSError) as e:
            last = f'{type(e).__name__}: {e}'
        print(f'  retrying after {last}')
    raise FetchError(f'{path} failed {TRIES} times. Last problem: {last}')


def fetch(league_id, say=print):
    boot = get('bootstrap-static/')
    done = [e['id'] for e in boot['events'] if e['finished'] and e['data_checked']]
    if not done:
        raise FetchError('No finished gameweeks yet.')
    say(f'Finished gameweeks: {done[0]} to {done[-1]}')
    last = done[-1]
    keep = set(done)
    if done != list(range(1, last + 1)):
        raise FetchError(f'Finished gameweeks have a hole in them: {done}. Try again later.')

    league = get(f'leagues-classic/{league_id}/standings/')
    page = league
    while page['standings']['has_next']:
        page = get(f"leagues-classic/{league_id}/standings/?page_standings={page['standings']['page'] + 1}")
        league['standings']['results'] += page['standings']['results']
        league['standings']['has_next'] = page['standings']['has_next']
    ids = [r['entry'] for r in league['standings']['results']]
    if not ids:
        raise FetchError('The league table came back empty.')
    say(f'Teams in the league: {len(ids)}')

    out = {'fetched_at': datetime.now(timezone.utc).isoformat(), 'league': league, 'bootstrap': boot,
           'entries': {}, 'history': {}, 'transfers': {}, 'picks': {}, 'live': {}, 'summaries': {},
           'fixtures': get('fixtures/')}

    used = set()
    skipped = []
    for n, i in enumerate(ids, 1):
        k = str(i)
        e = get(f'entry/{i}/')
        h = get(f'entry/{i}/history/')
        h['current'] = [x for x in h['current'] if x['event'] in keep]
        h['chips'] = [x for x in h['chips'] if x['event'] in keep]
        if not h['current']:
            skipped.append(i)          # joined, but has not finished a gameweek yet
            continue
        out['entries'][k] = {'id': e['id'], 'name': e['name'], 'started_event': e['started_event'],
                             'first': e.get('player_first_name'), 'last': e.get('player_last_name'),
                             'years_active': e.get('years_active'), 'overall_rank': e.get('summary_overall_rank')}
        out['history'][k] = h
        out['transfers'][k] = [t for t in get(f'entry/{i}/transfers/') if t['event'] in keep]
        played = {x['event'] for x in h['current']}
        out['picks'][k] = {}
        for g in done:
            p = get(f'entry/{i}/event/{g}/picks/', allow_404=g not in played)
            out['picks'][k][str(g)] = p if g in played else None
            if g in played:
                if len(p['picks']) != 15:
                    raise FetchError(f'Team {n}, gameweek {g}: expected 15 players, got {len(p["picks"])}.')
                used.update(x['element'] for x in p['picks'])
        for t in out['transfers'][k]:
            used.update((t['element_in'], t['element_out']))
        say(f'  team {n} of {len(ids)} done')
    league['standings']['results'] = [r for r in league['standings']['results'] if r['entry'] not in skipped]
    if skipped:
        say(f'  {len(skipped)} team(s) left out until they finish a gameweek')

    for g in done:
        live = get(f'event/{g}/live/')
        if not live.get('elements'):
            raise FetchError(f'Gameweek {g} has no player scores.')
        out['live'][str(g)] = live
    say('Player scores done')
    for n, p in enumerate(sorted(used), 1):
        out['summaries'][str(p)] = [x for x in get(f'element-summary/{p}/')['history'] if x['round'] in keep]
        if n % 25 == 0 or n == len(used):
            say(f'  player prices {n} of {len(used)}')
    return out
