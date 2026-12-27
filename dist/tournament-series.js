import {cutoff,filterRows} from './model.js?v=60df53155bc6';
import {tournamentStatistics} from './statistics-model.js?v=2f38f3c74053';

const points=[5,3,2,1,0];
const validUnit=unit=>['match','set','half'].includes(unit)?unit:'match';
export const unitNames={match:'전체 매치',set:'세트',half:'전·후반'};
const labels={match:'매치',set:'세트',half:'전·후반'};
const percent=(n,d)=>d?n/d*100:null;

// Each set links two independently verified rows. Each team plays both factions.
export function setScore(rows,[,first,second,hunter]){
 const score=[0,0];
 for(const [i,side] of [[first,hunter],[second,1-hunter]]){
  const escaped=rows[i][6];
  score[side]+=points[escaped];
  score[1-side]+=points[4-escaped];
 }
 return score;
}
const setResult=([a,b])=>a===b?2:a>b?0:1;

export function tournamentGroups(rows,index,filters={},unit='match'){
 const start=cutoff(filters.days,filters.reference);
 const result=[];
 for(const group of index.series){
  const [a,b,winner,sets]=group;
  const row=rows[sets[0][1]];
  if((start&&row[0]<start)||(filters.tournament&&filters.tournament!==row[4]))continue;
  const include=set=>!filters.map||rows[set[1]][1]===filters.map;
  if(unit==='match'){
   if(winner!==null&&sets.some(include))result.push(group);
  }else{
   for(const set of sets)if(include(set))result.push([a,b,setResult(setScore(rows,set)),[set]]);
  }
 }
 return result.sort((x,y)=>rows[y[3][0][1]][0].localeCompare(rows[x[3][0][1]][0]));
}

// Count a character at most once per team per match/set. A missing ban list
// invalidates that team's denominator for the affected faction only. An empty
// hunter list means no ban slot was available, not a decision to skip a ban.
export function seriesStatistics(rows,index,characters,filters={},choice='match',archive=[]){
 const unit=validUnit(choice);
 const records=unit==='half'?[]:tournamentGroups(rows,index,filters,unit);
 if(unit==='half'){
  const stats=tournamentStatistics(rows,archive,characters,filters);
  const applicable=filterRows(rows,filters);
  const subset=new Set(applicable);
  const hunterCounts=new Map();
  let hunters=0;
  for(let i=0;i<rows.length;i++){
   if(!subset.has(rows[i]))continue;
   const bans=index.drafts[i][1];
   if(!bans?.length)continue;
   hunters++;
   for(const id of bans)hunterCounts.set(id,1+(hunterCounts.get(id)||0));
  }
  for(const row of stats.rows){
   row.pickBase=stats.games;
   row.banBase=row.side==='감시자'?hunters:stats.banGames;
   if(row.side==='감시자'){
    row.banCount=hunterCounts.get(row.id)||0;
    row.ban=percent(row.banCount,hunters);
   }
  }
  return {...stats,unit,records,hunterBase:hunters,survivorBase:stats.banGames};
 }
 const byId=new Map(characters.map(c=>[c.id,{id:c.id,name:c.name,side:c.side,appearances:0,wins:0,draws:0,losses:0,banCount:0,unknown:0}]));
 let hunterBase=0,survivorBase=0;
 for(const [,,winner,sets] of records){
  for(const team of [0,1]){
   const picks=new Set(),hunterBans=new Set(),survivorBans=new Set();
   let knownH=true,knownS=true;
   for(const [,first,second,firstHunter] of sets){
    const h=team===firstHunter?first:second,s=team===firstHunter?second:first;
    picks.add(rows[h][2]);
    for(const id of rows[s][3])picks.add(id);
    // The hunter bans survivors and the survivors ban hunters.
    const sb=index.drafts[h][0],hb=index.drafts[s][1];
    if(sb===null)knownS=false;
    else for(const id of sb)survivorBans.add(id);
    if(hb===null)knownH=false;
    else for(const id of hb)hunterBans.add(id);
   }
   for(const id of picks){
    const row=byId.get(id);
    row.appearances++;
    if(winner===2)row.draws++;
    else if(team===winner)row.wins++;
    else row.losses++;
   }
   if(knownH&&hunterBans.size){hunterBase++;for(const id of hunterBans)byId.get(id).banCount++;}
   if(knownS&&survivorBans.size){survivorBase++;for(const id of survivorBans)byId.get(id).banCount++;}
  }
 }
 for(const row of byId.values()){
  row.results=row.appearances;
  row.pickBase=records.length*2;
  row.banBase=row.side==='감시자'?hunterBase:survivorBase;
  row.pick=percent(row.appearances,row.pickBase);
  row.ban=percent(row.banCount,row.banBase);
  row.win=percent(row.wins,row.results);
  row.draw=percent(row.draws,row.results);
  row.loss=percent(row.losses,row.results);
 }
 const date=g=>g?rows[g[3][0][1]][0]:'';
 return {unit,records,rows:[...byId.values()],games:records.length,results:records.length,hunterBase,survivorBase,
  first:date(records.at(-1)),last:date(records[0])};
}

