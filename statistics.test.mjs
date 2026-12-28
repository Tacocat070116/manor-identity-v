import * as synergyModel from './dist/synergy-model.js';
import * as compendium from './dist/compendium-model.js';
import * as themeUI from './dist/themes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {gunzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
import {createStatisticsUI,createRankedLoader} from './dist/statistics.js';
import {selectRanked,tournamentStatistics,createTournamentStatistics,sortStatistics,rankedCharacter} from './dist/statistics-model.js';
import * as model from './dist/model.js';
import * as releaseUI from './dist/releases.js';

const read=p=>JSON.parse(fs.readFileSync('dist/'+p,'utf8'));
const catalog=read('ranked/index.json'),db=read('data.json');
const byId=Object.fromEntries(db.characters.map(c=>[c.id,c]));
const parts=new Map();
for(const d of catalog.datasets){
 if(!parts.has(d.path))parts.set(d.path,read(d.path));
 d.rows=parts.get(d.path).datasets.find(x=>x.id===d.id).rows.map(([id,pick,win,draw,loss,ban])=>({id,name:byId[id].name,side:byId[id].side,pick,win,draw,loss,ban}));
}
const refresh=JSON.parse(fs.readFileSync('research/ranked/refreshes.json','utf8'));
const input=p=>JSON.parse(p.endsWith('.gz')?gunzipSync(fs.readFileSync(p)):fs.readFileSync(p,'utf8'));

test('all imported rows retain their source rates, characters and distinct cohorts',()=>{
 const inputs=JSON.parse(gunzipSync(fs.readFileSync('research/ranked/normalized-inputs.json.gz')));
 const original=new Map([...inputs.cn.datasets,...inputs.global.datasets].map(d=>[d.id,d]));
 for(const spec of refresh.ranked)for(const d of input(spec.path).datasets)original.set(d.id,d);
 assert.equal(catalog.datasets.length,4033);
 assert.equal(catalog.datasets.reduce((n,d)=>n+d.rows.length,0),340112);
 assert.ok(catalog.datasets.every(d=>['asia','cn','naeu'].includes(d.server)));
 assert.equal(new Set(catalog.datasets.map(d=>d.id)).size,catalog.datasets.length);
 for(const d of catalog.datasets){
  const source=original.get(d.id);
  assert.ok(source,d.id);assert.equal(d.rows.length,source.rows.length);
  assert.equal(d.rowCount,d.rows.length);
  assert.deepEqual(d.availableSides,[...new Set(d.rows.map(r=>r.side))].sort(),d.id);
  assert.equal(new Set(d.rows.map(r=>r.id)).size,d.rows.length);
  for(const r of d.rows){
   assert.ok(byId[r.id]);assert.equal(byId[r.id].side,r.side);
   let src=source.rows.find(x=>(x.characterId||x.id)===r.id||x.name===r.name);
   if(!src&&d.server==='asia')src=source.rows.find(x=>x.pick===r.pick&&x.win===r.win&&x.draw===r.draw&&x.ban===r.ban);
   assert.ok(src,`${d.id} ${r.name}`);
   for(const key of ['pick','win','draw','loss','ban']){assert.equal(r[key],src[key]);assert.ok(r[key]===null||Number.isFinite(r[key])&&r[key]>=0&&r[key]<=100);}
   if(r.loss!==null)assert.ok(Math.abs(r.win+r.draw+r.loss-100)<.21);
  }
 }
});

