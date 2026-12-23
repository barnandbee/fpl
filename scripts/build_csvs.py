"""Rebuilds every CSV in the parent folder from banter_league_raw.json. Run: python raw/build_csvs.py"""
import json,csv,collections as c,itertools as it
from pathlib import Path
R=Path(__file__).resolve().parent;O=R.parent
D=json.load(open(R/'banter_league_raw.json',encoding='utf-8'));B=D['bootstrap']
def w(n,rows):
    with open(O/n,'w',newline='',encoding='utf-8') as f:
        x=csv.DictWriter(f,fieldnames=list(rows[0]));x.writeheader();x.writerows(rows)
    print(f'{n:26}{len(rows):6} rows')
team={t['id']:t for t in B['teams']};POS={t['id']:t['singular_name_short'] for t in B['element_types']}
P={e['id']:e for e in B['elements']};LV={int(g):{e['id']:e for e in v['elements']} for g,v in D['live'].items()}
GW=sorted(LV);LAST=GW[-1];FX={f['id']:f for f in D['fixtures']}
def pts(p,g): return LV[g][p]['stats']['total_points'] if p in LV[g] else 0
def mins(p,g): return LV[g][p]['stats']['minutes'] if p in LV[g] else 0
name=lambda p:P[p]['web_name']
price={int(i):{h['round']:h['value'] for h in v} for i,v in D['summaries'].items() if v}
def pr(p,g):
    d=price.get(p,{})
    return d[g]/10 if g in d else ''
M=[str(r['entry']) for r in D['league']['standings']['results']]
TN={i:D['entries'][i]['name'] for i in M};MN={r['entry']:r['player_name'] for r in D['league']['standings']['results']}
who=lambda i:{'entry_id':i,'team_name':TN[i],'manager':MN[int(i)]}
H={i:{h['event']:h for h in D['history'][i]['current']} for i in M}
CH={i:{x['event']:x['name'] for x in D['history'][i]['chips']} for i in M}
PK={i:{int(g):p for g,p in D['picks'][i].items() if p} for i in M}
SQ={i:{g:{x['element']:x for x in p['picks']} for g,p in PK[i].items()} for i in M}
TR={i:sorted(D['transfers'][i],key=lambda t:t['time']) for i in M}
net={i:{g:h['points']-h['event_transfers_cost'] for g,h in H[i].items()} for i in M}
def rank(vals,i): return 1+sum(v>vals[i] for v in vals.values())
tot={g:{i:H[i][g]['total_points'] for i in M if g in H[i]} for g in GW}
gwn={g:{i:net[i][g] for i in M if g in H[i]} for g in GW}
# permanent squads: a Free Hit week keeps the squad from the week before
PERM={}
for i in M:
    PERM[i]={};prev=None
    for g in sorted(SQ[i]):
        PERM[i][g]=prev if CH[i].get(g)=='freehit' else set(SQ[i][g]);prev=PERM[i][g]
def best(i,g):
    chip=CH[i].get(g);s=sorted(((pts(p,g),x['element_type']) for p,x in SQ[i][g].items()),reverse=True)
    m=2 if chip=='3xc' else 1
    if chip=='bboost': return sum(p for p,_ in s)+s[0][0]
    by={k:[p for p,t in s if t==k] for k in (1,2,3,4)};r=[]
    for d in range(3,6):
        for f in range(1,4):
            k=10-d-f
            if 2<=k<=5:
                xi=by[1][:1]+by[2][:d]+by[3][:k]+by[4][:f];r.append(sum(xi)+m*max(xi))
    return max(r)
# --- managers
w('managers.csv',[{**who(i),'league_rank':rank(tot[LAST],i),'total_points':tot[LAST][i],'overall_rank':H[i][LAST]['overall_rank'],
 'started_gw':D['entries'][i]['started_event'],'total_transfers':sum(h['event_transfers'] for h in H[i].values()),'total_hits_cost':sum(h['event_transfers_cost'] for h in H[i].values()),
 'total_bench_points':sum(h['points_on_bench'] for h in H[i].values()),'team_value':H[i][LAST]['value']/10,'bank':H[i][LAST]['bank']/10,
 'gws_won':sum(gwn[g].get(i)==max(gwn[g].values()) for g in GW),'gws_last':sum(gwn[g].get(i)==min(gwn[g].values()) for g in GW),'gws_top_of_league':sum(i in tot[g] and rank(tot[g],i)==1 for g in GW),
 'best_gw_net':max(net[i].values()),'worst_gw_net':min(net[i].values()),'seasons_played_before':len(D['history'][i]['past'])} for i in M])
ph={}
for p in B['phases']:
    if p['name']!='Overall':
        for g in range(p['start_event'],p['stop_event']+1): ph[g]=p['name']
