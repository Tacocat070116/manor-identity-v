import {comparisonWindows,rankedChanges,rankedCharacter,difference,TIER_LABELS,METRIC_LABELS,PERIODS} from './statistics-model.js?v=30a995a2e126';
import {matchesCharacter} from './model.js?v=cac3a02b78cb';

const metrics=['win','pick','ban','draw','loss'];
const pct=v=>Number.isFinite(v)?v.toFixed(2)+'%':'—';
const delta=(v,unit='%p')=>Number.isFinite(v)?`<span class="number-delta" data-sign="${Math.sign(v)}">${v>0?'+':''}${v.toFixed(!unit?0:v!==0&&Math.abs(v)<.005?4:2)}${unit}</span>`:'—';
const day=d=>d.periodEnd||d.asOf||d.season;
const title=d=>d.timeLabel||[d.season,day(d)].join(' · ');

function historyPlot(points,metric,esc){
 const present=points.filter(p=>Number.isFinite(p.value));
 if(present.length<2)return '<p class="statistics-caption">이 구간에 확인된 값이 두 개 미만이라 그래프를 생략합니다.</p>';
 const values=present.map(p=>p.value),low=Math.min(...values),high=Math.max(...values);
 const pad=Math.max(.1,(high-low)*.15),lo=Math.max(0,low-pad),hi=Math.min(100,high+pad);
 // Evenly spaced published snapshots, with gaps for explicitly missing rows.
 const x=i=>10+580*i/Math.max(1,points.length-1),y=v=>13+134*(hi-v)/(hi-lo||1);
 const dots=points.map((p,i)=>Number.isFinite(p.value)?`<path class="plot-dot" stroke-width="${points.length>35?5:8}" d="M${x(i)} ${y(p.value)}h0.01"><title>${esc(p.label)} · ${pct(p.value)}</title></path>`:'').join('');
 const path=points.map((p,i)=>Number.isFinite(p.value)?(Number.isFinite(points[i-1]?.value)?'L':'M')+x(i)+' '+y(p.value):'').join(' ');
 const extremes=[hi,(hi+lo)/2,lo].map(value=>`<span>${pct(value)}</span>`).join('');
 return `<div class="stat-plot"><div class="plot-y">${extremes}</div><svg viewBox="0 0 600 160" preserveAspectRatio="none" role="img" aria-label="${METRIC_LABELS[metric]} 추이. 최저 ${pct(low)}, 최고 ${pct(high)}. 아래 표에서 전체 수치를 확인할 수 있습니다.">
 <path class="plot-grid" d="M0 13H600 M0 80H600 M0 147H600"/><path class="plot-line" d="${path}"/>${dots}</svg>
 <div class="plot-x"><span>${esc(points[0].short)}</span><span>${esc(points[Math.floor(points.length/2)].short!==points.at(-1).short?points[Math.floor(points.length/2)].short:'')}</span><span>${esc(points.at(-1).short)}</span></div></div>`;
}