test('rank selection keeps sources distinct and old excluded snapshot links fall back safely',()=>{
 const asia=selectRanked(catalog,{server:'asia',tier:'all'});
 assert.equal(asia.dataset.season,'S44');assert.equal(asia.dataset.rows.length,88);
 assert.equal(asia.dataset.rows.filter(r=>r.side==='생존자').length,52);
 const cn=selectRanked(catalog,{server:'cn',tier:'all'});
 assert.equal(cn.dataset.season,'S46');assert.equal(cn.dataset.excludeFromDefault,false);
 const reviewId='cn-s44-20260702-20260804-all';
 const review=selectRanked(catalog,{server:'cn',season:'S44',tier:'all',snapshot:reviewId});
 assert.notEqual(review.dataset.id,reviewId);assert.notEqual(review.dataset.status,'needs-review');assert.equal(review.dataset.excludeFromDefault,false);
 const period=selectRanked(catalog,{server:'cn',season:'S40',tier:'all'});
 assert.ok(period.snapshots.length>1);
 const chosen=selectRanked(catalog,{...period.filters,snapshot:period.snapshots.at(-1).id});
 assert.equal(chosen.dataset.id,period.snapshots.at(-1).id);
 assert.ok(cn.dataset.rows.some(r=>r.id==='c60'));assert.ok(rankedCharacter(cn.dataset,'c60'));assert.equal(rankedCharacter(asia.dataset,'c60'),null);
 const unsupported={id:'retired-global',server:'global-unknown',season:'S42',tier:'peak7',rows:[]};
 const stale={...catalog,datasets:[...catalog.datasets,unsupported]};
 for(const server of ['global-unknown','unrecognized']){
  const selected=selectRanked(stale,{server,season:'S42',tier:'peak7',snapshot:unsupported.id});
  assert.deepEqual(selected.servers,['asia','cn','naeu']);assert.equal(selected.dataset.server,'asia');
 }
 assert.equal(selectRanked({datasets:[unsupported]}).dataset,null);
 const naeu=selectRanked(stale,{server:'naeu',tier:'peak7'});
 assert.equal(naeu.dataset.server,'naeu');assert.equal(naeu.dataset.season,'S38');
 assert.equal(naeu.dataset.tier,'peak7');assert.equal(naeu.dataset.periodEnd,'2025-09-17');
});

test('tournament pick rates, result perspective, sample gates and distinct ban denominator are correct',()=>{
 const characters=[{id:'h',name:'감시자',side:'감시자'},...['a','b','c','d'].map(id=>({id,name:id,side:'생존자'}))];
 const matches=Array.from({length:100},(_,i)=>['2026-10-01','맵','h',['a','b','c','d'],'IVL',i<40?'승':i<70?'무':'패',2]);
 const bans=Array.from({length:20},(_,i)=>['2026-10-01','맵','h',i<5?['a','b']:['b'],'IVL']);
 const s=tournamentStatistics(matches,bans,characters,{days:0});
 assert.equal(s.games,100);assert.equal(s.banGames,20);
 assert.equal(s.rows[0].win,40);assert.equal(s.rows[1].win,30);assert.equal(s.rows[1].draw,30);
 assert.equal(s.rows[1].ban,25);assert.equal(s.rows[0].ban,null);
 assert.equal(s.rows.filter(r=>r.side==='생존자').reduce((n,r)=>n+r.pick,0),400);
 const tiny=tournamentStatistics(matches.slice(0,49),[],characters,{days:0});
 assert.equal(tiny.rows[0].win,40/49*100);assert.equal(tiny.rows[0].pick,100);assert.equal(tiny.rows[1].ban,null);
 const empty=tournamentStatistics(matches,bans,characters,{map:'없는 맵'});assert.equal(empty.games,0);assert.equal(empty.rows[0].pick,null);
});

test('missing values sort last and zero remains a real zero',()=>{
 const rows=[{name:'A',side:'감시자',win:null},{name:'B',side:'감시자',win:0},{name:'C',side:'감시자',win:60}];
 assert.deepEqual(sortStatistics(rows,{side:'감시자',sort:'win'}).map(r=>r.name),['C','B','A']);
 assert.deepEqual(sortStatistics(rows,{side:'감시자',sort:'win',direction:'asc'}).map(r=>r.name),['B','C','A']);
});