nm=lambda x:name(x) if x in P else ''
w('gameweeks.csv',[{'gw':e['id'],'month':ph.get(e['id'],''),'deadline_utc':e['deadline_time'],'finished':e['finished'],'global_average':e['average_entry_score'] if e['finished'] else '','global_highest':e['highest_score'] or '',
 'league_average_net':round(sum(gwn[e['id']].values())/len(gwn[e['id']]),2) if e['id'] in gwn else '','most_selected':nm(e['most_selected']),'most_captained':nm(e['most_captained']),'most_transferred_in':nm(e['most_transferred_in']),
 'top_player':nm(e['top_element']),'top_player_points':(e.get('top_element_info') or {}).get('points','')} for e in B['events']])
rows=[]
avg={e['id']:e['average_entry_score'] for e in B['events']}
for g in GW:
    for i in M:
        if g not in H[i]: continue
        h=H[i][g];s=SQ[i][g];cap=next(p for p in s if s[p]['is_captain']);vc=next(p for p in s if s[p]['is_vice_captain'])
        ef=next((p for p in s if s[p]['multiplier']>1),None);mx=best(i,g)
        prev=rank(tot[g-1],i) if g>1 and i in tot[g-1] else ''
        rk=rank(tot[g],i);posp=c.Counter()
        for p,x in s.items(): posp[x['element_type']]+=x['multiplier']*pts(p,g)
        rows.append({'gw':g,**who(i),'gross_points':h['points'],'hit_cost':h['event_transfers_cost'],'net_points':net[i][g],'total_points':h['total_points'],'gw_rank_in_league':rank(gwn[g],i),'league_rank':rk,'league_rank_change':prev-rk if prev else '',
         'gap_to_leader':max(tot[g].values())-h['total_points'],'vs_global_average':net[i][g]-avg[g],'gw_rank_global':h['rank'],'overall_rank':h['overall_rank'],'transfers':h['event_transfers'],'chip':CH[i].get(g,''),
         'points_on_bench':h['points_on_bench'],'best_possible_points':mx,'points_missed':mx-h['points'],'captain':name(cap),'captain_id':cap,'vice_captain':name(vc),'scoring_captain':name(ef) if ef else '','captain_multiplier':s[ef]['multiplier'] if ef else 0,
         'captain_base_points':pts(ef,g) if ef else 0,'captain_total_points':s[ef]['multiplier']*pts(ef,g) if ef else 0,'gkp_points':posp[1],'def_points':posp[2],'mid_points':posp[3],'fwd_points':posp[4],
         'team_value':h['value']/10,'bank':h['bank']/10})
w('manager_gameweeks.csv',rows)
w('picks.csv',[{'gw':g,**who(i),'player_id':p,'player':name(p),'club':team[P[p]['team']]['short_name'],'position':POS[x['element_type']],'squad_slot':x['position'],'started':int(x['multiplier']>0),'is_captain':int(x['is_captain']),'is_vice_captain':int(x['is_vice_captain']),'multiplier':x['multiplier'],
 'minutes':mins(p,g),'player_points':pts(p,g),'points_counted':x['multiplier']*pts(p,g),'price':pr(p,g),'chip':CH[i].get(g,'')} for g in GW for i in M if g in SQ[i] for p,x in sorted(SQ[i][g].items(),key=lambda z:z[1]['position'])])
w('auto_subs.csv',[{'gw':g,**who(i),'player_in_id':a['element_in'],'player_in':name(a['element_in']),'player_out_id':a['element_out'],'player_out':name(a['element_out']),'points_gained':pts(a['element_in'],g)-pts(a['element_out'],g)} for g in GW for i in M if g in PK[i] for a in PK[i][g]['automatic_subs']])
# --- transfers
rows=[]
for i in M:
    for t in TR[i]:
        g=t['event']
        if g>LAST: continue
        a,b,chip=t['element_in'],t['element_out'],CH[i].get(g,'')
        final=a in SQ[i][g]
        # if the outgoing player was himself only bought this gameweek, trace back to the player really replaced
        root=b;seen=set()
        while (prior:=[u for u in TR[i] if u['event']==g and u['element_in']==root and u['time']<t['time']]) and root not in seen:
            seen.add(root);root=prior[-1]['element_out']
        undone=final and root==a
        held=[]
        if final and not undone:
            if chip=='freehit': held=[g]
            else:
                for q in range(g,LAST+1):
                    if a not in PERM[i][q]: break
                    if CH[i].get(q)!='freehit': held.append(q)
        r={'gw':g,'time_utc':t['time'],**who(i),'chip':chip,'player_in_id':a,'player_in':name(a),'player_in_price':t['element_in_cost']/10,'player_out_id':b,'player_out':name(b),'player_out_price':t['element_out_cost']/10,
           'replaced_player':name(root) if held else '','in_final_squad':int(bool(held)),'hit_cost_share':round(H[i][g]['event_transfers_cost']/max(H[i][g]['event_transfers'],1),2)}
        for k in (1,3,5):
            ok=held and (k==1 or chip!='freehit') and g+k-1<=LAST
            r[f'net_points_{k}gw']=sum(pts(a,q)-pts(root,q) for q in range(g,g+k)) if ok else ''
        r.update({'gws_held':len(held) if held else '','still_owned':int(bool(held) and chip!='freehit' and a in PERM[i][LAST]) if held else '',
          'in_points_while_held':sum(pts(a,q) for q in held) if held else '','out_points_same_gws':sum(pts(root,q) for q in held) if held else '',
          'net_points_while_held':sum(pts(a,q)-pts(root,q) for q in held) if held else '','in_points_counted':sum(SQ[i][q][a]['multiplier']*pts(a,q) for q in held if a in SQ[i][q]) if held else '',
          'player_in_price_now':P[a]['now_cost']/10,'price_change_since':round((P[a]['now_cost']-t['element_in_cost'])/10,1)})
        r['net_after_hit']=round(r['net_points_while_held']-r['hit_cost_share'],2) if held else ''
        rows.append(r)
