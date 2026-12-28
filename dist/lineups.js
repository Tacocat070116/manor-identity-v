import {filterRows} from './model.js?v=cac3a02b78cb';

const sizes=[['4','생존자 4인'],['2','생존자 2인']];
const minimums=[1,3,5,10,20,50];
const sorts=[['count','출전 수'],['win','승률'],['wins','승리 수'],['draw','무승부 수'],['loss','패배 수']];
const unitName={match:'매치',set:'세트',half:'전·후반'};
const pageSize=12;

// Build combinations inside each draft. Merging picks across sets would invent
// lineups. The team-local Set only deduplicates keys that really occurred.
export function lineupStatistics({bundle,stats,filters={},settings={}}){
 const {rows}=bundle;
 const pairs=String(settings.comboSize)==='2';
 const survivor=settings.comboSurvivor,hunter=settings.comboHunter;
 const counts=new Map();
 let base=0;
 function collect(keys,row){
  const picks=row[3];
  if(filters.map&&row[1]!==filters.map||hunter&&row[2]!==hunter||survivor&&!picks.includes(survivor))return;
  const ids=[...picks].sort();
  if(!pairs){keys.add(ids.join(','));return;}
  for(let i=0;i<ids.length;i++)for(let j=i+1;j<ids.length;j++){
   if(!survivor||ids[i]===survivor||ids[j]===survivor)keys.add(ids[i]+','+ids[j]);
  }
 }
 function add(keys,outcome){
  if(!keys.size)return;
  base++;
  for(const key of keys){
   let r=counts.get(key);
   if(!r){
    r={key,ids:key.split(','),count:0,wins:0,draw:0,loss:0,unknown:0};
    counts.set(key,r);
   }
   r.count++;
   r[outcome]++;
  }
 }
 if(stats.unit==='half'){
  for(const row of filterRows(rows,filters)){
   const keys=new Set();
   collect(keys,row);
   // Individual outcomes in matches.json are recorded for the hunter.
   add(keys,row[5]==='승'?'loss':row[5]==='패'?'wins':row[5]==='무'?'draw':'unknown');
  }
 }else{
  for(const [,,winner,sets] of stats.records){
   if(winner===null)continue;
   const teams=[new Set(),new Set()];
   for(const [,first,second,firstHunter] of sets){
    collect(teams[1-firstHunter],rows[first]);
    collect(teams[firstHunter],rows[second]);
   }
   for(const team of [0,1])add(teams[team],winner===2?'draw':winner===team?'wins':'loss');
  }
 }
 const min=minimums.includes(Number(settings.comboMin))?Number(settings.comboMin):1;
 const sort=sorts.find(([key])=>key===settings.comboSort)?.[0]||'count';
 const groups=[];
 for(const r of counts.values()){
  if(r.count<min)continue;
  r.results=r.count-r.unknown;
  r.win=r.results?r.wins/r.results:null;
  r.frequency=r.count/base;
  groups.push(r);
 }
 // Unknown results sort after measured zeroes. Break equal rates by sample
 // size and finally by a canonical ID string so paging is deterministic.
 groups.sort((a,b)=>(b[sort]??-1)-(a[sort]??-1)||b.count-a.count||b.results-a.results||(a.key<b.key?-1:a.key>b.key?1:0));
 return {groups,base,min,sort,size:pairs?2:4};
}

const cached=new WeakMap();
function resultsFor(input){
 const {bundle,stats,filters,settings}=input;
 const key=JSON.stringify([stats.unit,filters.days,filters.reference,filters.tournament,filters.map,
  settings.comboSize,settings.comboSurvivor,settings.comboHunter,settings.comboMin,settings.comboSort]);
 const previous=cached.get(stats);
 if(previous?.key===key&&previous.rows===bundle.rows)return previous.value;
 const value=lineupStatistics(input);
 cached.set(stats,{key,rows:bundle.rows,value});
 return value;
}
const rate=n=>n===null?'—':n>0&&n<.0001?'&lt;0.01%':(100*n).toFixed(n>0&&n<.01?2:1)+'%';