function runtime(){
 const nodes=new Map(),handlers={},fetches=[],features=[];
 const node=()=>({innerHTML:'',textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){},focus(){},showModal(){},close(){}});
 const context={mountSeasonalEffects:()=>({refresh(){}}),createPreferenceSync:()=>({start(){},prepare(){},message:()=>'브라우저에 저장됩니다.'}),...compendium,...themeUI,...model,...releaseUI,createStatisticsUI,createRankedLoader,console,URL,URLSearchParams,Intl,Set,Map,Date,Math,Object,Number,String,JSON,Error,Array,Promise,setTimeout,clearTimeout,
 document:{documentElement:{dataset:{}},querySelector(s){if(!nodes.has(s))nodes.set(s,node());return nodes.get(s);},getElementById(id){return nodes.get('#'+id);},addEventListener(t,h){handlers[t]=h;}},
 window:{addEventListener(){},scrollTo(){},scrollY:0,history:{replaceState(_a,_b,url){context.location.hash=url;}}},
 location:{hash:'#v=statistics',origin:'https://example.test',pathname:'/'},localStorage:{getItem(){return null;},setItem(){}},matchMedia:()=>({matches:false}),
 mountNavigation:()=>({update(){}}),mountHeroCarousel:()=>()=>{},createCarouselSession:()=>({}),carouselItems:()=>[],
 fetch:async url=>{fetches.push(url);return {ok:true,json:async()=>read(url.split('?')[0])};}
 };
 const source=fs.readFileSync('dist/app.js','utf8').replace(/^import[^\n]*\n/gm,'').replace(/\nboot\(\);\s*$/,'');
 Object.assign(context,synergyModel,{mountResearchHighlights:()=>()=>{}});context.loadFeature=async name=>{features.push(name);return context;};vm.runInNewContext(source+'\nglobalThis.app={boot,render,readRoute,state,loadRanked,refreshStatistics,statisticsParams,syncStatisticsRoute};',context);
 return {context,nodes,handlers,fetches,features,app:context.app};
}