rows.sort(key=lambda r:(r['gw'],r['time_utc']));w('transfers.csv',rows)
# --- ownership spells
rows=[]
for i in M:
    gs=sorted(PERM[i])
    for p in set().union(*PERM[i].values()):
        for own,grp in it.groupby(gs,lambda q:p in PERM[i][q]):
            if not own: continue
            z=list(grp);use=[q for q in z if CH[i].get(q)!='freehit']
            if not use: continue
            buy=[t['element_in_cost'] for t in TR[i] if t['event']==z[0] and t['element_in']==p]
            sell=[t['element_out_cost'] for t in TR[i] if t['element_out']==p and t['event']==z[-1]+1]
            bp=buy[-1]/10 if buy else pr(p,z[0]);cnt=sum(SQ[i][q][p]['multiplier']*pts(p,q) for q in use);raw=sum(pts(p,q) for q in use)
            rows.append({**who(i),'player_id':p,'player':name(p),'club':team[P[p]['team']]['short_name'],'position':POS[P[p]['element_type']],'from_gw':z[0],'to_gw':z[-1],'still_owned':int(z[-1]==LAST),'gws_owned':len(use),'gws_started':sum(SQ[i][q][p]['multiplier']>0 for q in use),
             'gws_captained':sum(SQ[i][q][p]['multiplier']>1 for q in use),'bought_as':'transfer' if buy else 'initial squad','buy_price':bp,'sell_price':sell[-1]/10 if sell else '','price_now':P[p]['now_cost']/10,
             'player_points':raw,'points_counted':cnt,'points_left_on_bench':sum(pts(p,q) for q in use if SQ[i][q][p]['multiplier']==0),'points_per_gw':round(raw/len(use),2),'points_per_gw_per_million':round(raw/len(use)/bp,3) if bp else ''})
rows.sort(key=lambda r:(M.index(r['entry_id']),r['from_gw'],-r['points_counted']));w('player_ownership_spells.csv',rows)
w('chips.csv',[{'gw':g,**who(i),'chip':n,'net_points':net[i][g],'gw_rank_in_league':rank(gwn[g],i),'chip_points_gained':sum(pts(p,g) for p,x in SQ[i][g].items() if x['position']>11) if n=='bboost' else sum(pts(p,g) for p,x in SQ[i][g].items() if x['multiplier']==3) if n=='3xc' else ''} for i in M for g,n in sorted(CH[i].items())])
# --- head to head
rows=[];S=c.defaultdict(c.Counter)
for g in GW:
    for a,b in it.combinations([m for m in M if g in H[m]],2):
        x,y=net[a][g],net[b][g];xa={p for p,v in SQ[a][g].items()};xb={p for p,v in SQ[b][g].items()}
        rows.append({'gw':g,'entry_id_a':a,'team_a':TN[a],'points_a':x,'entry_id_b':b,'team_b':TN[b],'points_b':y,'margin_a':x-y,'winner':TN[a] if x>y else TN[b] if y>x else 'Draw','shared_players':len(xa&xb),'total_a':tot[g][a],'total_b':tot[g][b]})
        for m,n,u,v in((a,b,x,y),(b,a,y,x)):
            s=S[m,n];s['p']+=1;s['w' if u>v else 'l' if u<v else 'd']+=1;s['f']+=u;s['a']+=v;s['sh']+=len(xa&xb);s['bw']=max(s['bw'],u-v);s['bl']=max(s['bl'],v-u)