// Require an actual encounter in a single draft. Across the whole series the
// same team can play this pairing repeatedly or the two teams can swap roles.
export function encounters({rows,index},filters,unit,own,opponent){
 const hunter=own.side==='감시자'?own.id:opponent.id;
 const survivor=own.side==='생존자'?own.id:opponent.id;
 const totals={appearances:0,results:0,win:0,draw:0,loss:0,unknown:0};
 for(const [,,winner,sets] of tournamentGroups(rows,index,filters,unit)){
  const teams=new Set();
  for(const [,first,second,firstHunter] of sets){
   for(const i of [first,second]){
    const r=rows[i];
    if((filters.map&&filters.map!==r[1])||r[2]!==hunter||!r[3].includes(survivor))continue;
    const side=i===first?firstHunter:1-firstHunter;
    teams.add(own.id===hunter?side:1-side);
   }
  }
  for(const team of teams){
   totals.appearances++;
   totals.results++;
   if(winner===2)totals.draw++;
   else if(team===winner)totals.win++;
   else totals.loss++;
  }
 }
 return totals;
}

export function createSeriesView({characters,num,esc}){
 const byId=Object.fromEntries(characters.map(c=>[c.id,c.name]));
 const list=values=>values==null?'미확인':values.map(id=>esc(byId[id])).join(' · ')||'없음';
 const pct=n=>Number.isFinite(n)?n.toFixed(1)+'%':'—';
 let last;
 function compute(bundle,filters,choice){
  const unit=validUnit(choice);
  const {rows,index,archive}=bundle;
  const key=JSON.stringify([unit,filters.days,filters.reference,filters.map,filters.tournament]);
  if(!last||last.rows!==rows||last.index!==index||last.key!==key||last.archive!==archive){
   last={rows,index,key,archive,value:seriesStatistics(rows,index,characters,filters,unit,archive)};
  }
  return last.value;
 }
 function controls(unit){
  return `<div class="segmented series-units" role="group" aria-label="대회 집계 단위">${Object.entries(unitNames).map(([k,name])=>`<button type="button" data-action="tour-unit" data-value="${k}" aria-pressed="${validUnit(unit)===k}" class="${validUnit(unit)===k?'active':''}">${name}</button>`).join('')}</div>`;
 }
 function heading(stats,filters){
  const half=stats.unit==='half';
  return `<div class="statistics-source series-source"><span>${esc(stats.first||'—')} ~ ${esc(stats.last||'—')}</span><span>${labels[stats.unit]} <strong>${num(stats.games)}</strong>건 · ${half?'결과 확인 '+num(stats.results)+'건':'양 팀 합계 '+num(stats.games*2)+'회'}</span></div>
  <p class="statistics-caption series-caption">${stats.unit==='match'?'같은 팀이 여러 세트에서 같은 캐릭터를 써도 한 번만 셉니다. 승패는 매치 최종 결과입니다.':half?'진영 교대 전후의 출전과 결과를 각각 집계합니다.':'전·후반 점수를 합쳐 세트 승패를 계산합니다.'}${filters.map&&stats.unit==='match'?' 선택한 맵이 나온 매치의 모든 세트를 포함합니다.':''}</p>`;
 }
 function method(stats){
  const half=stats.unit==='half';
  return `<details class="statistics-coverage"><summary>대회 통계 집계 기준</summary>
   <p class="statistics-caption">${half?'픽률은 전체 전·후반 기록 중 출전한 비율입니다. 무승부를 포함하고 결과 미확인 기록은 승률에서 제외합니다.':'픽률은 두 팀을 각각 한 번씩 세어 해당 캐릭터를 기용한 팀의 비율로 계산합니다. 양 팀이 모두 기용하면 두 팀의 결과를 각각 반영합니다. 승률은 기용한 팀의 승리 비율이며 무승부도 분모에 포함합니다.'}</p>
   <p class="statistics-caption">밴율은 ${half?'해당 진영의 밴 기록이 있는 전·후반':'해당 진영의 밴 기록을 온전히 확인한 팀'} 중 해당 캐릭터를 밴한 비율입니다. 선밴과 이후 밴을 모두 포함하고, 감시자 밴 기회가 없는 경우와 미기재는 제외합니다. 이전 선택에 따른 글로벌 밴은 별도로 표시합니다.</p>
   <p class="statistics-caption">생존자 밴 표본 ${num(stats.survivorBase)}건 · 감시자 밴 표본 ${num(stats.hunterBase)}건. 매치는 양 팀의 모든 세트와 승자를 확인한 경우에만, 세트는 전·후반이 모두 확인된 경우에만 집계합니다. 단위별 기록은 서로 겹칩니다.</p></details>`;
 }
 function card(row){
  return `<div class="series-metrics">${[['픽률',row.pick,row.appearances,row.pickBase],['전체 밴율',row.ban,row.banCount,row.banBase]].map(([label,v,n,base])=>`<div><span>${label}</span><strong>${pct(v)}</strong><small>${base?num(n)+' / '+num(base):'표본 없음'}</small></div>`).join('')}</div>`;
 }
 function gameHTML(bundle,group,unit){
  const {rows,index}=bundle;
  const [a,b,winner,sets]=group;
  const names=[esc(a),esc(b)],entry=rows[sets[0][1]];
  const points=[0,0],wins=[0,0];
  let draws=0;
  const html=sets.map(set=>{
   const [label,first,second,hunter]=set,score=setScore(rows,set);
   const v=setResult(score);
   if(v===2)draws++;else wins[v]++;
   points[0]+=score[0];points[1]+=score[1];
   const halves=[first,second].map((i,j)=>{
    const [, ,hunterId,survivorIds,,,escaped]=rows[i],team=j?1-hunter:hunter;
    const [survivorBans,hunterBans,globalS,globalH]=index.drafts[i];
    const extra=globalS?.length||globalH?.length;
    return `<div class="series-half"><b>${j?'후반':'전반'} · ${num(escaped)}명 탈출</b>
     <p><span>${names[team]} 감시자</span>${list([hunterId])}</p>
     <p><span>${names[1-team]} 생존자</span>${list(survivorIds)}</p>
     <p><span>생존자 밴</span>${list(survivorBans)}</p>
     <p><span>감시자 밴</span>${hunterBans?.length===0?'밴 기회 없음':list(hunterBans)}</p>
     ${extra?`<p><span>글로벌 밴</span>${[globalS,globalH].filter(ids=>ids?.length).map(list).join(' · ')}</p>`:''}</div>`;
   }).join('');
   return `<div class="series-set"><div class="series-score"><strong>${label?label+'세트':'연장전'} · ${esc(rows[first][1])}</strong><span>${names[0]} ${score[0]} : ${score[1]} ${names[1]}</span></div><div class="series-halves">${halves}</div></div>`;
  }).join('');
  const score=unit==='match'?`${wins[0]}승 ${draws}무 ${wins[1]}패 · 총점 ${points[0]} : ${points[1]}`:`${sets[0][0]?sets[0][0]+'세트':'연장전'} · ${esc(entry[1])} · ${points[0]} : ${points[1]}`;
  return `<details class="series-game"><summary><span class="series-date">${esc(entry[0])} · ${esc(entry[4])}</span><strong>${names[0]} vs ${names[1]}</strong><span class="series-result">${winner===2?'무승부':names[winner]+' 승'}</span><span class="series-tally">${score}</span></summary>${html}</details>`;
 }
 function directory(bundle,records,unit,page=1){
  const total=records.length,max=Math.max(1,Math.ceil(total/8));
  const current=Math.max(1,Math.min(page,max));
  const games=records.slice((current-1)*8,current*8);
  if(!total)return '';
  return `<section id="series-records" class="section-gap" aria-label="경기별 밴픽"><div class="heading-inline"><h3>${labels[unit]}별 밴픽</h3><span>${num(total)}건</span></div>
   <p class="statistics-caption">대진을 열면 점수와 양 팀의 픽·밴을 확인할 수 있습니다.${unit==='match'?' 세트 전적은 왼쪽 팀 기준입니다.':''}</p>
   ${games.map(g=>gameHTML(bundle,g,unit)).join('')}
   <div class="series-pager"><button class="btn small" data-action="series-page" data-page="${current-1}" ${current===1?'disabled':''}>이전</button><span role="status">${current} / ${max}</span><button class="btn small" data-action="series-page" data-page="${current+1}" ${current===max?'disabled':''}>다음</button></div></section>`;
 }
 return {draftRecords,controls,compute,card,heading,method,directory,encounters};
}