export function lineupHTML({bundle,stats,filters={},settings={},characters,num,esc,portrait}){
 const byId=new Map(characters.map(c=>[c.id,c]));
 const valid=(id,side)=>byId.get(id)?.side===side?id:'';
 const options={...settings,comboSurvivor:valid(settings.comboSurvivor,'생존자'),comboHunter:valid(settings.comboHunter,'감시자')};
 const {groups,base,min,sort,size}=resultsFor({bundle,stats,filters,settings:options});
 const pages=Math.max(1,Math.ceil(groups.length/pageSize));
 const page=Math.min(pages,Math.max(1,Math.trunc(Number(settings.comboPage))||1));
 const roster=side=>[['','전체'],...characters.filter(c=>c.side===side).sort((a,b)=>a.name.localeCompare(b.name,'ko')).map(c=>[c.id,c.name])];
 const select=(key,label,choices,value)=>`<label class="filter-label">${label}<select class="filter-select" data-stat-filter="${key}">${choices.map(([v,t])=>`<option value="${esc(String(v))}" ${String(v)===String(value)?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 const controls=`<div class="statistics-filters lineup-filters">
  ${select('comboSize','조합 인원',sizes,size)}
  ${select('comboSurvivor','포함할 생존자',roster('생존자'),options.comboSurvivor)}
  ${select('comboHunter','상대 감시자',roster('감시자'),options.comboHunter)}
  ${select('comboMin','최소 출전',minimums.map(n=>[n,n+'회 이상']),min)}
  ${select('comboSort','정렬',sorts,sort)}
 </div>`;
 const half=stats.unit==='half';
 const summary=`<div class="statistics-source" role="status"><span>${esc(stats.first||'—')} ~ ${esc(stats.last||'—')}</span><span>${unitName[stats.unit]} 기준 · 팀 출전 ${num(base)}회 · ${size}인 조합 <strong>${num(groups.length)}</strong>개</span></div>`;
 const notes=`<p class="statistics-caption">같은 전·후반에 함께 출전한 생존자${size===2?' 두 명씩을':' 네 명을'} 한 조합으로 셉니다.${filters.map?' 선택한 맵에서 실제로 출전한 조합만 반영합니다.':''} ${half?'승패는 각 전·후반의 생존자 팀 결과입니다.':'같은 팀의 같은 조합은 '+unitName[stats.unit]+'당 한 번만 세고, '+unitName[stats.unit]+' 최종 결과로 승패를 계산합니다.'}</p>`;
 if(!groups.length)return controls+summary+'<div id="lineup-results" class="statistics-empty">조건에 맞는 조합이 없습니다. 최소 출전 수를 낮추거나 기간·맵·대회와 캐릭터 조건을 넓혀 보세요.</div>';
 function member(id){
  const c=byId.get(id);
  return `<button type="button" data-action="character" data-id="${esc(id)}" aria-label="${esc(c.name)} 공략 보기">${portrait(c)}<span>${esc(c.name)}</span></button>`;
 }
 const shown=groups.slice((page-1)*pageSize,page*pageSize);
 const body=shown.map(row=>`<tr>
  <th scope="row"><div class="lineup-members">${row.ids.map(member).join('')}</div></th>
  <td${sort==='count'?' class="statistics-sorted"':''}>${num(row.count)}회<small>${rate(row.frequency)}</small></td>
  <td${sort==='win'?' class="statistics-sorted"':''}>${rate(row.win)}<small class="lineup-outcomes">${num(row.wins)}승 ${num(row.draw)}무 ${num(row.loss)}패</small>${row.unknown?`<small>미확인 ${num(row.unknown)}회</small>`:''}</td>
  <td${['wins','draw','loss'].includes(sort)?' class="statistics-sorted"':''}>${num(row.wins)} · ${num(row.draw)} · ${num(row.loss)}</td>
 </tr>`).join('');
 const pager=pages<=1?'':`<div class="series-pager lineup-pager">
  <button type="button" class="btn small" data-action="combo-page" data-page="${page-1}" ${page===1?'disabled':''}>이전</button>
  <label><input type="number" inputmode="numeric" min="1" max="${pages}" value="${page}" data-stat-filter="comboPage" aria-label="이동할 페이지"> / ${num(pages)}</label>
  <button type="button" class="btn small" data-action="combo-page" data-page="${page+1}" ${page===pages?'disabled':''}>다음</button>
 </div>`;
 return controls+summary+notes+`<div id="lineup-results" class="statistics-table-wrap" tabindex="0" role="region" aria-label="생존자 ${size}인 조합별 출전과 결과">
  <table class="statistics-table lineup-table"><thead><tr><th scope="col">생존자 ${size}인 조합</th><th scope="col">출전 · 비율</th><th scope="col">승률</th><th scope="col">승 · 무 · 패</th></tr></thead><tbody>${body}</tbody></table>
 </div>${pager}
 <details class="statistics-coverage"><summary>조합 통계 집계 기준</summary>
  <p class="statistics-caption">출전 비율은 조건에 맞는 팀 출전 ${num(base)}회 중 해당 조합을 사용한 비율입니다. 최소 출전 수는 표시할 조합만 제한합니다.${size===2?' 생존자 네 명이 함께 출전하면 2인 조합은 여섯 개입니다. 특정 생존자를 고르면 그 생존자가 포함된 조합만 표시합니다.':''}${size===2||stats.unit==='match'?' 한 팀이 여러 조합에 포함될 수 있어 비율의 합은 100%를 넘을 수 있습니다.':''}</p>
  <p class="statistics-caption">승률은 무승부를 포함한 결과 확인 건수 중 승리한 비율입니다.${half?' 미확인 결과는 승률에서 제외하고 결과가 모두 미확인이면 —로 표시합니다.':''} 출전 수가 적으면 한 경기로도 승률이 크게 달라질 수 있습니다.</p></details>`;
}