w('head_to_head_gameweeks.csv',rows)
w('head_to_head_summary.csv',[{**who(m),'opponent_entry_id':n,'opponent_team':TN[n],'played':s['p'],'won':s['w'],'drawn':s['d'],'lost':s['l'],'points_for':s['f'],'points_against':s['a'],'difference':s['f']-s['a'],'biggest_win':s['bw'],'biggest_loss':s['bl'],'avg_shared_players':round(s['sh']/s['p'],2)} for (m,n),s in sorted(S.items(),key=lambda k:(M.index(k[0][0]),M.index(k[0][1])))])
rows=[]
for g in GW:
    act=[m for m in M if g in SQ[m]];o=c.defaultdict(c.Counter)
    for m in act:
        for p,x in SQ[m][g].items(): o[p]['o']+=1;o[p]['s']+=x['multiplier']>0;o[p]['c']+=x['is_captain'];o[p]['e']+=x['multiplier']
    rows+=[{'gw':g,'player_id':p,'player':name(p),'club':team[P[p]['team']]['short_name'],'position':POS[P[p]['element_type']],'owners':k['o'],'starters':k['s'],'captains':k['c'],'managers_active':len(act),'ownership_pct':round(100*k['o']/len(act),1),'effective_ownership_pct':round(100*k['e']/len(act),1),'player_points':pts(p,g)} for p,k in sorted(o.items(),key=lambda z:(-z[1]['o'],-pts(z[0],g)))]
w('league_ownership.csv',rows)
# --- players
used={p for i in M for s in SQ[i].values() for p in s}
w('players.csv',[{'player_id':p,'player':e['web_name'],'full_name':e['first_name']+' '+e['second_name'],'club':team[e['team']]['short_name'],'position':POS[e['element_type']],'price_start':(e['now_cost']-e['cost_change_start'])/10,'price_now':e['now_cost']/10,'price_change':e['cost_change_start']/10,
 'total_points':e['total_points'],'points_per_million':round(e['total_points']/(e['now_cost']/10),2),'points_per_game':e['points_per_game'],'form':e['form'],'global_ownership_pct':e['selected_by_percent'],'ever_owned_in_league':int(p in used),'league_owners_now':sum(p in PERM[i][LAST] for i in M),'status':e['status'],
 **{k:e[k] for k in 'minutes starts goals_scored assists clean_sheets goals_conceded saves bonus bps yellow_cards red_cards defensive_contribution expected_goals expected_assists expected_goal_involvements ict_index'.split()}} for p,e in sorted(P.items(),key=lambda z:-z[1]['total_points'])])
K='minutes starts goals_scored assists clean_sheets goals_conceded own_goals penalties_saved penalties_missed yellow_cards red_cards saves bonus bps defensive_contribution expected_goals expected_assists expected_goals_conceded influence creativity threat ict_index'.split()
rows=[]
for g in GW:
    for p,e in LV[g].items():
        if not(e['stats']['minutes'] or p in used) or p not in P: continue
        hh={h['fixture']:h for h in (D['summaries'].get(str(p)) or []) if h['round']==g};o=[]
        for x in e['explain']:
            f=FX[x['fixture']];h=hh.get(f['id']);tm=P[p]['team']
            home=h['was_home'] if h else True if tm==f['team_h'] else False if tm==f['team_a'] else None  # None: player has since changed club
            if home is not None: o.append(f"{team[f['team_a' if home else 'team_h']]['short_name']} ({'H' if home else 'A'})")
        opp=' + '.join(o)
        rows.append({'gw':g,'player_id':p,'player':name(p),'club':team[P[p]['team']]['short_name'],'position':POS[P[p]['element_type']],'fixture_ids':'+'.join(str(f['fixture']) for f in e['explain']),'opponent':opp,'price':pr(p,g),'total_points':e['stats']['total_points'],**{k:e['stats'].get(k,'') for k in K}})
w('player_gameweeks.csv',rows)
w('fixtures.csv',[{'fixture_id':f['id'],'gw':f['event'] or '','kickoff_utc':f['kickoff_time'] or '','home':team[f['team_h']]['short_name'],'away':team[f['team_a']]['short_name'],'home_score':'' if f['team_h_score'] is None else f['team_h_score'],'away_score':'' if f['team_a_score'] is None else f['team_a_score'],'finished':f['finished'],'home_difficulty':f['team_h_difficulty'],'away_difficulty':f['team_a_difficulty']} for f in D['fixtures']])
w('clubs.csv',[{'club_id':t['id'],'club':t['short_name'],'club_name':t['name']} for t in B['teams']])
w('past_seasons.csv',[{**who(i),'season':s['season_name'],'total_points':s['total_points'],'overall_rank':s['rank']} for i in M for s in D['history'][i]['past']])
