import {setScore,tournamentGroups} from './tournament-series.js?v=aa37a47e4248';

const pct=n=>Number.isFinite(n)?(n*100).toFixed(1)+'%':'—';
const modes={match:'매치',set:'세트',half:'전·후반'};
const fields=[['games','출전 수'],['rate','승률'],['wins','승리 수'],['name','이름순']];
const teamNames=index=>[...new Set(index.series.flatMap(g=>[g[0],g[1]]))].sort((a,b)=>a.localeCompare(b,'ko'));
const minValues=[1,5,10,20,50,100];
function record(name,team,side){
 return {name,team,side,games:0,wins:0,draws:0,losses:0,points:0,against:0,form:[],picks:new Map()};
}
function add(r,outcome,points=0,against=0){
 r.games++;
 if(outcome==='승')r.wins++;
 else if(outcome==='무')r.draws++;
 else r.losses++;
 r.points+=points;r.against+=against;
 if(r.form.length<5)r.form.push(outcome);
}
function breakdown(stats,rows,index,filters){
 return stats.unit==='half'?tournamentGroups(rows,index,filters,'set'):stats.records;
}

// One result per team, or per (team, name, faction), inside a complete
// match/set. The character counts retain the individual drafts they came from.
export function competitionReport({bundle,stats,filters={},settings={}}){
 const {rows,index,players}=bundle;
 const isPlayer=settings.tourMode==='players',half=stats.unit==='half';
 const results=new Map(),matches=[];
 const search=(settings.proQuery||'').trim().toLowerCase();
 const get=(key,name,team,side)=>{
  if(!results.has(key))results.set(key,record(name,team,side));
  return results.get(key);
 };
 let drafts=0,named=0,slots=0;
 for(const g of breakdown(stats,rows,index,filters)){
  const [a,b,winner,sets]=g,names=[a,b];
  if(settings.tourYear&&!rows[sets[0][1]][0].startsWith(settings.tourYear+'-'))continue;
  if(settings.team&&!names.includes(settings.team)||settings.rival&&!names.includes(settings.rival))continue;
  let matched=false;
  for(const team of [0,1]){
   const name=names[team];
   if(settings.team&&name!==settings.team||settings.rival&&names[1-team]!==settings.rival)continue;
   const present=new Set(),score=[0,0];
   const teamRow=isPlayer?null:get(name,name,name,'');
   for(const set of sets){
    const [,first,second,firstHunter]=set;
    const pair=setScore(rows,set);
    score[0]+=pair[team];score[1]+=pair[1-team];
    for(const i of [first,second]){
     const row=rows[i],asHunter=(i===first?firstHunter:1-firstHunter)===team;
     const outcome=row[5]==='무'?'무':(row[5]==='승')===asHunter?'승':'패';
     if(!isPlayer){
      if(half)add(teamRow,outcome);
      present.add(teamRow);
      continue;
     }
     if(filters.map&&row[1]!==filters.map)continue;
     const side=asHunter?'감시자':'생존자';
     if(settings.proSide&&settings.proSide!==side)continue;
     const ids=asHunter?[row[2]]:row[3];
     for(let j=0;j<ids.length;j++){
      const id=ids[j];
      if(settings.proCharacter&&settings.proCharacter!==id)continue;
      slots++;
      const key=players.rows[i]?.[asHunter?0:j+1];
      if(!Number.isInteger(key)||!players.names[key])continue;
      named++;
      const nickname=players.names[key];
      if(search&&!nickname.toLowerCase().includes(search))continue;
      const r=get(JSON.stringify([name,key,side]),nickname,name,side);
      r.picks.set(id,1+(r.picks.get(id)||0));drafts++;
      if(half)add(r,outcome);
      present.add(r);
     }
    }
   }
   if(!half)for(const r of present)add(r,winner===2?'무':winner===team?'승':'패',score[0],score[1]);
   if(present.size)matched=true;
  }
  if(matched)matches.push(g);
 }
 const min=minValues.includes(+settings.proMin)?+settings.proMin:1;
 const sort=fields.find(([key])=>key===settings.proSort)?.[0]||'games';
 const list=[...results.values()].filter(r=>r.games>=min);
 for(const r of list)r.rate=r.wins/r.games;
 list.sort((a,b)=>(sort==='name'?a.name.localeCompare(b.name,'ko'):b[sort]-a[sort])||b.games-a.games||a.name.localeCompare(b.name,'ko')||a.team.localeCompare(b.team,'ko'));
 return {list,matches,drafts,named,slots};
}

