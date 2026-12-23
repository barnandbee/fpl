"""Checks that a raw download has the keys build_csvs.py reads. Prints key names only, never values.

Run: python scripts/check_structure.py private/raw/banter_league_raw.json
"""
import json, sys

PICK = 'element position multiplier is_captain is_vice_captain element_type'
NEED = {
    '$': 'fetched_at league bootstrap entries history transfers picks live summaries fixtures',
    '$.league.standings.results[]': 'entry entry_name player_name rank total',
    '$.bootstrap': 'events phases teams elements element_types',
    '$.bootstrap.events[]': 'id deadline_time average_entry_score finished data_checked highest_score most_selected most_captained most_transferred_in top_element top_element_info',
    '$.bootstrap.phases[]': 'name start_event stop_event',
    '$.bootstrap.teams[]': 'id name short_name',
    '$.bootstrap.element_types[]': 'id singular_name_short',
    '$.bootstrap.elements[]': 'id web_name first_name second_name team element_type now_cost cost_change_start total_points points_per_game form selected_by_percent status minutes starts goals_scored assists clean_sheets goals_conceded saves bonus bps yellow_cards red_cards defensive_contribution expected_goals expected_assists expected_goal_involvements ict_index',
    '$.entries.<id>': 'id name started_event',
    '$.history.<id>': 'current past chips',
    '$.history.<id>.current[]': 'event points total_points rank overall_rank bank value event_transfers event_transfers_cost points_on_bench',
    '$.history.<id>.past[]': 'season_name total_points rank',
    '$.history.<id>.chips[]': 'name event',
    '$.transfers.<id>[]': 'element_in element_in_cost element_out element_out_cost event time',
    '$.picks.<id>.<id>': 'active_chip automatic_subs entry_history picks',
    '$.picks.<id>.<id>.picks[]': PICK,
    '$.picks.<id>.<id>.automatic_subs[]': 'element_in element_out event',
    '$.live.<id>.elements[]': 'id stats explain',
    '$.live.<id>.elements[].stats': 'minutes total_points starts goals_scored assists clean_sheets goals_conceded bonus bps saves expected_goals',
    '$.live.<id>.elements[].explain[]': 'fixture',
    '$.summaries.<id>[]': 'fixture round value was_home',
    '$.fixtures[]': 'id event kickoff_time team_h team_a team_h_score team_a_score finished team_h_difficulty team_a_difficulty',
}


def walk(node, path, seen):
    if isinstance(node, dict):
        if node and all(k.isdigit() for k in node):
            for v in node.values():
                walk(v, path + '.<id>', seen)
        else:
            here = set(node)
            seen[path] = seen[path] & here if path in seen else here
            for k, v in node.items():
                if isinstance(v, (dict, list)):
                    walk(v, f'{path}.{k}', seen)
    elif isinstance(node, list):
        for v in node:
            walk(v, path + '[]', seen)


def problems(raw, show=False):
    """Every record at a path must carry the needed keys. Empty lists are allowed."""
    seen = {}
    walk(raw, '$', seen)
    out = []
    for path, keys in NEED.items():
        if path not in seen:
            if not path.endswith(('chips[]', 'automatic_subs[]', '.past[]', 'transfers.<id>[]')):
                out.append(f'{path} is missing')
            continue
        gone = sorted(set(keys.split()) - seen[path])
        if gone:
            out.append(f'{path} has lost: {", ".join(gone)}')
        if show:
            print(path, '->', ' '.join(sorted(seen[path])))
    return out


if __name__ == '__main__':
    with open(sys.argv[1], encoding='utf-8') as f:
        bad = problems(json.load(f), show=True)
    print('\n' + ('\n'.join(bad) if bad else 'Structure OK'))
    sys.exit(bool(bad))