test('live app routes load only selected season files and render all three scopes, details and comparisons',async()=>{
 const {context,nodes,fetches,app}=runtime();await app.boot();
 let html=nodes.get('#page-body').innerHTML;
 assert.match(html,/id="ranked-title"/);assert.match(html,/id="tournament-title"/);
 assert.doesNotMatch(html,/href="https?:|출처 ↗|수집 범위|\bdownload(?:[ =>])|ranked\/statistics.zip/);
 assert.ok(fetches.some(x=>x.startsWith('ranked/asia-s44.json')));
 assert.ok(!fetches.some(x=>x.startsWith('ranked/cn-')));
 app.state.statistics.scope='ranked';await app.render();html=nodes.get('#page-body').innerHTML;
 assert.match(html,/id="ranked-title"/);assert.doesNotMatch(html,/id="tournament-title"/);
 app.state.statistics.scope='tournament';await app.render();html=nodes.get('#page-body').innerHTML;
 assert.doesNotMatch(html,/id="ranked-title"/);assert.match(html,/id="tournament-title"/);
 Object.assign(app.state.statistics,{server:'cn',season:'S44',tier:'all',snapshot:'cn-s44-20260702-20260804-all',scope:'ranked'});await app.render();html=nodes.get('#page-body').innerHTML;
 assert.doesNotMatch(html,/정정 확인이 필요한 과거 통계/);assert.doesNotMatch(html,/인지 점수/);assert.doesNotMatch(html,/href="https?:|인지 점수 원문|badges.csv|\bdownload(?:[ =>])/);
 app.state.statistics.search='거미';await app.render();assert.match(nodes.get('#page-body').innerHTML,/1명의 캐릭터/);
 app.syncStatisticsRoute();assert.match(context.location.hash,/season=S44/);
 app.readRoute();assert.equal(app.state.statistics.server,'cn');assert.equal(app.state.statistics.search,'거미');
 context.location.hash='#v=character&c=c01&tab=stats&scope=all&server=cn&season=S43&tier=all';app.readRoute();await app.render();
 html=nodes.get('#character-content').innerHTML;assert.doesNotMatch(html,/href="https?:|집계 범위·최근 원문|출처 ↗/);assert.match(html,/>대회</);assert.match(html,/>랭킹전</);assert.match(html,/거미|48\.3%/);
 context.location.hash='#v=compare&a=c01&b=c02&scope=ranked&server=cn&season=S43&tier=all';app.readRoute();await app.render();
 html=nodes.get('#page-body').innerHTML;assert.match(html,/랭킹전/);assert.doesNotMatch(html,/class="panel-title">[^<]*대회/);
 assert.doesNotMatch(html,/undefined|NaN/);
 for(const route of ['#v=statistics','#v=character&c=c01&tab=stats','#v=compare&a=c01&b=c02']){
  context.location.hash=route+'&scope=ranked&server=global-unknown&season=S42&tier=peak7&snap=retired-global';
  app.readRoute();await app.render();assert.equal(app.state.statistics.server,'asia');
  const output=nodes.get(route.includes('v=character')?'#character-content':'#page-body').innerHTML;
  assert.match(output,/<option value="asia"/);assert.match(output,/<option value="cn"/);assert.match(output,/<option value="naeu"/);
  assert.doesNotMatch(output,/global-unknown|글로벌/);
 }
 assert.ok(!fetches.some(url=>url.includes('global-unknown')));
});

test('ranked import survives partial network failure without hiding tournament results',async()=>{
 const {context,nodes,app}=runtime();const fetch=context.fetch;
 context.fetch=async url=>url.startsWith('ranked/')?{ok:false}:fetch(url);
 await app.boot();const html=nodes.get('#page-body').innerHTML;
 assert.match(html,/랭킹전 자료를 불러오지 못했습니다/);assert.match(html,/id="tournament-title"/);assert.match(html,/17,951/);
});

test('ranked cohorts deduplicate equivalent daily/weekly observations without pooling periods',()=>{
 const keys=catalog.datasets.map(d=>JSON.stringify([d.server,d.season,d.tier,d.periodStart,d.periodEnd,d.periodKind]));
 assert.equal(new Set(keys).size,keys.length);
 const equivalents=refresh.ranked.flatMap(spec=>input(spec.path).datasets).filter(d=>d.sameObservationAs);
 assert.equal(equivalents.length,16);assert.equal(catalog.meta.equivalentRowsRemoved,1273);
 for(const alias of equivalents){
  assert.ok(!catalog.datasets.some(d=>d.id===alias.id));
  const canonical=catalog.datasets.find(d=>d.id===alias.sameObservationAs);assert.ok(canonical);
  assert.ok(canonical.alsoPublishedAs.includes('weekly'));
  const sourceRows=new Map(alias.rows.map(r=>[r.characterId,['pick','win','draw','loss','ban'].map(k=>r[k])]));
  assert.equal(sourceRows.size,canonical.rows.length);
  for(const row of canonical.rows)assert.deepEqual(['pick','win','draw','loss','ban'].map(k=>row[k]),sourceRows.get(row.id));
 }
 const review=catalog.datasets.filter(d=>d.status==='needs-review');
 assert.equal(review.length,0);assert.equal(catalog.meta.excludedSourceErrorRows,1575);
 const excluded=input('research/ranked/build-manifest.json').excludedDatasets;assert.equal(excluded.length,18);assert.equal(excluded.reduce((n,d)=>n+d.rows,0),1575);
 for(const d of excluded)assert.ok(!catalog.datasets.some(c=>c.id===d.id));
 assert.notEqual(selectRanked(catalog,{server:'cn',season:'S44',tier:'all'}).dataset.status,'needs-review');
});

test('new ranked coverage preserves source dates, unknown denominators and missing characters',()=>{
 for(const [server,rows,cohorts] of [['asia',2059,24],['cn',337569,4003],['naeu',484,6]]){
  const datasets=catalog.datasets.filter(d=>d.server===server);
  assert.equal(datasets.length,cohorts);assert.equal(datasets.reduce((n,d)=>n+d.rows.length,0),rows);
 }
 const latest=catalog.datasets.filter(d=>d.server==='cn'&&d.season==='S45'&&d.periodEnd==='2026-10-29');
 assert.equal(latest.length,9);
 for(const d of latest){
  assert.equal(d.rows.length,89);assert.equal(d.periodKind,'season-cumulative');assert.equal(d.asOf,'2026-10-29');
  assert.equal(d.sourceCollectedAt,'2026-10-31');assert.equal(d.sampleSize,null);
  assert.equal(d.pickBasis,'selection-share');assert.equal(d.banBasis,'ban-selection-share');
  assert.ok(catalog.datasets.some(p=>p.server===d.server&&p.season===d.season&&p.tier===d.tier&&p.periodEnd==='2026-10-28'&&p.periodKind===d.periodKind));
 }
 const asia=catalog.datasets.filter(d=>d.server==='asia');
 assert.deepEqual([...new Set(asia.map(d=>d.season))].sort(),['S36','S37','S38','S43','S44']);
 assert.ok(asia.filter(d=>d.season==='S43').every(d=>!d.asOf&&!d.periodEnd&&d.rows.length===87&&!d.rows.some(r=>r.id==='c60'||r.id==='c80')));
 assert.ok(catalog.datasets.every(d=>(!d.periodEnd||d.periodEnd<='2026-12-27')&&(!d.asOf||d.asOf<='2026-12-27')));
});

test('regional archives keep verified periods and preserve unpublished hunter rows as missing',()=>{
 const naeu=catalog.datasets.filter(d=>d.server==='naeu');
 for(const [season,start,end,count] of [['S36','2025-02-20','2025-04-29',79],['S37','2025-04-30','2025-07-09',81],['S38','2025-07-10','2025-09-17',82]]){
  const region=naeu.filter(d=>d.season===season);
  assert.deepEqual(region.map(d=>d.tier).sort(),['all','peak7']);
  assert.ok(region.every(d=>d.periodStart===start&&d.periodEnd===end&&d.rows.length===count&&d.sourceId==='naeu-homework-20261228'&&d.pickBasis==='source-reported-share'));
 }
 const partial=catalog.datasets.filter(d=>d.availableSides.length===1);
 assert.equal(partial.length,43);
 assert.ok(partial.every(d=>d.server==='cn'&&d.rows.every(r=>r.side==='생존자')));
 assert.equal(catalog.datasets.filter(d=>d.availableSides.length===2).length,3990);
 const fresh=catalog.datasets.filter(d=>d.sourceCollectedAt==='2026-12-28');
 assert.equal(fresh.length,2288);assert.equal(fresh.reduce((n,d)=>n+d.rows.length,0),193962);
 assert.equal(fresh.filter(d=>d.availableSides.length===1).length,12);
 assert.ok(fresh.every(d=>d.sampleSize===null&&d.periodEnd===d.asOf&&d.periodStart<=d.periodEnd));
 const daily=fresh.filter(d=>d.periodKind==='daily');
 assert.equal(daily.length,54);assert.equal(daily.reduce((n,d)=>n+d.rows.length,0),4605);
 assert.ok(daily.every(d=>d.server==='cn'&&d.season==='S46'&&d.periodStart===d.periodEnd));
});

test('season loads use content hashes and the existing controls display the expanded ranked archive',async()=>{
 for(const [path,hash] of Object.entries(catalog.assetVersions)){
  assert.equal(createHash('sha256').update(fs.readFileSync('dist/'+path)).digest('hex').slice(0,12),hash,path);
 }
 const {context,nodes,fetches,app}=runtime();
 context.location.hash='#v=statistics&scope=ranked&server=cn&season=S46&tier=all';await app.boot();
 const html=nodes.get('#page-body').innerHTML;
 assert.match(html,/340,112/);assert.match(html,/2026-12-27/);assert.doesNotMatch(html,/undefined|NaN|community-evidence/);
 assert.ok(fetches.some(url=>url.startsWith('ranked/cn-s46.json?v=')));
 assert.ok(!fetches.some(url=>url.includes('map-cn-')));
 for(const url of fetches.filter(url=>url.startsWith('ranked/')&&!url.startsWith('ranked/index.json'))){
  const [path,query]=url.split('?');assert.equal(query,'v='+catalog.assetVersions[path]);
 }
});

test('retired score archives and excluded map inputs are absent',()=>{
 assert.ok(!refresh.maps);assert.ok(!fs.existsSync('research/refresh/2026-10-29/china/map-additions.json.gz'));
 assert.ok(!catalog.mapDatasets);assert.ok(!Object.keys(catalog.assetVersions).some(p=>p.includes('/map-')));
 assert.ok(!refresh.badges);assert.ok(!catalog.badgesPath);assert.ok(!Object.keys(catalog.assetVersions).some(p=>p.includes('badges')));
 assert.ok(!fs.readdirSync('dist/ranked').some(p=>p.startsWith('badges')));
 const cn=selectRanked(catalog,{server:'cn',season:'S45',tier:'all'});assert.equal(cn.dataset.periodEnd,'2026-11-18');assert.equal(cn.dataset.periodKind,'season-cumulative');assert.equal(cn.dataset.rows.length,89);
 const s44=selectRanked(catalog,{server:'cn',season:'S44',tier:'all'});assert.notEqual(s44.dataset.status,'needs-review');
 const keys=catalog.datasets.map(d=>JSON.stringify([d.server,d.season,d.tier,d.periodStart,d.periodEnd,d.periodKind]));assert.equal(new Set(keys).size,keys.length);
 assert.equal(catalog.meta.equivalentRowsRemoved,1273);
 const equivalent=input(refresh.ranked[0].path).datasets.filter(d=>d.sameObservationAs);assert.equal(equivalent.length,7);for(const d of equivalent){assert.ok(!catalog.datasets.some(x=>x.id===d.id));assert.ok(catalog.datasets.find(x=>x.id===d.sameObservationAs).alsoPublishedAs.includes('weekly'));}
});


test('overlapping ranked loads retain the latest filters and revalidate dynamic files',async()=>{
 const {context,app}=runtime();context.location.hash='#v=explore';await app.boot();
 const fetch=context.fetch,requests=[];let finishIndex,indexStarted;
 const started=new Promise(resolve=>{indexStarted=resolve;});
 context.fetch=async(url,options)=>{
  requests.push({url,options});
  if(url.startsWith('ranked/index.json'))await new Promise(resolve=>{finishIndex=resolve;indexStarted();});
  return fetch(url);
 };
 const asia=app.loadRanked();
 Object.assign(app.state.statistics,{server:'cn',season:'S43',tier:'all',snapshot:''});
 const china=app.loadRanked();await started;finishIndex();
 const [a,b]=await Promise.all([asia,china]);
 assert.equal(a,b);assert.equal(app.state.statistics.server,'cn');assert.equal(app.state.statistics.season,'S43');
 assert.ok(a.datasets.some(d=>d.server==='asia'&&d.rows));assert.ok(b.datasets.some(d=>d.server==='cn'&&d.rows));
 const dynamic=requests.filter(r=>/^ranked\/(?!index)/.test(r.url));
 assert.equal(dynamic.length,2);assert.ok(dynamic.every(r=>r.options.cache==='no-cache'&&!r.url.includes('20261017')));
});

test('old recognition-score links load ranked statistics without requesting retired archives',async()=>{
 const {context,app,nodes,fetches}=runtime();
 context.location.hash='#v=statistics&scope=ranked&server=cn&season=S45&tier=all&badge=cn-badge-20250918';
 await app.boot();const html=nodes.get('#page-body').innerHTML;
 assert.match(html,/36명의 캐릭터/);assert.match(html,/2026-11-18/);
 assert.doesNotMatch(html,/인지 점수|자료 다시 불러오기|undefined|NaN/);
 assert.ok(!fetches.some(url=>url.includes('badge')));
 app.syncStatisticsRoute();assert.doesNotMatch(context.location.hash,/badge=/);
});

test('a slow statistics refresh cannot restore its old URL or scroll after navigation',async()=>{
 const {context,app,nodes}=runtime();context.location.hash='#v=explore';await app.boot();
 const fetch=context.fetch;let finishMatches,matchesStarted;
 const started=new Promise(resolve=>{matchesStarted=resolve;});
 context.fetch=async url=>{if(url.startsWith('matches.json'))await new Promise(resolve=>{finishMatches=resolve;matchesStarted();});return fetch(url);};
 context.location.hash='#v=statistics';app.readRoute();const pending=app.refreshStatistics();await started;
 context.location.hash='#v=explore';app.readRoute();await app.render();
 let scrolls=0;context.window.scrollTo=()=>{scrolls++;};finishMatches();await pending;
 assert.equal(context.location.hash,'#v=explore');assert.equal(scrolls,0);assert.match(nodes.get('#page-body').innerHTML,/A CLEARER WAY TO PLAY/);
});

test('navigation cancels a pending statistics search before another screen is rendered',async()=>{
 const {context,app,handlers}=runtime();await app.boot();
 const timers=new Map();let id=0;
 context.setTimeout=fn=>{timers.set(++id,fn);return id;};context.clearTimeout=id=>timers.delete(id);
 handlers.input({target:{id:'statistics-search',value:'마리'}});assert.equal(timers.size,1);
 context.location.hash='#v=explore';app.readRoute();await app.render();assert.equal(timers.size,0);
});

test('startup loads the compact catalogue and hydrates full guides once on demand',async()=>{
 const {context,app,fetches,nodes}=runtime();context.location.hash='#v=explore';await app.boot();
 assert.ok(fetches.some(url=>url.startsWith('catalog.json')));
 assert.ok(!fetches.some(url=>/^(data|character-skills|matches|bans|tournament-details)\.json/.test(url)));
 assert.match(nodes.get('#explorer-results').innerHTML,/90명의 캐릭터/);
 context.location.hash='#v=character&c=c58';app.readRoute();await app.render();
 assert.match(nodes.get('#page-body').innerHTML,/부엉이/);
 assert.match(nodes.get('#page-body').innerHTML,/함께하면 좋은 생존자/);
 context.location.hash='#v=character&c=c16&tab=matchups';app.readRoute();await app.render();
 assert.match(nodes.get('#page-body').innerHTML,/상대하기 어려운 생존자/);
 assert.equal(fetches.filter(url=>url.startsWith('data.json')).length,1);
 assert.equal(fetches.filter(url=>url.startsWith('character-skills.json')).length,0);
 context.location.hash='#v=character&c=c16&tab=skills';app.readRoute();await app.render();
 assert.equal(fetches.filter(url=>url.startsWith('character-skills.json')).length,1);
});

test('ranked-only views never download hidden tournament records and preserve overview totals',async()=>{
 for(const route of ['#v=statistics','#v=character&c=c16&tab=stats','#v=compare&a=c16&b=c15']){
  const {context,app,fetches,nodes}=runtime();context.location.hash=route+'&scope=ranked';await app.boot();
  assert.ok(!fetches.some(url=>/^(matches|bans|bans-observed|tournament-series|tournament-details)\.json/.test(url)),route);
  const html=nodes.get(route.includes('v=character')?'#character-content':'#page-body').innerHTML;
  assert.match(html,/랭킹전/);assert.doesNotMatch(html,/undefined|NaN/);
  if(route==='#v=statistics'){assert.match(html,/17,951/);assert.match(html,/2026-12-28/);}
 }
});

test('tournament-only views leave ranked partitions unloaded and retain the selected server',async()=>{
 for(const route of ['#v=statistics','#v=character&c=c16&tab=stats','#v=compare&a=c16&b=c15']){
  const {context,app,fetches}=runtime();context.location.hash=route+'&scope=tournament&server=cn';await app.boot();
  assert.ok(!fetches.some(url=>/^ranked\/(?!index\.json)/.test(url)),route);
  assert.equal(app.state.statistics.server,'cn');
 }
});

test('a delayed or failed feature load cannot mount onto a newer route, and remains retryable',async()=>{
 const {context,app,nodes}=runtime();context.location.hash='#v=explore';await app.boot();
 let finish,mounts=0;context.loadFeature=()=>new Promise(resolve=>{finish=resolve;});
 context.location.hash='#v=feedback';app.readRoute();const pending=app.render();
 context.location.hash='#v=explore';app.readRoute();await app.render();
 finish({mountFeedback:()=>{mounts++;return ()=>{};}});await pending;
 assert.equal(mounts,0);assert.match(nodes.get('#page-body').innerHTML,/A CLEARER WAY TO PLAY/);
 context.location.hash='#v=feedback';app.readRoute();context.loadFeature=async()=>{throw Error('offline');};await app.render();
 assert.match(nodes.get('#page-body').innerHTML,/다시 시도/);
 context.loadFeature=async()=>({mountFeedback:()=>{mounts++;return ()=>{};}});await app.render();assert.equal(mounts,1);
});

test('presentation changes reuse tournament aggregation while real filter and input changes recompute',()=>{
 const matches=read('matches.json'),bans=read('bans.json'),aggregate=createTournamentStatistics(db.characters);
 const first=aggregate(matches,bans,{days:0});
 assert.deepEqual(first,tournamentStatistics(matches,bans,db.characters));
 assert.equal(aggregate(matches,bans,{days:0,search:'마리',sort:'win',side:'감시자'}),first);
 const filtered=aggregate(matches,bans,{map:'군수 공장'});assert.notEqual(filtered,first);
 assert.deepEqual(filtered,tournamentStatistics(matches,bans,db.characters,{map:'군수 공장'}));
 const changed=matches.slice(1);assert.notEqual(aggregate(changed,bans,{map:'군수 공장'}),filtered);
});

test('catalogue faction filters preserve the mounted carousel and only update catalogue controls/results',async()=>{
 const {context,app,handlers,nodes}=runtime();context.location.hash='#v=explore';
 let mounts=0,disposals=0;context.mountHeroCarousel=()=>{mounts++;return ()=>disposals++;};
 const buttons=['전체','감시자','생존자'].map(side=>({dataset:{action:'side',side},classList:{toggle(){}},setAttribute(name,value){this[name]=value;}}));
 context.document.querySelectorAll=()=>buttons;
 await app.boot();const page=nodes.get('#page-body').innerHTML;
 handlers.click({target:{closest:()=>buttons[1]}});
 assert.match(nodes.get('#explorer-results').innerHTML,/36명의 캐릭터/);
 assert.equal(buttons[1]['aria-pressed'],'true');assert.equal(buttons[0]['aria-pressed'],'false');
 handlers.click({target:{closest:()=>buttons[2]}});
 assert.match(nodes.get('#explorer-results').innerHTML,/54명의 캐릭터/);
 assert.equal(mounts,1);assert.equal(disposals,0);assert.equal(nodes.get('#page-body').innerHTML,page);
});
test('statistics code stays off the home route and failed imports remain retryable',async()=>{
 const {context,app,features,nodes}=runtime();context.location.hash='#v=explore';await app.boot();
 assert.ok(!features.includes('statistics'));
 const load=context.loadFeature;context.loadFeature=async name=>{if(name==='statistics')throw Error('통계 코드 offline');return load(name);};
 context.location.hash='#v=statistics';app.readRoute();await app.render();
 assert.match(nodes.get('#page-body').innerHTML,/다시 시도/);
 context.loadFeature=load;await app.render();assert.match(nodes.get('#page-body').innerHTML,/id="ranked-title"/);
 context.location.hash='#v=compare&a=c16&b=c15';app.readRoute();await app.render();
 assert.equal(features.filter(name=>name==='statistics').length,1);
 assert.match(nodes.get('#page-body').innerHTML,/캐릭터 비교/);
});

test('Asia S44 and China S46 preserve missing characters, the latest snapshot and the equivalent first week',()=>{
 const asia=catalog.datasets.filter(d=>d.server==='asia'&&d.season==='S44');
 assert.equal(asia.length,9);
 assert.ok(asia.every(d=>!d.periodEnd&&!d.asOf&&d.rows.length===88&&!d.rows.some(r=>['c60','c90'].includes(r.id))));
 const china=catalog.datasets.filter(d=>d.server==='cn'&&d.season==='S46');
 const latest=china.filter(d=>d.periodEnd==='2026-12-27');
 assert.equal(latest.length,9);
 assert.ok(latest.every(d=>d.rows.length===90&&rankedCharacter(d,'c90')&&d.sampleSize===null));
 const week=china.filter(d=>d.periodStart==='2026-11-19'&&d.periodEnd==='2026-11-25');
 assert.equal(week.length,9);
 assert.equal(week.reduce((n,d)=>n+d.rows.length,0),717);
 assert.ok(week.every(d=>d.periodKind==='season-cumulative'&&d.alsoPublishedAs.includes('weekly')));
});

test('full matches are the default across statistics and ban search, and older URLs no longer select opening bans',async()=>{
 const {context,app,fetches,nodes}=runtime();
 context.location.hash='#v=statistics&scope=tournament';await app.boot();
 const html=()=>nodes.get('#page-body').innerHTML;
 assert.equal(app.state.statistics.unit,'match');
 assert.match(html(),/2,956/);assert.match(html(),/8,791/);
 assert.match(html(),/5,885/);assert.match(html(),/5,866/);
 assert.match(html(),/매치별 밴픽/);assert.match(html(),/감시자 밴/);
 assert.ok(fetches.some(url=>url.startsWith('tournament-series.json')));
 assert.ok(!fetches.some(url=>/^bans(-observed)?\.json/.test(url)));
 for(const [route,pattern] of [
  ['#v=statistics&scope=tournament&unit=set&tour=IJL',/세트별 밴픽/],
  ['#v=bans&banSource=legacy&bans=c64&hb=c33&tour=',/일치 <strong>9건/],
  ['#v=statistics&scope=tournament&unit=half&tour=',/11,530/],
  ['#v=bans&unit=half',/17,797/]
 ]){
  context.location.hash=route;app.readRoute();await app.render();
  assert.match(html(),pattern);assert.doesNotMatch(html(),/NaN|undefined|선밴 기준/);
 }
 assert.ok(fetches.some(url=>url.startsWith('bans-observed.json')));
 assert.ok(!fetches.some(url=>url.startsWith('bans.json')));
});