// Only paired sets participate. A set is counted once, regardless of both
// factions having played the same map. Survivor counts are per individual half.
export function splitReport(bundle,filters={},year=''){
 const {rows,index}=bundle;
 const maps=new Map(),rounds=new Map();
 for(const [,,winner,sets] of tournamentGroups(rows,index,filters,'set')){
  const [label,x,y]=sets[0];
  if(year&&!rows[x][0].startsWith(year+'-'))continue;
  for(const [group,key] of [[maps,rows[x][1]],[rounds,label]]){
   if(!group.has(key))group.set(key,{name:key,sets:0,draws:0,hunter:0,survivor:0,ties:0,escaped:0,distribution:[0,0,0,0,0]});
   const m=group.get(key);m.sets++;if(winner===2)m.draws++;
   for(const i of [x,y]){
    const n=rows[i][6];
    m.escaped+=n;m.distribution[n]++;
    if(n===2)m.ties++;else if(n<2)m.hunter++;else m.survivor++;
   }
  }
 }
 return {maps:[...maps.values()].sort((a,b)=>b.sets-a.sets),rounds:[...rounds.values()].sort((a,b)=>(a.name||99)-(b.name||99))};
}

export function competitionHTML({bundle,stats,settings:s,filters,series,characters,esc,num,select,noData}){
 const player=s.tourMode==='players',unit=modes[stats.unit];
 const teams=teamNames(bundle.index);
 const years=[...new Set(bundle.rows.map(row=>row[0].slice(0,4)))].sort().reverse();
 const year=select('tourYear','개최 연도',[['','전체 연도'],...years.map(y=>[y,y+'년'])],s.tourYear);
 const grid=(label,heads,body)=>`<div class="statistics-table-wrap" role="region" aria-label="${label}" tabindex="0"><table class="statistics-table stats-analysis"><thead><tr>${heads.map(h=>`<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${body}</tbody></table></div>`;
 if(s.tourMode==='splits'){
  const result=splitReport(bundle,filters,s.tourYear);
  const split=(rows,heading,round=false)=>`<h3 class="section-gap">${heading}</h3>`+grid(heading,[round?'세트 순서':'맵','세트 수','세트 무승부율','감시자 승','무승부','생존자 승','평균 탈출','0명','1명','2명','3명','4명'],rows.map(r=>{
   const total=r.sets*2;
   return `<tr><th scope="row">${round?r.name?r.name+'세트':'연장전':esc(r.name)}</th><td>${num(r.sets)}</td><td>${pct(r.draws/r.sets)}</td>${[r.hunter,r.ties,r.survivor].map(n=>`<td>${pct(n/total)}<small>${num(n)}회</small></td>`).join('')}<td>${(r.escaped/total).toFixed(2)}명</td>${r.distribution.map(n=>`<td>${num(n)}</td>`).join('')}</tr>`;
  }).join(''));
  return `<div class="statistics-filters">${year}</div><p class="statistics-caption">전·후반을 모두 확인한 세트만 집계합니다. 세트 무승부율은 양 팀의 합산 점수 기준입니다. 진영별 승패와 탈출 인원은 전·후반을 각각 한 번씩 셉니다. 0~4명 열에는 탈출 인원별 횟수를 표시합니다.</p>`+(result.maps.length?split(result.maps,'맵별 결과')+split(result.rounds,'세트 순서별 결과',true):noData('선택한 조건에 맞는 세트가 없습니다.'));
 }
 const options=names=>names.map(n=>[n,n]);
 const tools=`<div class="statistics-filters report-filters">${year}${select('team','팀',[['','전체 팀'],...options(teams)],s.team)}${select('rival','상대 팀',[['','전체 상대'],...options(teams.filter(n=>n!==s.team))],s.rival)}</div>
 ${player?`<div class="statistics-filters report-filters"><label class="filter-label">선수명<input class="filter-select" type="search" id="pro-search" placeholder="선수명 검색" maxlength="50" value="${esc(s.proQuery||'')}" autocomplete="off"></label>${select('proSide','출전 진영',[['','양 진영'],['감시자','감시자'],['생존자','생존자']],s.proSide)}${select('proCharacter','사용 캐릭터',[['','전체 캐릭터'],...characters.filter(c=>!s.proSide||c.side===s.proSide).map(c=>[c.id,c.name])],s.proCharacter)}</div>`:''}
 <div class="statistics-filters report-filters">${select('proMin','최소 출전',minValues.map(n=>[String(n),n+'회 이상']),s.proMin)}${select('proSort','정렬',fields,s.proSort)}</div>`;
 if(player&&!bundle.players)return tools+'<p class="note warm">선수 자료를 불러오지 못했습니다. <button class="btn small" data-action="retry">다시 시도</button></p>';
 const {list,matches,named,slots}=competitionReport({bundle,stats,filters,settings:s});
 const max=Math.max(1,Math.ceil(list.length/15)),page=Math.min(max,Math.max(1,parseInt(s.proPage,10)||1));
 const shown=list.slice((page-1)*15,page*15);
 const cap=`<p class="statistics-caption">${player?'팀·선수명·진영이 같은 기록을 묶습니다. 출전한 팀의 결과이며, 캐릭터 사용 횟수는 전·후반별로 셉니다.':'원문 팀명이 같은 기록을 묶습니다. 팀을 선택하면 아래에서 해당 대진의 밴픽을 확인할 수 있습니다.'} 같은 ${unit}에서 여러 번 출전해도 한 번만 셉니다. ${stats.unit==='half'?'양 팀과 세트 결과가 확인된 전·후반만 표시합니다.':''}${filters.map&&stats.unit==='match'?(player?' 선택한 맵에서 실제로 출전한 선수의 매치 결과입니다.':' 선택한 맵이 나온 매치 전체를 포함합니다.'):''} 최근 결과는 최신 날짜부터 최대 5건입니다.</p>`;
 const byId=Object.fromEntries(characters.map(c=>[c.id,c.name]));
 const body=shown.map(r=>{
  const picks=[...r.picks].sort((a,b)=>b[1]-a[1]);
  return `<tr><th scope="row">${player?esc(r.name)+'<small>'+esc(r.team)+' · '+r.side+'</small>':`<button type="button" class="team-link" data-action="team-record" data-value="${esc(r.team)}">${esc(r.team)}</button>`}</th>
   <td>${num(r.games)}</td><td class="statistics-sorted">${pct(r.rate)}</td><td>${num(r.wins)} · ${num(r.draws)} · ${num(r.losses)}</td>
   ${player?`<td>${picks.length}</td><td>${picks.slice(0,3).map(([id,n])=>esc(byId[id])+' '+num(n)+'회').join(' · ')}</td>`:stats.unit==='half'?'':`<td>${num(r.points)} · ${num(r.against)}</td>`}<td>${r.form.join(' · ')}</td></tr>`;
 }).join('');
 const caption=`<div class="statistics-source"><strong>${player?'선수 기록':'팀 전적'} ${num(list.length)}건</strong><span>${player?'검색 전 선수명 확인 '+num(named)+' / '+num(slots)+'자리':unit+' 기준 · 무승부 포함'}</span></div>`;
 const contents=body?grid(player?'선수 기록':'팀 전적',[player?'선수':'팀','출전','승률','승 · 무 · 패',...(player?['캐릭터 수','주요 캐릭터']:stats.unit==='half'?[]:['득점 · 실점']),'최근 결과'],body):noData('일치하는 기록이 없습니다. 조회 조건을 넓혀 보세요.');
 const pager=max>1?`<div class="series-pager"><button class="btn small" data-action="pro-page" data-page="${page-1}" ${page===1?'disabled':''}>이전</button><span>${page} / ${max}</span><button class="btn small" data-action="pro-page" data-page="${page+1}" ${page===max?'disabled':''}>다음</button></div>`:'';
 return tools+cap+`<div id="pro-results">${caption+contents+pager}</div>`+(!player&&s.team&&list.length&&stats.unit!=='half'?series.directory(bundle,matches,stats.unit,s.seriesPage):'');
}