export function rankedReport({data,settings,characters,esc,portrait,select,snapshotChoice,noData}){
 const w=comparisonWindows(data,settings);
 const {focus,choices,baseline,tiers,span,kind}=w;
 if(!focus)return noData();
 const metric=metrics.includes(settings.metric)?settings.metric:'win';
 const metricSelect=select('metric','분석 지표',metrics.map(k=>[k,METRIC_LABELS[k]]),metric);
 const group=characters.filter(c=>c.side===settings.side);
 const byId=new Map(group.map(c=>[c.id,c]));
 const values=rows=>`<div tabindex="0" role="region" aria-label="분석 결과" class="statistics-table-wrap"><table class="statistics-table stats-analysis">${rows}</table></div>`;
 const head=cols=>`<thead><tr>${cols.map(text=>`<th scope="col">${text}</th>`).join('')}</tr></thead>`;
 const retry=data.compareError?'<div class="note warm">일부 비교 자료를 불러오지 못했습니다. <button class="btn small" data-action="retry">다시 시도</button></div>':'';
 if(settings.rankMode==='change'){
  if(!baseline)return noData('같은 서버·랭크·집계 방식으로 비교할 이전 자료가 없습니다. 다른 시즌이나 자료 시점을 선택하세요.');
  const base=select('baseSnap','비교 기준',choices.map(d=>[d.id,d.season+' · '+snapshotChoice(d)]),baseline.id);
  const seq=settings.changeSort==='down'?'down':'up';
  const tools=`<div class="statistics-filters report-filters">${metricSelect}${base}${select('changeSort','변동 순서',[['up','상승순'],['down','하락순']],seq)}</div>`;
  if(!baseline.rows)return tools+retry;
  const rows=rankedChanges(focus,baseline,settings.side,metric)
   .filter(r=>matchesCharacter(r.row,settings.search||''))
   .sort((a,b)=>a.delta===null&&b.delta!==null?1:b.delta===null&&a.delta!==null?-1:(seq==='down'?1:-1)*(a.delta-b.delta)||a.row.name.localeCompare(b.row.name,'ko'));
  const tr=rows.map(({row,rank,previous,delta:change,movement})=>`<tr><th scope="row"><button class="statistics-character" data-action="rank-track" data-id="${row.id}">${portrait(byId.get(row.id))}<span>${esc(row.name)}<small>추이 보기</small></span></button></th><td>${pct(previous)}</td><td>${pct(row[metric])}</td><td>${delta(change)}</td><td>${rank?rank+'위':'—'}</td><td>${delta(movement,'')}</td></tr>`).join('');
  return tools+`<p class="statistics-caption">${esc(title(baseline))} → ${esc(title(focus))} · ${METRIC_LABELS[metric]} 차이는 %p로 표시합니다. 순위는 진영 전체에서 높은 수치 순으로 매기며 동률은 같은 순위입니다. 미기재 값은 비교에서 제외합니다.</p>`+
   (rows.length?values(head(['캐릭터','기준','선택 시점','변화','순위','순위 변화'])+'<tbody>'+tr+'</tbody>'):noData());
 }
 const tierMode=settings.rankMode==='tier';
 const spanSelect=!tierMode&&w.seasons?select('rankSpan','추이 범위',[['periods','시즌 내 시점별'],['seasons','최근 최대 5시즌']],span):'';
 const character=byId.get(settings.tracked)||byId.get(focus.rows.filter(r=>r.side===settings.side).sort((a,b)=>b.pick-a.pick)[0]?.id)||group[0];
 if(!character)return noData();
 const controls=`<div class="statistics-filters report-filters">${select('tracked','캐릭터',group.map(c=>[c.id,c.name]),character.id)}${metricSelect}${spanSelect}</div>`;
 const multi=!tierMode&&span==='seasons';
 const points=(tierMode?tiers:w.timeline).map(d=>{
  const row=rankedCharacter(d,character.id);
  return {label:tierMode?TIER_LABELS[d.tier]:title(d),short:multi?d.season:day(d),value:row?.[metric],row,id:d.id,missing:!d.rows};
 });
 const present=points.filter(p=>Number.isFinite(p.value));
 const first=present[0],best=present.reduce((a,p)=>!a||p.value>a.value?p:a,null);
 const current=rankedCharacter(focus,character.id)?.[metric];
 const summary=tierMode?['선택 랭크',pct(current),'최고 수치',best?esc(best.label)+' · '+pct(best.value):'—']:
  ['선택 시점',pct(current),'처음 대비',present.length>=2?delta(difference(current,first.value)):'—'];
 const note=tierMode?'같은 시점에 공개된 랭크를 비교합니다. 전체 랭크와 최고 7티어는 다른 랭크와 표본이 겹칠 수 있습니다.':
  (multi?'선택 시점까지 각 시즌에서 확인된 마지막 누적값입니다. 진행 중인 시즌과 종료 시즌의 집계 기간은 다를 수 있습니다.':
  `${PERIODS[kind]||'공개'} 자료를 발표 순서대로 표시합니다. 시점 사이 간격은 실제 경과 일수와 다를 수 있습니다.`)+
  (present.length>1?' 처음 대비는 '+esc(first.label)+' 기준입니다.':'');
 const body=points.map((p,i)=>{
  const diff=tierMode?difference(p.value,current):difference(p.value,points[i-1]?.value);
  return `<tr class="${p.id===focus.id?'analysis-selected':''}"><th scope="row">${esc(p.label)}${p.missing?' · 조회 실패':''}</th><td>${delta(diff)}</td>${metrics.map(k=>`<td class="${metric===k?'statistics-sorted':''}">${pct(p.row?.[k])}${tierMode&&k===metric&&Number.isFinite(p.value)?`<span class="stat-mini-bar"><i style="width:${100*p.value/(best.value||1)}%"></i></span>`:''}</td>`).join('')}</tr>`;
 });
 if(!tierMode)body.reverse();
 return controls+retry+`<section class="stat-figure"><div class="stat-figure-top"><div class="statistics-character">${portrait(character)}<span>${esc(character.name)}<small>${METRIC_LABELS[metric]} · 자료 ${present.length}건</small></span></div>
 ${[0,2].map(i=>`<div><small>${summary[i]}</small><strong>${summary[i+1]}</strong></div>`).join('')}</div>
 ${tierMode?'':historyPlot(points,metric,esc)}<p class="statistics-caption">${note} 기록이 없으면 ‘—’로 표시합니다.</p></section>`+
  values(head([tierMode?'랭크':'시즌 · 자료 시점',tierMode?'선택 랭크 대비':'직전 대비',...metrics.map(k=>METRIC_LABELS[k])])+'<tbody>'+body.join('')+'</tbody>');
}