// An entire match qualifies if at least one of its drafts contains the selected
// combination. It cannot borrow the other side's bans or a later set's bans.
export function draftRecords(bundle,unit,filters,survivors,hunters){
 const {rows,index,archive}=bundle;
 const excluded=new Set((filters.excluded||[]).filter(Boolean));
 const selectedS=survivors.filter(Boolean),selectedH=hunters.filter(Boolean);
 const counts=new Map(),hits=[];
 const has=(bans,ids)=>ids.every(id=>bans?.includes(id));
 const accepts=(row,s,h)=>!excluded.has(row[2])&&(!filters.map||filters.map===row[1])&&
  (s?.length||h?.length)&&(!selectedH.length||h?.length)&&(!selectedS.length||s?.length);
 const count=(record,ids)=>{
  if(!ids.size)return;
  hits.push({record,ids});
  for(const id of ids)counts.set(id,1+(counts.get(id)||0));
 };
 let base=0;
 if(unit==='half'){
  const allowed=new Set(filterRows(rows,filters));
  const key=(row,bans)=>JSON.stringify([row[0],row[1],row[2],[...bans].sort(),row[4]]);
  const used=new Map();
  for(let i=0;i<rows.length;i++){
   const r=rows[i],[s,h]=index.drafts[i];
   if(!allowed.has(r)||!accepts(r,s,h))continue;
   if(!selectedH.length&&s){const k=key(r,s);used.set(k,1+(used.get(k)||0));}
   base++;
   if(has(s,selectedS)&&has(h,selectedH))count([r[0],r[1],r[2],s,r[4],h],new Set([r[2]]));
  }
  // Keep original survivor-only observations where a unique join was impossible.
  if(!selectedH.length)for(const row of filterRows(archive,filters)){
   if(excluded.has(row[2]))continue;
   const k=key(row,row[3]);
   if(used.get(k)){used.set(k,used.get(k)-1);continue;}
   base++;
   if(has(row[3],selectedS))count([...row,null],new Set([row[2]]));
  }
  hits.sort((a,b)=>b.record[0].localeCompare(a.record[0]));
 }else{
  for(const g of tournamentGroups(rows,index,filters,unit)){
   let eligible=false;
   const ids=new Set();
   for(const [,first,second] of g[3]){
    for(const i of [first,second]){
     const r=rows[i],[s,h]=index.drafts[i];
     if(!accepts(r,s,h))continue;
     eligible=true;
     if(has(s,selectedS)&&has(h,selectedH))ids.add(r[2]);
    }
   }
   if(eligible)base++;
   count(g,ids);
  }
 }
 const groups=[...counts].map(([id,count])=>({id,count,share:count/hits.length}))
  .sort((a,b)=>b.count-a.count||a.id.localeCompare(b.id));
 return {base,matched:hits.length,groups,hits};
}
