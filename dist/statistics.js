import {createSeriesView} from './tournament-series.js?v=b73ad7881bcc';
export {createRankedLoader} from './ranked-data.js?v=38c9bb459b0d';
import {SERVER_LABELS,TIER_LABELS,METRIC_LABELS,selectRanked,sortStatistics,rankedCharacter,cohortLabel,snapshotLabel,resultPercentages} from './statistics-model.js?v=2f38f3c74053';

export function createStatisticsUI({characters,esc,num,portrait,icon,commonFilters}){
 const byId=Object.fromEntries(characters.map(c=>[c.id,c]));
 const series=createSeriesView({characters,esc,num});
 const percent=n=>Number.isFinite(n)?`${n.toFixed(1)}%`:'—';
 const select=(key,label,choices,value)=>`<label class="filter-label${key==='snapshot'?' statistics-snapshot-filter':''}">${label}<select class="filter-select" data-stat-filter="${key}">${choices.map(([v,t])=>`<option value="${esc(v)}" ${v===value?'selected':''}>${esc(t)}</option>`).join('')}</select></label>`;
 function snapshotChoice(d){
  // The season has its own filter; retain the complete period without internal source IDs.
  const kind={daily:'일별',weekly:'주별','season-cumulative':'시즌 누적','published-period':'공개 기간'}[d.periodKind];
  const start=d.periodStart,end=d.periodEnd||d.asOf;
  if(!kind||!end)return d.timeLabel||snapshotLabel(d);
  const date=value=>value.replaceAll('-','.');
  const period=start&&start!==end?date(start)+'–'+date(start.slice(0,4)===end.slice(0,4)?end.slice(5):end):date(end);
  return `${d.alsoPublishedAs?.includes('weekly')?(d.periodKind==='season-cumulative'?'시즌 누적·주간 동일 자료':'일별·주별 동일 자료'):kind} · ${period}`;
 }
 const noData=(message='선택한 조건의 공개 통계가 없습니다.')=>`<div class="statistics-empty">${icon('chart')}<p>${esc(message)}</p></div>`;
 function scopeSwitch(scope){return `<div class="statistics-switch segmented" role="group" aria-label="통계 종류">${[['all','전체'],['tournament','대회'],['ranked','랭킹전']].map(([v,t])=>`<button type="button" data-action="statistics-scope" data-value="${v}" class="${scope===v?'active':''}" aria-pressed="${scope===v}">${t}</button>`).join('')}</div>`;}
 function rankFilters(data,filters){
  const s=selectRanked(data,filters);Object.assign(filters,s.filters);
  if(!s.dataset)return '';
  return `<div class="statistics-filters">${select('server','서버',s.servers.map(v=>[v,SERVER_LABELS[v]]),s.filters.server)}${select('season','시즌',s.seasons.map(v=>[v,v]),s.filters.season)}${select('tier','랭크',s.tiers.map(v=>[v,TIER_LABELS[v]]),s.filters.tier)}${s.snapshots.length>1?select('snapshot','자료 시점',s.snapshots.map(d=>[d.id,snapshotChoice(d)]),s.filters.snapshot):`<span class="date-pill">${icon('clock')}${esc(snapshotLabel(s.dataset))}</span>`}</div>`;
 }
 function resultBar(row){
  const rates=resultPercentages(row);if(!rates)return '';
  return `<div class="stack-bar statistics-result" role="img" aria-label="승 ${percent(rates[0])}, 무승부 ${percent(rates[1])}, 패 ${percent(rates[2])}">${rates.map((n,i)=>`<span class="stack-${['win','draw','loss'][i]}" style="width:${n}%"></span>`).join('')}</div><div class="bar-legend"><span><i class="stack-win"></i>승 ${percent(rates[0])}</span><span><i class="stack-draw"></i>무 ${percent(rates[1])}</span><span><i class="stack-loss"></i>패 ${percent(rates[2])}</span></div>`;
 }
 function metricCards(row,compact=false){return `<div class="statistics-metrics ${compact?'compact':''}">${['pick','win','draw','ban'].map(k=>`<div><span>${METRIC_LABELS[k]}</span><strong>${percent(row?.[k])}</strong></div>`).join('')}</div>`;}
 function cohortNote(d){
  if(!d)return '';
  const basis=[d.pickBasis==='selection-share'?'픽률 = 같은 진영의 전체 선택 중 해당 캐릭터의 비중. 생존자·감시자 각각 합계 약 100%.':'픽률 = 원문의 출현율. 분모가 다른 자료와 직접 합산하지 않습니다.',d.banBasis==='ban-selection-share'?'밴율 = 전체 밴 선택 중 해당 캐릭터의 비중. 밴된 경기의 비율과 다릅니다.':'밴율은 원문 값을 보존했습니다.'];
  return `${d.status==='needs-review'?'<div class="note warm">정정 확인이 필요한 과거 통계입니다. 정확성이 확인될 때까지 참고용으로만 살펴보세요.</div>':''}<div class="statistics-source"><span>${esc(cohortLabel(d))} · ${esc(d.timeLabel||snapshotLabel(d))}</span></div><p class="statistics-caption">${esc(basis.join(' '))} 수록 진영: ${esc((d.availableSides||[]).join(' · '))}.${d.missingSourceCharacters?.length?` 원문 미수록: ${esc(d.missingSourceCharacters.map(c=>c.name).join(' · '))}.`:""}</p>`;
 }
 function table(rows,kind,settings){
  const filtered=sortStatistics(rows,settings);
  if(!filtered.length)return noData();
  const keys=['pick','win','draw','loss','ban',...(kind==='tournament'?['appearances']:[])];
  return `<div class="statistics-table-wrap" tabindex="0" role="region" aria-label="${kind==='ranked'?'랭킹전':'대회'} 캐릭터 통계 표 · 가로로 스크롤"><table class="statistics-table"><thead><tr><th scope="col">캐릭터</th>${keys.map(k=>`<th scope="col" aria-sort="${settings.sort===k?(settings.direction==='asc'?'ascending':'descending'):'none'}"><button type="button" data-action="statistics-sort" data-value="${k}">${METRIC_LABELS[k]}${settings.sort===k?(settings.direction==='asc'?' ↑':' ↓'):''}</button></th>`).join('')}</tr></thead><tbody>${filtered.map(r=>{const c=byId[r.id];return `<tr><th scope="row">${c?`<button class="statistics-character" data-action="character" data-id="${c.id}">${portrait(c)}<span>${esc(c.name)}${r.results!==undefined?`<small>결과 ${num(r.results)}건${r.results<50?' · 적은 표본':''}</small>`:''}</span></button>`:`<span class="statistics-character">${esc(r.name)}</span>`}</th>${keys.map(k=>`<td${settings.sort===k?' class="statistics-sorted"':''}>${k==='appearances'?num(r.appearances):percent(r[k])}${kind==='tournament'&&['pick','ban'].includes(k)&&r[k]!==null?`<small>${num(k==='pick'?r.appearances:r.banCount)} / ${num(k==='pick'?r.pickBase:r.banBase)}</small>`:''}</td>`).join('')}</tr>`;}).join('')}</tbody></table></div><p class="statistics-caption">${filtered.length}명의 캐릭터${kind==='tournament'?' · 비율 아래는 횟수 / 표본 수입니다.':''} · —는 미공개·결과 없음·해당 없음이며, 0%와 다릅니다.</p>`;
 }
 function sharedFilters(settings){return `<div class="toolbar statistics-toolbar"><div class="segmented" role="group" aria-label="통계 진영">${['생존자','감시자'].map(v=>`<button data-action="statistics-side" data-value="${v}" class="${settings.side===v?'active':''}" aria-pressed="${settings.side===v}">${v}</button>`).join('')}</div><label class="search-box">${icon('search')}<input id="statistics-search" value="${esc(settings.search||'')}" placeholder="캐릭터 검색" aria-label="통계에서 캐릭터 검색" autocomplete="off"></label>${select('sort','정렬',['pick','win','draw','ban','name'].map(v=>[v,METRIC_LABELS[v]]),settings.sort)}</div>`;}

 function page({data,bundle,settings,tournamentFilters,summary={},errors={}}){
  const ranked=selectRanked(data,settings),d=ranked.dataset;
  const tour=bundle?series.compute(bundle,tournamentFilters,settings.unit):null;
  const totals=bundle?.index.counts;
  const overview=totals?`<span>전체 매치</span><strong>${num(totals.matches)}</strong><small>${num(totals.sets)}세트 · 전·후반 ${num(totals.halves)}건</small>`:`<span>대회 전·후반 기록</span><strong>${num(summary.matches??0)}</strong><small>매치와 세트는 대회에서 확인</small>`;
  const count=data?.datasets.reduce((n,d)=>n+(d.rowCount??d.rows?.length??0),0)||0;
  const showRank=settings.scope!=='tournament',showTour=settings.scope!=='ranked';
  return `<div class="page-title"><div class="eyebrow">THE NUMBERS OF THE MANOR</div><h1>대회·랭킹전 통계</h1><p>대회·랭킹전의 픽률·승률·밴율을 확인하세요.</p></div>${scopeSwitch(settings.scope)}<div class="statistics-overview"><div>${overview}</div><div><span>랭킹전 공개 통계</span><strong>${num(count)}</strong><small>캐릭터·랭크·시점별 항목</small></div><div><span>최근 대회 경기</span><strong class="statistics-date">${esc(summary.recordLatest||(bundle?.rows||[]).reduce((latest,r)=>r[0]>latest?r[0]:latest,'')||'—')}</strong><small>랭킹전 수집 ${esc(data?.meta.collectedAt||'—')}</small></div></div>${sharedFilters(settings)}${settings.scope==='all'?'<p class="statistics-caption">대회와 랭킹전은 집계 기준이 달라 따로 표시합니다.</p>':''}
  ${showRank?`<section class="statistics-section" aria-labelledby="ranked-title"><div class="heading-inline"><h2 id="ranked-title">${icon('chart')}랭킹전</h2><span>공개 집계 자료</span></div>${errors.ranked?noData(errors.ranked):`${rankFilters(data,settings)}${cohortNote(d)}${d?table(d.rows||[],'ranked',settings):noData()}<p class="statistics-caption">픽률·밴율은 원문 기준이며 경기 수는 미공개입니다. 전체 승률로 특정 상성을 판단하지 않습니다.</p>`}</section>`:''}
  ${showTour?`<section class="statistics-section" aria-labelledby="tournament-title"><div class="heading-inline"><h2 id="tournament-title">${icon('swords')}대회</h2>${tour?.records.length&&tour.unit!=='half'?'<button type="button" class="btn small" data-action="see-series">경기별 밴픽 보기</button>':''}</div>
   ${series.controls(settings.unit)}${commonFilters('statistics')}${errors.tournament?noData(errors.tournament):`${series.heading(tour,tournamentFilters)}${tour.games?table(tour.rows,'tournament',settings):noData('조건에 맞는 기록이 없습니다. 기간·맵·대회를 넓혀 보세요.')}${series.method(tour)}
   ${tour.unit!=='half'?series.directory(bundle,tour.records,tour.unit,settings.seriesPage):''}`}</section>`:''}${errors.ranked||errors.tournament?'<button class="btn" data-action="retry">자료 다시 불러오기</button>':''}`;
 }
 function character(c,{data,settings,tournamentHTML,rankError}){
  const filters=settings.scope==='tournament'?'':rankFilters(data,settings),d=selectRanked(data,settings).dataset,r=rankedCharacter(d,c.id);
  return `${scopeSwitch(settings.scope)}${settings.scope!=='ranked'?`<section class="statistics-section"><div class="heading-inline"><h2>대회</h2><span>팀별 기록</span></div>${tournamentHTML}</section>`:''}${settings.scope!=='tournament'?`<section class="statistics-section"><div class="heading-inline"><h2>랭킹전</h2><span>공개 집계 기준</span></div>${filters}${rankError?noData(rankError):`${cohortNote(d)}${r?`<div class="panel">${metricCards(r)}${resultBar(r)}<p class="statistics-caption">픽률·밴율은 원문 기준 · 실제 경기 수 미공개</p></div>`:noData(`${c.name}의 통계가 이 자료에 없습니다. 다른 시즌·서버·랭크를 선택해 보세요.`)}`}</section>`:''}`;
 }
 function compareCharacter(c,{data,settings,tournament}){
  const d=selectRanked(data,settings).dataset,r=rankedCharacter(d,c.id),s=tournament;
  return `${settings.scope!=='ranked'?`<div class="panel"><h2 class="panel-title">${icon('swords')}대회</h2><p class="large-value">${s.winRate===null?'결과 없음':percent(s.winRate*100)}</p><p class="muted small">출전 ${num(s.appearances)} · 결과 확인 ${num(s.results)}${s.results>0&&s.results<50?' · 적은 표본':''}</p>${series.card(s)}${s.results>0?resultBar({win:s.win/s.results*100,draw:s.draw/s.results*100,loss:s.loss/s.results*100}):''}</div>`:''}${settings.scope!=='tournament'?`<div class="panel"><h2 class="panel-title">${icon('chart')}랭킹전</h2>${r?`${metricCards(r,true)}${resultBar(r)}`:noData('이 조건의 통계가 없습니다.')}<p class="statistics-caption">${esc(cohortLabel(d))} · 경기 수 미공개</p></div>`:''}`;
 }
 return {scopeSwitch,rankFilters,page,character,compareCharacter,series};
}
