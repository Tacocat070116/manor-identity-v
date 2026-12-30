import {loadFeature} from './feature-loader.js?v=7a3737644f91';
import './typography.js?v=a6075c927b70';
import {tournamentRelations,observedDetails,expandTournamentDetails,characterEvidence,contextEvidence,summaryEvidence,evidenceDetail} from './compendium-model.js?v=18485f4cf5fc';
import {mountNavigation} from './navigation.js?v=d2f36fe32cec';
import {colorThemes,resolveTheme,readTheme,applyTheme,themeOptions} from './themes.js?v=65355b51cf70';
import {mountSeasonalEffects} from './seasonal-effects.js?v=24bf19695f6d';
import {createPreferenceSync} from './preferences.js?v=5095557af69a';
import {chaseActivity, situationLabel, statsFor, banRecordPage, pairEvidence, REFERENCE_DATE, matchesCharacter, sortCharacters, characterSortOptions} from './model.js?v=cac3a02b78cb';
import {createCarouselSession,carouselItems,mountHeroCarousel} from './carousel.js?v=e9b38a5ede73';
import {SYNERGY_SITUATIONS,RESEARCH_TOPICS,synergyGroups} from './synergy-model.js?v=0deba77bab30';
import {releaseLabel,releaseNotesPage,releaseNotesList,releaseTypes,openLatestRelease} from './releases.js?v=fb34c7cb0a73';
const $=(s,r=document)=>r.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const guide=(value,...ids)=>`<span data-skill-characters="${ids.flat().filter(Boolean).join(' ')}">${esc(value)}</span>`;
const matchupCopy=(value,m)=>guide(value,byName[m.hunter]?.id,byName[m.survivor]?.id);
const numberFormat=new Intl.NumberFormat('ko-KR');
const num=n=>numberFormat.format(n);
const pct=n=>`${(n*100).toFixed(1)}%`;
const paths={
gamepad:'<path d="M7.5 6.5h9a3.8 3.8 0 0 1 3.8 3.2l1 6a2.5 2.5 0 0 1-4.2 2.3l-2.7-2.5H9.6L7 18a2.5 2.5 0 0 1-4.2-2.3l1-6a3.8 3.8 0 0 1 3.7-3.2Z"/><path d="M6 11h4m-2-2v4"/><circle cx="15" cy="11.8" r=".9" fill="currentColor" stroke="none"/><circle cx="17.5" cy="9.5" r=".9" fill="currentColor" stroke="none"/>',
flask:'<path d="M9 3h6M10 3v6L4 19a1.3 1.3 0 0 0 1.1 2h13.8a1.3 1.3 0 0 0 1.1-2L14 9V3"/><path data-stroke="soft" d="M7 14c2-1 3 1 5 0s3-1 5 0"/><circle cx="10" cy="17.5" r=".7" fill="currentColor" stroke="none"/><circle cx="14" cy="18" r=".7" fill="currentColor" stroke="none"/>',
megaphone:'<path d="M8 9 18.4 4.8a.6.6 0 0 1 .8.6v13.2a.6.6 0 0 1-.8.6L8 15H4.8a1.3 1.3 0 0 1-1.3-1.3v-3.4A1.3 1.3 0 0 1 4.8 9H8Zm0 0v6m.7.3 1.1 4.2a1.2 1.2 0 0 0 1.2.9h1.8M22 10v4"/>',
palette:'<path d="M12 3a9 9 0 1 0 0 18h1.2a2.3 2.3 0 0 0 1.6-3.9 1.3 1.3 0 0 1 .9-2.2H18a3 3 0 0 0 3-3 9 9 0 0 0-9-8.9Z"/><circle cx="7" cy="11" r=".9"/><circle cx="10" cy="7" r=".9"/><circle cx="15" cy="7.5" r=".9"/>',
lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
check:'<path d="m5 12 4 4L19 6"/>',
search:'<circle cx="10.25" cy="10.25" r="6.75"/><path d="m15.1 15.1 5.4 5.4"/>',
grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
swords:'<path d="m13.5 7.5 3.5-3.5 4-1-1 4-3.5 3.5"/><path d="M14 17 4 7 3 3l4 1 10 10-3 3Z"/><path d="m12.5 18.5 6-6m-13 0 6 6M15.5 15.5 20 20M8.5 15.5 4 20m14.5 1.5 3-3m-19 0 3 3"/>',
compare:'<path d="M8 4H4v16h4m8-16h4v16h-4M12 3v18"/>',
swap:'<path d="M4 7h16m-4-4 4 4-4 4M20 17H4m4-4-4 4 4 4"/>',
shield:'<path d="m12 3 8 3v5.5c0 4.2-2.8 7.3-8 9.5-5.2-2.2-8-5.3-8-9.5V6l8-3Z"/><path d="m8.5 11.5 2.5 2.5 4.5-5"/>',
message:'<path d="M6 4h12a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H9l-5 4V6a2 2 0 0 1 2-2Z"/><path data-stroke="soft" d="M8 8h8M8 12h5"/>',
book:'<path d="M12 6v15M3 3c3.5 0 6.5 1 9 3 2.5-2 5.5-3 9-3v15c-3.5 0-6.5 1-9 3-2.5-2-5.5-3-9-3V3Z"/>',
star:'<path d="m12 3.4 2.8 5.7 6.3.9-4.55 4.45 1.07 6.25L12 17.75 6.38 20.7l1.07-6.25L2.9 10l6.3-.9L12 3.4Z"/>',
arrow:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
back:'<path d="M20 12H4m6-6-6 6 6 6"/>',
down:'<path d="m6 9 6 6 6-6"/>',
close:'<path d="m6 6 12 12M6 18 18 6"/>',
plus:'<path d="M12 4v16M4 12h16"/>',
info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v6"/><circle cx="12" cy="7.5" r="1" fill="currentColor" stroke="none"/>',
share:'<path d="M12 15V3m-4 4 4-4 4 4"/><path d="M7 10H6a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2h-1"/>',
clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
spark:'<path d="m12 3 2.6 6.4L21 12l-6.4 2.6L12 21l-2.6-6.4L3 12l6.4-2.6L12 3Z"/>',
chart:'<path d="M3.5 3.5v17h17M8 16v-5m5 5V7m5 9V9"/>',
globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18M4.5 7h15M4.5 17h15"/>',
play:'<path d="m8 5 11 7-11 7V5Z" fill="currentColor" stroke="none"/>',
pause:'<path d="M9 5v14M15 5v14" stroke-width="2.4"/>',
'role-kite':'<path d="M8 4h4l1 5 7 4a3 3 0 0 1 1 2.2V19H5v-6l3-9ZM5 16h16M12 9l-2 2m5 0-2 2"/><path data-stroke="square" d="M2 7h3m-3 3h2"/>',
'role-cover':'<path d="M12 2 3 6v5c0 5 4 8 9 11 5-3 9-6 9-11V6zM8 15a4 4 0 0 1 8 0"/><circle cx="12" cy="9" r="2.5"/>',
'role-rescue':'<path data-stroke="square" d="M2 13h4v8H2zM16 2v6m-3-3h6"/><path data-stroke="soft" d="M6 14l3-3h4a2 2 0 0 1 0 4h-3m3 0 5-3a2 2 0 0 1 2 3l-5 5H6"/>',
'role-control':'<circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="12" cy="19" r="2"/><path d="M7 6h10M5 8v3a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3V8M12 14v3"/>',
'role-decode':'<rect x="3" y="9" width="18" height="12" rx="2"/><path d="M6 9V3h12v6M9 6h6M7 13h1m3 0h2m3 0h1M7 17h1m3 0h2m3 0h1"/>',
'role-hunt':'<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/>',
'role-camp':'<path d="M7 14V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v9M3 10v7h18v-7M3 14h18M6 17v4m12-4v4M10 7h4"/>'
};
const icon=n=>{const name=Object.hasOwn(paths,n)?n:'info';return `<svg class="icon icon-${name} ui-icon" data-icon="${name}" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><g class="icon-art">${paths[name]}</g></svg>`;};
const FAVORITES_KEY='manor-favorites';
function readFavorites(){
 try{
  const saved=JSON.parse(localStorage.getItem(FAVORITES_KEY)||'[]');
  return Array.isArray(saved)&&saved.every(id=>typeof id==='string'&&id.trim())?new Set(saved):null;
 }catch{return null;}
}
const reportDefaults={rankMode:'board',tourMode:'board',rankPeriod:'',tracked:'',metric:'win',rankSpan:'',baseSnap:'',changeSort:'up',
 comboSize:'4',comboSurvivor:'',comboHunter:'',comboMin:'1',comboSort:'count',comboPage:'1',
 team:'',rival:'',tourYear:'',proQuery:'',proMin:'1',proSide:'',proCharacter:'',proSort:'games',proPage:'1'};
const state={view:'explore',character:'',tab:'overview',own:'',opponent:'',a:'',b:'',search:'',side:'전체',specialty:'',sort:'release',favoriteOnly:false,stats:{days:0,map:'',tournament:''},statistics:{...reportDefaults,scope:'all',unit:'match',seriesPage:1,side:'감시자',server:'asia',season:'',tier:'all',snapshot:'',sort:'pick',direction:'desc',search:''},banUnit:'match',hunterBans:['','',''],banFilters:{days:0,map:'',tournament:'',excluded:[]},bans:['','',''],banPage:1,banRecordHunter:'',situation:'',favorites:readFavorites()||new Set(),theme:'light'};
let themeStorage;
try{themeStorage=localStorage;}catch{}
state.theme=readTheme(themeStorage,matchMedia('(prefers-color-scheme:dark)').matches).id;
applyTheme(state.theme,{document,remember:false});
let db,byId,byName,renderToken=0,pickerContext,toastTimer;
let favoriteBusy=false;
let preferenceSync,seasonalEffects;
let heroSession,disposeView=()=>{};
let statisticsUI,rankedSource,rankedData,rankedError='',statisticsSearchTimer;
let navigationController,characterSkills;
let releaseLog;
const releaseFilters={query:'',type:'전체'};
// Static requests share retryable promises; ranked partitions retain only hydrated rows.
// Concurrent requests share hydration, and failed parsing can be retried.
async function loadJSON(url,message,options={}){
 try{
  const response=await fetch(url,{...options,signal:globalThis.AbortSignal?.timeout?.(15000)});
  if(!response.ok)throw Error(message);
  return await response.json();
 }catch(error){
  if(error.name==='TimeoutError'||error.name==='AbortError')throw Error(message+' 연결이 지연되고 있습니다. 다시 시도해 주세요.');
  throw error;
 }
}
function cachedJSON(url,message,transform=value=>value){
 let pending;
 return ()=>pending||=loadJSON(url,message).then(transform).catch(error=>{pending=null;throw error;});
}
const loadRankedIndex=cachedJSON('ranked/index.json?v=072c0eddea4e','랭킹전 자료를 불러오지 못했습니다.');
async function prepareStatistics(){
 if(statisticsUI)return;
 const {createStatisticsUI,createRankedLoader}=await loadFeature('statistics');
 statisticsUI??=createStatisticsUI({characters:db.characters,esc,num,portrait,icon,commonFilters});
 rankedSource??=createRankedLoader({characters:byId,loadIndex:loadRankedIndex,loadJSON});
}
function loadRanked(filters={...state.statistics}){
 if(state.view!=='statistics')filters={...filters,rankMode:'board'};
 return prepareStatistics().then(()=>rankedSource.load(filters));
}
const loadGuideData=cachedJSON('data.json?v=25f58d347147','공략 자료를 불러오지 못했습니다.');
async function ensureGuides(){
 if(db.matchups)return;
 const data=await loadGuideData();
 for(const c of data.characters)for(const [key,value] of Object.entries(c))if(!Object.hasOwn(byId[c.id],key))byId[c.id][key]=value;
 db.matchups=data.matchups;db.links=data.links;
}
const loadCharacterSkills=cachedJSON('character-skills.json?v=e78703f7cd52','캐릭터 스킬을 불러오지 못했습니다.');
const loadMatches=cachedJSON('matches.json?v=f7934b853832','경기 자료를 불러오지 못했습니다.');
const loadPlayers=cachedJSON('tournament-players.json?v=b15f529fc148','대회 선수 기록을 불러오지 못했습니다.',data=>{
 if(data?.schema!==1||!Array.isArray(data.names)||!Array.isArray(data.rows))throw Error('선수 자료 형식을 확인하지 못했습니다.');
 return data;
});
const loadSeries=cachedJSON('tournament-series.json?v=c3949b6c4d19','대회 매치와 밴픽을 불러오지 못했습니다.',index=>{
 if(index?.schema!==1||!Array.isArray(index.drafts)||!Array.isArray(index.series))throw Error('매치 자료 형식을 확인하지 못했습니다.');
 return index;
});
async function loadTournament(unit=state.statistics.unit){
 const [rows,index,archive]=await Promise.all([loadMatches(),loadSeries(),unit==='half'?loadObservedBans():null]);
 if(index.drafts.length!==rows.length)throw Error('경기 자료의 버전이 다릅니다. 다시 불러와 주세요.');
 return {rows,index,archive};
}
const loadDetails=cachedJSON('tournament-details.json?v=aa941c174407','세부 대회 기록을 불러오지 못했습니다.',value=>expandTournamentDetails(value));
const loadObservedBans=cachedJSON('bans-observed.json?v=979576805469','공개 밴 기록을 불러오지 못했습니다.');
const portrait=(c,priority=false)=>`<img src="${esc(c.portrait)}" alt="${esc(c.name)}" width="200" height="200" ${priority?'fetchpriority="high"':'loading="lazy"'} decoding="async">`;
const personaTalents={
 '히든카드':{id:'trump-card',side:'감시자'},
 '만류':{id:'detention',side:'감시자'},
 '요란법석':{id:'insolence',side:'감시자'},
 '밀폐 공간':{id:'confined-space',side:'감시자'},
 '마지막 희망':{id:'borrowed-time',side:'생존자'},
 '위기 모면':{id:'tide-turner',side:'생존자'},
 '플라이휠 효과':{id:'flywheel-effect',side:'생존자'},
 '무릎 반사':{id:'knee-jerk-reflex',side:'생존자'}
};
function personaBuild(c){
 const [direction,build,...extra]=String(c.persona||'').split('|').map(part=>part.trim());
 const names=(build||'').split('+').map(name=>name.trim());
 if(extra.length||names.length!==2||!names.every(name=>personaTalents[name]?.side===c.side))return `<p class="large-value">${esc(c.persona)}</p>`;
 return `<div class="persona-build" role="group" aria-label="${esc(c.persona)}"><p class="persona-direction">${esc(direction)}</p><div class="persona-talents">${names.map(name=>`<div class="persona-talent"><span class="persona-talent-art"><img src="assets/persona/${personaTalents[name].id}.png" alt="" width="48" height="48" loading="lazy" decoding="async"></span><span class="persona-talent-name">${esc(name)}</span></div>`).join('')}</div></div>`;
}
function playGuide(c){
 return `<div class="panel play-guide"><h2 class="panel-title">${icon('clock')}실전 운용 가이드</h2><section class="play-guide-section"><h3 class="small-heading">스킬을 사용해야 할 때</h3><p>${guide(c.use,c.id)}</p></section><section class="play-guide-section"><h3 class="small-heading">스킬을 아껴야 할 때</h3><p>${guide(c.hold,c.id)}</p></section><section class="play-guide-section play-guide-caution"><h3 class="small-heading">${icon('info')}주의할 점</h3><p>${guide(c.caution,c.id)}</p></section></div>`;
}
const difficulty=n=>`<span class="difficulty" role="img" aria-label="난이도 ${Number(n)}/5">${[1,2,3,4,5].map(i=>`<i class="${i<=n?'on':''}"></i>`).join('')}</span>`;
const chip=(t,tone='')=>`<span class="tag ${tone}">${esc(t)}</span>`;
const specialtyGroups={생존자:['어그로','커버','구출','운영','해독'],감시자:['사냥','캠핑','운영']};
const specialtyIcons={어그로:'role-kite',사냥:'role-hunt',커버:'role-cover',구출:'role-rescue',운영:'role-control',해독:'role-decode',캠핑:'role-camp'};
// The reviewed data is ordered per character: main role first, optional supporting role second.
const specialtyPriority=i=>i?'서브':'메인';
const primarySpecialtyIcon=c=>icon(specialtyIcons[c.specialties[0]]);
const specialtyLabels=c=>c.specialties.map((t,i)=>`${specialtyPriority(i)} #${t}`).join(', ');
const specialtyTags=(c,compact=false)=>c.specialties.map((t,i)=>`<span class="${compact?'card-role':'tag specialty-tag'} is-${i?'secondary':'primary'}" data-specialty="${esc(t)}" data-priority="${i?'secondary':'primary'}" title="${specialtyPriority(i)} 역할: ${esc(t)}"><span class="visually-hidden">${specialtyPriority(i)} </span>#${esc(t)}</span>`).join('');
const specialtyExplanation=c=>c.specialties.map((t,i)=>`<p><strong>${specialtyPriority(i)} · #${esc(t)}</strong> · ${guide(c.specialtyReasons[t],c.id)}</p>`).join('');
const validSpecialties=(side,role)=>Array.isArray(role?.specialties)&&role.specialties.length>=1&&role.specialties.length<=2&&new Set(role.specialties).size===role.specialties.length&&role.specialties.every(t=>specialtyGroups[side]?.includes(t)&&typeof role.specialtyReasons?.[t]==='string'&&role.specialtyReasons[t].length>15);
const availableSpecialties=(side=state.side)=>side==='전체'?[...new Set(Object.values(specialtyGroups).flat())]:specialtyGroups[side]||[];
function specialtyFilters(){return `<div class="specialty-toolbar"><div class="specialty-label">역할 태그</div><div class="specialty-options" role="group" aria-label="캐릭터 역할 태그 필터">${['',...availableSpecialties()].map(v=>`<button type="button" data-action="specialty" data-specialty="${v}" class="specialty-filter ${state.specialty===v?'active':''}" aria-pressed="${state.specialty===v}">${v?'#'+esc(v):'전체 태그'}</button>`).join('')}</div></div>`;}

const char=(id,fallback='블러디 퀸')=>byId[id]||byName[fallback]||db.characters[0];
const options=(values,selected,all='전체',label=v=>v)=>`<option value="">${all}</option>${values.map(v=>`<option value="${esc(v)}" ${v===selected?'selected':''}>${esc(label(v))}</option>`).join('')}`;
const route=p=>'#'+new URLSearchParams(p).toString();
function navigate(p){const next=route(p);if(location.hash===next){readRoute();render();}else location.hash=next;}
function readRoute(){
 const p=new URLSearchParams(location.hash.slice(1));
 state.view=['explore','character','matchup','compare','bans','statistics','feedback','recovery','patchnotes','laboratory','arcade'].includes(p.get('v'))?p.get('v'):'explore';
 for(const [key,field]of[['c','character'],['own','own'],['opp','opponent'],['a','a'],['b','b']])if(byId[p.get(key)])state[field]=p.get(key);
 if(state.view==='matchup'&&p.has('own')&&!p.has('opp'))state.opponent='';
 state.tab=['overview','skills','matchups','tips','synergy','stats'].includes(p.get('tab'))?p.get('tab'):'overview';
 const legacySynergy=state.view==='character'&&state.tab==='synergy'&&byId[state.character]?.side==='생존자';
 if(state.tab==='synergy'){state.tab='overview';if(legacySynergy)state.view='laboratory';}
 state.researchCharacter=byId[p.get('c')]?p.get('c'):'';
 state.researchTopic=Object.hasOwn(RESEARCH_TOPICS,p.get('topic'))?p.get('topic'):legacySynergy?'combination':'';
 state.synergyPartner=byId[p.get('partner')]&&p.get('partner')!==state.researchCharacter?p.get('partner'):'';
 state.synergyMine=p.get('mine')==='1';
 state.researchSituation=SYNERGY_SITUATIONS.includes(p.get('situation'))?p.get('situation'):'';
 state.researchQuery=(p.get('q')||'').slice(0,100);
 state.researchSort=p.get('sort')==='discussed'?'discussed':'new';
 if(['statistics','character','compare'].includes(state.view))for(const [param,key] of [['scope','scope'],['server','server'],['season','season'],['tier','tier'],['snap','snapshot'],['rs','side'],['sort','sort'],['order','direction'],['q','search']])if(p.has(param))state.statistics[key]=p.get(param);
 if(['statistics','compare','character','bans','matchup'].includes(state.view)){
  const unit=['match','set','half'].includes(p.get('unit'))?p.get('unit'):'match';
  if(state.view==='bans')state.banUnit=unit;else state.statistics.unit=unit;
  state.statistics.seriesPage=Math.max(1,parseInt(p.get('seriesPage'),10)||1);
 }
 if(state.view==='statistics'){
  for(const [key,fallback] of Object.entries(reportDefaults)){
   state.statistics[key]=p.get(key)?.slice(0,key==='proQuery'?50:120)||fallback;
  }
  if(!['board','trend','tier','change'].includes(state.statistics.rankMode))state.statistics.rankMode='board';
  if(!['board','teams','players','lineups','splits'].includes(state.statistics.tourMode))state.statistics.tourMode='board';
  if(!['','감시자','생존자'].includes(state.statistics.proSide))state.statistics.proSide='';
  if(!Object.hasOwn(byId,state.statistics.proCharacter)||state.statistics.proSide&&byId[state.statistics.proCharacter].side!==state.statistics.proSide)state.statistics.proCharacter='';
  if(!/^20[0-9]{2}$/.test(state.statistics.tourYear))state.statistics.tourYear='';
  if(state.statistics.team===state.statistics.rival)state.statistics.rival='';
 }
 if(!['all','tournament','ranked'].includes(state.statistics.scope))state.statistics.scope='all';
 if(!['생존자','감시자'].includes(state.statistics.side))state.statistics.side='생존자';
 if(!['pick','win','draw','loss','ban','appearances','name'].includes(state.statistics.sort))state.statistics.sort='pick';
 if(!['asc','desc'].includes(state.statistics.direction))state.statistics.direction='desc';
 state.feedbackPost=/^[0-9a-f-]{36}$/.test(p.get('post')||'')?p.get('post'):'';
 state.feedbackComment=state.view==='feedback'&&p.get('comment')==='1';
 const f=state.view==='bans'?state.banFilters:state.stats;
 if(p.has('days')&&[0,30,90,365].includes(Number(p.get('days'))))f.days=Number(p.get('days'));
 if(p.has('map'))f.map=db.maps.includes(p.get('map'))?p.get('map'):'';
 if(p.has('tour'))f.tournament=['COA','IVL','IJL','IVC','IVT','IVS'].includes(p.get('tour'))?p.get('tour'):'';
 if(state.view==='bans'&&p.has('ex'))state.banFilters.excluded=p.get('ex').split(',').filter(id=>byId[id]?.side==='감시자').slice(0,2);
 if(state.view==='matchup')state.situation=p.get('situation')||'';
 if(state.view==='bans'){state.banPage=Math.max(1,parseInt(p.get('page'),10)||1);state.banRecordHunter=byId[p.get('recordHunter')]?.side==='감시자'?p.get('recordHunter'):'';}
 if(state.view==='bans'){
  const parse=(name,side,max)=>{const used=new Set();return (p.get(name)||'').split(',').slice(0,max).map(id=>{if(byId[id]?.side!==side||used.has(id))return '';used.add(id);return id;});};
  const slots=parse('bans','생존자',7);
  while(slots.length>3&&!slots.at(-1)&&!slots.at(-2))slots.pop();
  if(slots.length<7&&slots.every(Boolean))slots.push('');
  while(slots.length<3)slots.push('');
  state.bans=slots;
  state.hunterBans=parse('hb','감시자',3).concat(['','','']).slice(0,3);
  if(!p.has('ex'))state.banFilters.excluded=[];
 }
 if(byId[state.own]?.side===byId[state.opponent]?.side)state.opponent='';
 if(byId[state.a]?.side!==byId[state.b]?.side||state.a===state.b)state.b=db.characters.find(c=>c.side===byId[state.a]?.side&&c.id!==state.a)?.id||'';
}
function header(){
 if(navigationController){navigationController.update({view:state.view,theme:state.theme,themeLabel:resolveTheme(state.theme).name});return;}
 const nav=[['explore','도감','grid'],['matchup','매치업','swords'],['compare','비교','compare'],['statistics','통계','chart'],['laboratory','연구실','flask'],['feedback','피드백','message'],['recovery','로그인','lock']];
 const current=nav.find(([v])=>v===(state.view==='character'?'explore':state.view==='bans'?'statistics':state.view))||['explore','도감','grid'];
 const links=nav.map(([v,label,i])=>`<a class="nav-item ${current[0]===v?'active':''}" ${current[0]===v?'aria-current="page"':''} data-view="${v}" data-nav-label="${label}" data-nav-icon="${i}" href="${route({v})}" tabindex="-1">${icon(i)}<span class="nav-item-label">${label}</span></a>`).join('');
 $('#header').innerHTML=`<div class="nav-shell"><a class="brand" href="#v=explore" aria-label="MANOR 홈"><svg class="brand-mark" viewBox="0 0 32 36" aria-hidden="true"><path d="m3 5 13 26L29 5M10 5l6 12 6-12"/></svg><div><div class="brand-word">MANOR</div><small class="brand-version">${esc(releaseLabel(releaseLog))}</small></div></a><div class="header-actions"><button class="icon-btn" data-action="latest-update" aria-label="최신 MANOR 업데이트 보기" aria-haspopup="dialog" title="최신 업데이트">${icon('megaphone')}</button><button class="icon-btn" data-action="theme" aria-label="컬러 테마 선택 · 현재 ${resolveTheme(state.theme).name}" aria-haspopup="dialog" aria-controls="theme-picker" title="컬러 테마 선택">${icon('palette')}</button></div></div><div class="category-nav" data-expanded="false"><button type="button" class="category-toggle" data-nav-toggle aria-expanded="false" aria-controls="category-panel" aria-label="카테고리 메뉴 열기 · 현재 ${current[1]}"><span class="category-current-icon" data-nav-current-icon aria-hidden="true">${icon(current[2])}</span><span class="category-current-label" data-nav-current-label>${current[1]}</span><span class="category-toggle-hint" aria-hidden="true">메뉴</span><span class="category-chevron" aria-hidden="true">${icon('down')}</span></button><nav class="category-panel" id="category-panel" aria-label="주 메뉴" aria-hidden="true" inert><p class="category-panel-label">카테고리</p><div class="category-links">${links}</div><button type="button" class="install-action" data-install-manor>${icon('plus')}<span>홈 화면에 추가</span></button></nav></div>`;
 navigationController=mountNavigation($('#header'),{icon});
 navigationController.update({view:state.view,theme:state.theme,themeLabel:resolveTheme(state.theme).name});
}
function footer(){$('#footer').innerHTML=`<div class="site-footer"><div><div class="footer-brand">MANOR</div><p>제5인격 비공식 팬 가이드 · <a href="#v=patchnotes">${esc(releaseLabel(releaseLog))}</a><br>캐릭터 이미지 및 게임 저작권 © NetEase. 공식 서비스가 아닙니다.</p></div><div><p>상성 검토 ${db.meta.matchupReviewedAt||db.meta.reviewedAt}<br>게임 반영 ${esc(db.meta.gamePatchDate)} · 경기 자료 ${db.meta.recordLatest}<br>게임 공지는 확인 후 수동으로 반영합니다.</p></div><div class="footer-links"><a href="#v=recovery">로그인</a><a href="#v=patchnotes">MANOR 업데이트</a></div></div>`;}
function updateReleaseNotes(){const root=$('#release-results');if(root)root.innerHTML=releaseNotesList(releaseLog,releaseFilters);}
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),2600);}
function refreshFavoriteDisplay(){
 if(!db)return;
 document.querySelectorAll('[data-action="favorite"]').forEach(button=>{
  const selected=state.favorites.has(button.dataset.id);
  button.classList.toggle('favorite-on',selected);
  button.setAttribute('aria-pressed',String(selected));
  button.querySelector('span').textContent=selected?'저장됨':'즐겨찾기';
 });
 if(state.view==='explore')updateExplorer();
}
function syncFavorites(){
 const saved=readFavorites();
 if(!saved||saved.size===state.favorites.size&&[...saved].every(id=>state.favorites.has(id)))return;
 state.favorites=saved;
 refreshFavoriteDisplay();
}
async function setFavorite(button){
 const id=button.dataset.id;
 if(favoriteBusy||!Object.hasOwn(byId,id))return;
 const selected=!state.favorites.has(id);
 favoriteBusy=true;button.disabled=true;
 // Apply only this click to the latest list. A stale tab must not replace other changes.
 const save=()=>{
  preferenceSync?.prepare();
  const saved=readFavorites();
  if(!saved){toast('즐겨찾기를 불러오지 못해 변경하지 않았습니다. 새로고침 후 다시 시도해 주세요.');return;}
  if(selected)saved.add(id);else saved.delete(id);
  localStorage.setItem(FAVORITES_KEY,JSON.stringify([...saved]));
  preferenceSync?.favoriteChanged(id,selected);
  state.favorites=saved;
  refreshFavoriteDisplay();
 };
 try{
  const locks=globalThis.navigator?.locks;
  if(locks?.request)await locks.request(FAVORITES_KEY,save);else save();
 }catch{
  syncFavorites();
  toast('즐겨찾기를 저장하지 못했습니다. 브라우저의 저장 공간 설정을 확인해 주세요.');
 }finally{favoriteBusy=false;button.disabled=false;}
}
function title(e,h,d){return `<div class="page-title"><div class="eyebrow">${esc(e)}</div><h1>${esc(h)}</h1><p>${esc(d)}</p></div>`;}
function card(c){return `<button class="character-card" data-action="character" data-id="${c.id}" aria-label="${esc(c.name)}, ${esc(c.side)}, ${esc(specialtyLabels(c))}, 난이도 ${c.difficulty}/5 공략 보기"><div class="portrait-wrap">${portrait(c)}<span class="card-overlay"></span><span class="role-dot" title="메인 역할: ${esc(c.specialties[0])}">${primarySpecialtyIcon(c)}</span>${state.favorites.has(c.id)?`<span class="mini-star">${icon('star')}</span>`:''}</div><div class="card-info"><span class="card-name">${esc(c.name)}</span><span class="card-specialty">${specialtyTags(c,true)}</span><div class="card-bottom"><span>${esc(c.side)}</span>${difficulty(c.difficulty)}</div></div></button>`;}
function heroCarousel(){
 heroSession??=createCarouselSession(db.characters);
 return `<div class="hero-art hero-carousel" id="hero-carousel" role="region" aria-roledescription="캐러셀" aria-label="장원의 캐릭터" aria-describedby="hero-carousel-hint"><div class="hero-stage-frame"><div class="art-orbit" aria-hidden="true"></div><div class="hero-stage">${carouselItems(heroSession).map(({index,character:c})=>`<button class="art-card" type="button" data-id="${c.id}" data-index="${index}" aria-label="${esc(c.name)} 공략 보기" tabindex="${index===heroSession.index?0:-1}">${portrait(c,index===heroSession.index)}<span>${esc(c.name)}</span></button>`).join('')}</div></div><div class="hero-carousel-footer"><span id="hero-carousel-hint">드래그해서 둘러보기</span><div class="carousel-controls"><button type="button" class="carousel-control" data-carousel="previous" aria-label="이전 캐릭터">${icon('back')}</button><button type="button" class="carousel-control" data-carousel="toggle" aria-label="자동 넘김" aria-pressed="${heroSession.paused!==true}">${icon(heroSession.paused?'play':'pause')}</button><button type="button" class="carousel-control" data-carousel="next" aria-label="다음 캐릭터">${icon('arrow')}</button></div></div><span class="visually-hidden carousel-status" role="status" aria-live="polite" aria-atomic="true"></span></div>`;
}
function explore(){
 const hunters=db.characters.filter(c=>c.side==='감시자').length;
 const survivors=db.characters.filter(c=>c.side==='생존자').length;
 return `<section class="hero"><div><div class="eyebrow">A CLEARER WAY TO PLAY</div><h1>캐릭터 공략과<br><span>대회·랭킹전 통계</span></h1><p>캐릭터별 스킬과 운영법, 상대별 상성과 대응 방법을 확인하세요.</p><div class="hero-actions"><a class="btn primary" href="#characters" data-action="scroll-characters">캐릭터 살펴보기 ${icon('arrow')}</a><a class="btn" href="#v=matchup">상대 대응 찾기 ${icon('swords')}</a></div></div>${heroCarousel()}</section>
 <div class="meta-strip"><span><strong>${db.characters.length}</strong>캐릭터</span><span><strong>${hunters}</strong>감시자</span><span><strong>${survivors}</strong>생존자</span></div>
 <section id="characters" class="scroll-target"><div class="section-heading"><div><h2>캐릭터 도감</h2></div><span class="meta">${hunters} 감시자 · ${survivors} 생존자</span></div><div class="toolbar"><div class="segmented" aria-label="진영 필터">${['전체','감시자','생존자'].map(s=>`<button data-action="side" data-side="${s}" class="${state.side===s&&!state.favoriteOnly?'active':''}" aria-pressed="${state.side===s&&!state.favoriteOnly}">${s}</button>`).join('')}<button data-action="favorites" class="${state.favoriteOnly?'active':''}" aria-pressed="${state.favoriteOnly}">즐겨찾기</button></div><label class="search-box">${icon('search')}<input id="character-search" type="search" placeholder="캐릭터 검색" aria-label="캐릭터 이름 검색" maxlength="120" spellcheck="false" value="${esc(state.search)}" autocomplete="off"></label><select id="character-sort" class="filter-select push-right" aria-label="캐릭터 정렬">${characterSortOptions.map(([v,t])=>`<option value="${v}" ${state.sort===v?'selected':''}>${t}</option>`).join('')}</select></div><p class="search-help">본명·별명·초성·영문 자판 검색 <span class="search-help-secondary">글로벌 서버 출시순</span></p>${specialtyFilters()}<div id="explorer-results"></div></section>
 <div class="quick-links"><a class="quick-link" href="#v=matchup">${icon('swords')}<div><strong>상대별 상성과 대응법</strong><p>대진별 상성과 적용 조건</p></div></a><a class="quick-link" href="#v=bans">${icon('shield')}<div><strong>밴 조합별 대회 기록</strong><p>선택한 생존자 밴 조합의 감시자 출전 기록</p></div></a><a class="quick-link" href="#v=compare">${icon('compare')}<div><strong>캐릭터 비교</strong><p>장단점과 대회·랭킹전 기록 비교</p></div></a></div>`;
}
function updateExplorer(){
 const list=sortCharacters(db.characters.filter(c=>(state.side==='전체'||c.side===state.side)&&(!state.specialty||c.specialties.includes(state.specialty))&&(!state.favoriteOnly||state.favorites.has(c.id))&&matchesCharacter(c,state.search)),state.sort);
 const root=$('#explorer-results');if(!root)return;
 root.innerHTML=`<p class="result-count" role="status">${list.length}명의 캐릭터${state.specialty?' · #'+esc(state.specialty):''}${state.favoriteOnly?' · 저장한 즐겨찾기':''}</p>${favoriteInsight(list)}${list.length?`<div class="character-grid">${list.map(card).join('')}</div>`:`<div class="empty">${icon(state.favoriteOnly?'star':'search')}<h3>${state.favoriteOnly?'아직 저장한 캐릭터가 없습니다.':'검색 결과가 없습니다.'}</h3><p>${state.favoriteOnly?'캐릭터 상세에서 별을 눌러 자주 찾는 캐릭터를 모아 보세요.':'이름이나 필터를 바꿔 다시 찾아보세요.'}</p><button class="btn small" data-action="reset-explore">전체 캐릭터 보기</button></div>`}`;
}
function refreshExplorer(){
 document.querySelectorAll('[data-action="side"], [data-action="favorites"]').forEach(button=>{
  const active=button.dataset.action==='favorites'?state.favoriteOnly:button.dataset.side===state.side&&!state.favoriteOnly;
  button.classList.toggle('active',active);button.setAttribute('aria-pressed',String(active));
 });
 $('.specialty-toolbar').outerHTML=specialtyFilters();
 $('#character-search').value=state.search;
 updateExplorer();
}
async function toggleFavorites(){
 state.favoriteOnly=!state.favoriteOnly;const token=renderToken;
 try{if(state.favoriteOnly)await ensureGuides();}
 catch(error){if(token===renderToken){state.favoriteOnly=false;toast(error.message);}return;}
 if(token===renderToken&&state.view==='explore')refreshExplorer();
}
function matchupSummary(c,item,kind,{label=''}={}){
 const resolved=summaryEvidence(db.matchups,c,item,kind),opponent=byName[item.name];
 if(!resolved||!opponent)return '';
 const {primary:m,contexts}=resolved;
 const variant=e=>`<div class="matchup-summary-context"><div class="tag-row">${chip(situationLabel(e.situation,c.side))}${chip(e.advantage+'의 기회')}${evidenceDetail(e)?chip(situationLabel(evidenceDetail(e),c.side)):''}</div><p>${matchupCopy(e.summary,e)}</p><p class="matchup-condition"><strong>적용 조건</strong> ${matchupCopy(cleanCondition(e.condition),e)}</p></div>`;
 return `<article class="matchup-summary"><div class="matchup-summary-heading">${label?`<strong>${esc(label)}</strong>`:`<button class="mini-character" data-action="character" data-id="${opponent.id}" aria-label="${esc(opponent.name)} 공략 보기">${portrait(opponent)}<span>${esc(opponent.name)}</span></button>`}<span class="tag">${esc(situationLabel(m.situation,c.side))}</span></div><p class="matchup-summary-copy">${matchupCopy(m.summary,m)}</p><details class="matchup-summary-details"><summary>적용 조건${contexts.length?' · 다른 상황 '+contexts.length+'개':''}</summary><p class="matchup-condition">${matchupCopy(cleanCondition(m.condition),m)}</p>${evidenceDetail(m)?`<p class="muted">${esc(situationLabel(evidenceDetail(m),c.side))}</p>`:''}${contexts.map(variant).join('')}</details></article>`;
}
function favoriteInsight(list){
 if(!state.favoriteOnly||!db.matchups)return '';
 return ['감시자','생존자'].map(side=>{
  const mine=list.filter(c=>c.side===side);if(mine.length<2)return '';
  const counts={};
  mine.forEach(c=>c.hard.forEach(item=>{if(byName[item.name]&&summaryEvidence(db.matchups,c,item,'hard')){counts[item.name]??=[];if(!counts[item.name].some(x=>x.c.id===c.id))counts[item.name].push({c,item});}}));
  const overlap=Object.entries(counts).filter(([,entries])=>entries.length>=2).sort((a,b)=>b[1].length-a[1].length).slice(0,5);
  return `<div class="panel section-gap"><h2 class="panel-title">${icon('shield')}즐겨찾기의 공통 주의 상대</h2><p class="muted">저장한 ${mine.length}명의 공통 주의 상대입니다. 적용 상황은 캐릭터마다 다릅니다.</p>${overlap.length?`<div class="matchup-list section-gap">${overlap.map(([name,entries])=>`<article class="panel relation-card">${characterHeading(byName[name])}<h4 class="small-heading">${entries.length}명에게 주의할 상황</h4>${entries.map(({c,item})=>matchupSummary(c,item,'hard',{label:c.name})).join('')}</article>`).join('')}</div>`:'<div class="note section-gap">공통 주의 상대가 없습니다. 정보가 없는 대진의 유불리는 판단하지 않습니다.</div>'}</div>`;
 }).join('');
}
function listPanel(label,items,tone,ic,characterId){return `<div class="panel ${tone}"><h2 class="panel-title">${icon(ic)}${label}</h2><ul class="numbered-list">${items.map((t,i)=>`<li><span class="number" aria-hidden="true">${String(i+1).padStart(2,'0')}</span><span class="numbered-copy">${guide(t,characterId)}</span></li>`).join('')}</ul></div>`;}
function skillHeading(skill){
 const name=esc(skill.name);
 if(!skill.cooldown)return name;
 return name+`<span class="skill-time"> · <span class="skill-time-label">쿨타임&nbsp;</span>${esc(skill.cooldown)}</span>`;
}
function skillPanel(c){
 if(!characterSkills)return '<div class="guide-sheet skill-loading" aria-live="polite">스킬 정보를 불러오는 중입니다.</div>';
 const entries=characterSkills[c.id];
 const byName=new Map(entries.map(entry=>[entry.name,entry]));
 const terms=entries.flatMap(entry=>[...entry.name.split(/\s*·\s*/),...(entry.terms||[])]).join('|');
 const subordinate=new Set(entries.flatMap(entry=>entry.details||[]));
 const skills=entries.filter(entry=>!subordinate.has(entry.name));
 const paragraphs=text=>text.split('\n').map(line=>`<p>${guide(line,c.id)}</p>`).join('');
 const card=skill=>{
  const definitions=(skill.details||[]).map(name=>byName.get(name));
  const notes=definitions.map(term=>`<div><dt>${skillHeading(term)}</dt><dd>${paragraphs(term.tooltip)}</dd></div>`).join('');
  return `<article class="skill-entry"><h3>${skillHeading(skill)}</h3>
   ${paragraphs(skill.tooltip)}
   ${notes?`<dl class="skill-definitions">${notes}</dl>`:''}</article>`;
 };
 return `<section class="guide-sheet skill-sheet" data-skill-terms="${esc(terms)}"><div class="sheet-heading"><h2>${icon('book')}스킬 정보</h2></div><div class="skill-entries">${skills.map(card).join('')}</div></section>`;
}
function characterPage(){
 const c=char(state.character);state.character=c.id;
 const saved=state.favorites.has(c.id);
 const tabs=[['overview','요약'],['skills','스킬'],['matchups','상성'],['tips','유저 상대법'],['stats','통계']];
 let content;
 switch(state.tab){
  case 'skills':content=skillPanel(c);break;
  case 'matchups':content=characterMatchups(c);break;
  case 'tips':content='<div id="matchup-tips"></div>';break;
  case 'stats':content='<div class="skeleton">대회와 랭킹전 통계를 준비하고 있습니다.</div>';break;
  default:content=characterOverview(c)+'<div id="research-highlights"></div>';
 }
 return `<article class="character-detail"><a class="back-link" href="#v=explore">${icon('back')}캐릭터 도감</a>
 <header class="profile-banner">
  <img class="profile-art" src="${esc(c.portrait)}" alt="" aria-hidden="true" decoding="async">
  <div class="profile-portrait">${portrait(c,true)}</div>
  <div class="profile-identity"><div class="profile-faction">${esc(c.side)}</div><h1>${esc(c.name)}</h1><div class="profile-roles">${specialtyTags(c)}</div></div>
  <div class="profile-difficulty"><span>조작 난이도</span>${difficulty(c.difficulty)}</div>
  <p class="profile-intro" aria-label="캐릭터 간편 소개">${guide(c.introduction,c.id)}</p>
  <div class="profile-actions"><button class="btn ${saved?'favorite-on':''}" data-action="favorite" data-id="${c.id}" aria-pressed="${saved}">${icon('star')}<span>${saved?'저장됨':'즐겨찾기'}</span></button><button class="btn" data-action="share" aria-label="${esc(c.name)} 공략 공유">${icon('share')}<span>공유</span></button><button class="btn primary" data-action="own-matchup" data-id="${c.id}">상대 대응${icon('arrow')}</button></div>
 </header>
 <nav class="profile-tabs" aria-label="캐릭터 상세">${tabs.map(([tab,label])=>`<a href="${route({v:'character',c:c.id,tab})}" ${state.tab===tab?'aria-current="page"':''}>${label}</a>`).join('')}</nav>
 <div id="character-content">${content}</div>
 ${c.gamePatchDate?`<div class="profile-reviewed"><span>게임 반영 <time>${esc(c.gamePatchDate)}</time></span></div>`:''}</article>`;
}
function characterHeading(c){return `<div class="character-heading"><button class="character-portrait" data-action="character" data-id="${c.id}" aria-label="${esc(c.name)} 공략 보기">${portrait(c)}</button><div class="character-identity"><h3 class="character-name"><a href="${route({v:'character',c:c.id})}">${esc(c.name)}</a></h3><div class="tag-row">${specialtyTags(c)}</div></div></div>`;}
function synergyDetails(l){
 return `<dl><div><dt>활용법</dt><dd>${guide(l.use,byName[l.character]?.id,byName[l.target]?.id)}</dd></div><div><dt>활용 조건</dt><dd>${guide(l.when,byName[l.character]?.id,byName[l.target]?.id)}</dd></div><div><dt>주의할 점</dt><dd>${guide(l.caution,byName[l.character]?.id,byName[l.target]?.id)}</dd></div></dl>`;
}
const auxiliaryTraits={'비정상':'abnormal','흥분':'excitement','순찰자':'patroller','텔레포트':'teleport','정탐자':'peeper','플래시':'blink','형상 이동':'warp'};
function auxiliaryTraitCard(l){
 const art=auxiliaryTraits[l.target];
 return `<div class="panel relation-card auxiliary-trait-card"><h3 class="panel-title">${art?`<span class="auxiliary-trait-art"><img src="assets/traits/${art}-silhouette.png" alt="" width="48" height="48" loading="lazy"></span>`:''}<span>${esc(l.target)}</span></h3><p>${guide(l.reason,byName[l.character]?.id)}</p></div>`;
}
function survivorSynergyCard(group){
 const entry=l=>`<p class="sy-context">${guide(l.interaction,byName[l.character]?.id,byName[l.target]?.id)}</p><p>${guide(l.reason,byName[l.character]?.id,byName[l.target]?.id)}</p>${synergyDetails(l)}`;
 return `<article class="panel relation-card synergy-card">${characterHeading(group.partner)}<div class="sy-tags">${group.situations.map(s=>chip(situationLabel(s,'생존자'))).join('')}</div>${entry(group.entries[0])}${group.entries.slice(1).map(l=>`<details><summary>${esc(l.character)} 쪽 활용법도 보기</summary>${entry(l)}</details>`).join('')}</article>`;
}
function survivorSynergies(c){
 const groups=synergyGroups(db.links,c.name,byId);
 return `<section class="section-gap" id="survivor-synergies"><div class="heading-inline"><h2>함께하면 좋은 생존자</h2></div><p class="muted">두 캐릭터의 스킬이 맞물리는 연계와 성립 조건을 소개합니다.</p><div class="three-col section-gap">${groups.slice(0,3).map(survivorSynergyCard).join('')||'<p class="muted">구체적인 스킬 연계 근거를 확인한 조합이 없습니다.</p>'}</div>${groups.length>3?`<details class="methodology section-gap"><summary>다른 조합 ${groups.length-3}개 더 보기</summary><div class="three-col section-gap">${groups.slice(3).map(survivorSynergyCard).join('')}</div></details>`:''}</section>`;
}
function characterOverview(c){
 const links=db.links.filter(r=>r.character===c.name).sort((a,b)=>a.order-b.order);
 return `<div class="profile-overview">
  <div class="profile-primary">${playGuide(c)}</div>
  <aside class="profile-build"><div class="panel"><h2 class="panel-title">${icon('spark')}기본 인격</h2>${personaBuild(c)}<p class="muted section-gap">${guide(c.personaReason,c.id)}</p><div class="divider"></div><div class="small-heading">대안 인격</div><p>${guide(c.alternative,c.id)}</p></div><section class="guide-sheet role-sheet"><div class="sheet-heading"><h2>${primarySpecialtyIcon(c)}역할 태그</h2></div><div class="role-copy">${specialtyExplanation(c)}</div></section></aside>
 </div><div class="two-col section-gap">${listPanel('장점',c.strengths,'green','plus',c.id)}${listPanel('단점',c.weaknesses,'warm','info',c.id)}</div>${c.side==='생존자'?survivorSynergies(c):`<section class="section-gap"><div class="heading-inline"><h2>보조 특성 선택</h2></div><div class="three-col">${links.slice(0,3).map(auxiliaryTraitCard).join('')}</div>${links.length>3?`<details class="methodology section-gap"><summary>다른 선택 ${links.length-3}개 더 보기</summary><div class="three-col section-gap">${links.slice(3).map(auxiliaryTraitCard).join('')}</div></details>`:''}</section>`}`;
}
function matchupItem(i){
 const c=byName[i.name];if(!c)return '';
 const [reason,...conditions]=String(i.reason||'').split(/\r?\n조건:\s*/);
 const contexts=contextEvidence(db.matchups,i.evidence);
 return `<article class="panel relation-card">${characterHeading(c)}<p class="relation-copy">${guide(reason,state.character,c.id)}</p>${conditions.length?`<div class="divider"></div><h4 class="small-heading">활용 조건</h4><p class="relation-copy muted">${guide(conditions.join('\n'),state.character,c.id)}</p>`:''}${contexts.map(m=>`<aside class="matchup-context"><h4 class="small-heading">다른 상황에서는</h4><p class="relation-copy">[${esc(m.situation)}] ${matchupCopy(m.summary,m)}</p><p class="relation-copy muted">조건: ${matchupCopy(m.condition,m)}</p></aside>`).join('')}</article>`;
}
function matchupLabel(c,kind){return `상대하기 ${kind==='hard'?'어려운':'쉬운'} ${c.side==='생존자'?'감시자':'생존자'}`;}
function characterMatchups(c){
 const item=m=>({name:c.side==='감시자'?m.survivor:m.hunter,reason:`[${situationLabel(m.situation,c.side)}] ${m.summary}\n조건: ${m.condition}`,evidence:m.id});
 return `<div class="note has-icon">${icon('info')}<span>[${chaseActivity(c.side)}] ${c.side==='생존자'?'직접 쫓기는 상황':'생존자를 쫓는 상황'} · [구출] 의자 구출 · [커버] 동료 보호·풍선 구출 · [운영] 해독·회복·재정비. 표시된 상황과 조건에 따라 유불리가 달라집니다.</span></div><p class="muted small section-gap">상성 검토 ${esc(c.matchupReviewedAt)} · 상황별 분석이며 대진 승률 순위가 아닙니다.</p><div class="two-col section-gap">${['hard','easy'].map(kind=>{
 const all=characterEvidence(db.matchups,c,kind),selected=new Set(c[kind].map(i=>i.evidence)),rest=all.filter(m=>!selected.has(m.id));
 return `<section><div class="heading-inline matchup-section-heading"><h2>${matchupLabel(c,kind)}</h2><span>상황별 ${all.length}건</span></div><div class="matchup-list">${c[kind].map(matchupItem).join('')}${!all.length?'<div class="note">확인된 상성이 없습니다. 통계 탭에서 대회 기록을 볼 수 있습니다.</div>':''}</div>${rest.length?`<details class="methodology section-gap"><summary>다른 상대·상황 ${rest.length}건 더 보기</summary><div class="matchup-list section-gap">${rest.map(m=>matchupItem(item(m))).join('')}</div></details>`:''}</section>`;
 }).join('')}</div>`;
}
function commonFilters(scope){
 const f=scope==='bans'?state.banFilters:state.stats;
 return `<div class="toolbar common-filters"><label class="filter-label">기간<select class="filter-select" data-filter="days" data-scope="${scope}">${[[365,'최근 1년'],[90,'최근 90일'],[30,'최근 30일'],[0,'전체 보유 기록']].map(([v,t])=>`<option value="${v}" ${Number(f.days)===v?'selected':''}>${t}</option>`).join('')}</select></label><label class="filter-label">맵<select class="filter-select" data-filter="map" data-scope="${scope}">${options(db.maps,f.map,'전체 맵')}</select></label><label class="filter-label">대회<select class="filter-select" data-filter="tournament" data-scope="${scope}">${options(['COA','IVL','IJL','IVC','IVT','IVS'],f.tournament,'전체 대회')}</select></label><span class="date-pill push-right">${icon('clock')}기록 최신 ${scope==='bans'?db.meta.observedBanLatest:db.meta.recordLatest}</span></div>`;
}
function resultChart(s){
 if(!s.results)return `<div class="note">확인된 경기 결과가 없습니다.</div>`;
 return `${s.results<50?`<p class="statistics-caption">적은 표본 · 결과 ${num(s.results)}건. 한 건으로도 비율이 크게 달라질 수 있습니다.</p>`:''}<div class="stack-bar" role="img" aria-label="승 ${pct(s.win/s.results)}, 무승부 ${pct(s.draw/s.results)}, 패 ${pct(s.loss/s.results)}"><span class="stack-win" style="width:${s.win/s.results*100}%"></span><span class="stack-draw" style="width:${s.draw/s.results*100}%"></span><span class="stack-loss" style="width:${s.loss/s.results*100}%"></span></div><div class="bar-legend"><span><i class="stack-win"></i>승 ${pct(s.win/s.results)}</span><span><i class="stack-draw"></i>무 ${pct(s.draw/s.results)}</span><span><i class="stack-loss"></i>패 ${pct(s.loss/s.results)}</span></div>`;
}
function statisticsParams(){
 const s=state.statistics;
 const report=state.view==='statistics'?Object.fromEntries(Object.keys(reportDefaults).filter(k=>s[k]!==reportDefaults[k]).map(k=>[k,s[k]])):{rankPeriod:s.rankPeriod};
 return {...report,scope:s.scope,unit:s.unit,seriesPage:s.seriesPage>1?s.seriesPage:'',server:s.server,season:s.season,tier:s.tier,snap:s.snapshot,rs:s.side,sort:s.sort,order:s.direction,q:s.search};}
function syncStatisticsRoute(){
 if(state.view==='matchup'){window.history?.replaceState(null,'',route(currentViewParams()));return;}
 if(!['statistics','compare'].includes(state.view)&&!(state.view==='character'&&state.tab==='stats'))return;
 const p={v:state.view,...statisticsParams(),days:state.stats.days,map:state.stats.map,tour:state.stats.tournament};
 if(state.view==='character'){p.c=state.character;p.tab='stats';}if(state.view==='compare'){p.a=state.a;p.b=state.b;}
 window.history?.replaceState(null,'',route(p));
}
function resetReportPages(){Object.assign(state.statistics,{seriesPage:1,comboPage:'1',proPage:'1'});}
function changeStatFilter(k,value){
 const s=state.statistics;
 if(!Object.hasOwn(reportDefaults,k)&&!['server','season','tier','snapshot','sort'].includes(k))return;
 if(!['comboPage','proPage'].includes(k))resetReportPages();
 s[k]=value;
 if(k==='server'){s.season='';s.rankPeriod='';}
 if(['server','season','tier','rankPeriod'].includes(k))s.snapshot='';
 if(['server','season','tier','rankPeriod','snapshot'].includes(k)){s.baseSnap='';s.rankSpan='';}
 if(k==='sort')s.direction=value==='name'?'asc':'desc';
 if(k==='proSide')s.proCharacter='';
 if(k==='team'&&s.team===s.rival)s.rival='';
 refreshStatistics();
}
function refreshStatistics(){
 const focused=document.activeElement,id=focused?.id,start=focused?.selectionStart,end=focused?.selectionEnd,y=window.scrollY;
 const pending=render(),token=renderToken;
 return pending.then(()=>{if(token!==renderToken)return;syncStatisticsRoute();window.scrollTo(0,y);const input=id?document.getElementById?.(id):null;if(input){input.focus({preventScroll:true});if(typeof start==='number')input.setSelectionRange?.(start,end);}});
}
function tournamentResult(bundle,c){
 const stats=statisticsUI.series.compute(bundle,state.stats,state.statistics.unit);
 const row=stats.rows.find(r=>r.id===c.id);
 return {...row,winRate:row.win===null?null:row.win/100,win:row.wins,draw:row.draws,loss:row.losses,smallSample:row.results>0&&row.results<50};
}
function statsPanel(c,bundle,details=null,detailError=''){
 const s=tournamentResult(bundle,c),relations=tournamentRelations(bundle.rows,c,state.stats);
 const series=statisticsUI.series,summary=series.compute(bundle,state.stats,state.statistics.unit);
 return `${series.controls(state.statistics.unit)}${commonFilters('stats')}${series.heading(summary,state.stats)}${series.card(s)}<div class="stats-grid"><div class="stat-box"><label>출전 횟수</label><strong>${num(s.appearances)}</strong><small>회</small></div><div class="stat-box"><label>팀 승률 · 무승부 포함</label><strong>${s.winRate===null?'—':pct(s.winRate)}</strong></div><div class="stat-box"><label>결과 확인</label><strong>${num(s.results)}</strong><small>${s.smallSample?'적은 표본':'건'}</small></div></div><div class="panel"><div class="chart-heading"><h3>승 · 무 · 패</h3><small>${esc(c.name)} 관점</small></div>${resultChart(s)}<p class="statistics-caption">${num(s.win)}승 · ${num(s.draw)}무 · ${num(s.loss)}패. 결과 미확인 ${num(s.unknown)}건은 비율에서 제외합니다.</p></div>${series.method(summary)}
 <h3 class="section-gap">전·후반별 상세 기록</h3><p class="statistics-caption">같은 진영으로 실제 함께 출전하거나 상대했던 전·후반의 결과입니다. 인격과 개인 기록도 해당 시점의 관측값을 씁니다.</p><div class="two-col section-gap"><section class="panel"><h2 class="panel-title">${icon('swords')}${c.side==='감시자'?'상대 팀에 포함된 생존자':'상대한 감시자'}</h2><p class="statistics-caption">1:1 ${chaseActivity(c.side)} 승률이 아닌 해당 대진의 팀 결과입니다.</p>${relationTable(relations.opponents,'상대')}</section><section class="panel"><h2 class="panel-title">${icon(c.side==='생존자'?'globe':'chart')}${c.side==='생존자'?'함께 출전한 생존자':'맵별 결과'}</h2><p class="statistics-caption">${c.side==='생존자'?'동반 출전 빈도와 팀 결과입니다. 승률 상승 효과를 측정한 값은 아닙니다.':'같은 기간·대회·맵 필터를 적용한 결과입니다.'}</p>${relationTable(c.side==='생존자'?relations.companions:relations.maps,c.side==='생존자'?'동료':'맵')}</section></div>${c.side==='생존자'?`<details class="methodology section-gap"><summary>맵별 출전·결과 보기</summary>${relationTable(relations.maps,'맵')}</details>`:''}${details?observationPanel(c,details):detailError?`<div class="note section-gap">${esc(detailError)} <button class="btn small" data-action="retry">다시 불러오기</button></div>`:''}`;
}
function relationTable(rows,label){
 if(!rows.length)return '<p class="muted">선택한 조건의 기록이 없습니다. 기간·맵·대회를 넓혀 보세요.</p>';
 const table=items=>`<div class="insight-table-wrap" tabindex="0" role="region" aria-label="${esc(label)}별 기록 표 · 가로로 스크롤"><table class="insight-table"><thead><tr><th scope="col">${esc(label)}</th><th scope="col">출전</th><th scope="col">승·무·패</th><th scope="col">팀 승률</th></tr></thead><tbody>${items.map(r=>{const c=byId[r.id];return `<tr><th scope="row">${c?`<a class="insight-character" href="${route({v:'character',c:c.id})}">${portrait(c)}<span>${esc(c.name)}</span></a>`:esc(r.id)}</th><td>${num(r.appearances)}<small>${pct(r.share)}</small></td><td>${r.win}·${r.draw}·${r.loss}<small>결과 ${num(r.results)}</small></td><td>${r.winRate===null?'—':pct(r.winRate)}${r.results>0&&r.results<50?'<small>적은 표본</small>':''}</td></tr>`;}).join('')}</tbody></table></div>`;
 return `${table(rows.slice(0,8))}${rows.length>8?`<details class="insight-more"><summary>나머지 ${rows.length-8}개 기록 보기</summary>${table(rows.slice(8))}</details>`:''}<p class="statistics-caption">출전 수 아래의 비율은 선택한 조건에서 이 캐릭터가 출전한 경기 중 해당 항목의 비중입니다.</p>`;
}
function observationPanel(c,data){
 const o=observedDetails(data.rows,c,state.stats);
 if(!o.appearances)return `<div class="panel section-gap"><h2 class="panel-title">${icon('spark')}인격·개인 기록</h2><p class="muted">선택한 조건에는 상세 중계 기록이 없습니다. 전체 출전 통계와 공개 인격의 수집 범위는 다릅니다.</p></div>`;
 const build=b=>`<div class="observed-build"><div class="observed-talents">${b.talents.map(name=>`<span>${personaTalents[name]?`<img src="assets/persona/${personaTalents[name].id}.png" alt="" width="32" height="32" loading="lazy">`:''}${esc(name)}</span>`).join('')}</div><strong>${pct(b.share)}<small>${num(b.count)}회${b.talents.length<2?' · 1종 기재':''}</small></strong></div>`;
 const metric=(key,label,format)=>{const m=o.metrics[key];return `<div><span>${label}</span><strong>${m.mean===null?'—':format(m.mean)}</strong><small>기록 ${num(m.count)}건</small></div>`;};
 return `<section class="panel section-gap"><div class="heading-inline"><h2 class="panel-title">${icon('spark')}대회에서 선택한 인격</h2><span>기재 ${num(o.talentSamples)} / 상세 ${num(o.appearances)}경기</span></div><p class="statistics-caption">선택한 조건에서 공개된 최종 인격만 집계합니다. 미기재는 미선택과 구분합니다.</p>${o.builds.length?o.builds.slice(0,5).map(build).join(''):'<p class="muted">이 캐릭터의 인격 선택은 원문에 기재되지 않았습니다.</p>'}${o.builds.length>5?`<details class="insight-more"><summary>다른 인격 조합 ${o.builds.length-5}개</summary>${o.builds.slice(5).map(build).join('')}</details>`:''}${c.side==='생존자'?`<h3 class="small-heading section-gap">함께 공개된 개인 기록</h3><div class="observation-metrics">${metric('kite','평균 견제 시간',n=>Math.round(n)+'초')}${metric('decode','평균 해독 진행도',n=>n.toFixed(1)+'%')}${metric('rescues','평균 구출',n=>n.toFixed(2)+'회')}${metric('escaped','개인 탈출률',pct)}</div><p class="statistics-caption">개인 탈출은 원문 탈출 표시와 팀 탈출 수가 일치한 경기만 사용합니다. 100% 해독은 해독기 한 대 분량이며, 역할·선수·경기 길이의 영향을 받습니다.</p>`:''}</section>`;
}
function selectionCard(c,mode,kicker,placeholder='캐릭터 선택'){return `<button class="selection-card" data-action="picker" data-mode="${mode}" aria-label="${esc(kicker)} ${c?esc(c.name):placeholder} 변경">${c?portrait(c):`<span class="placeholder">${icon('plus')}</span>`}<div><p class="kicker">${esc(kicker)}</p><h2>${c?esc(c.name):placeholder}</h2>${c?`<div class="tag-row">${specialtyTags(c)}</div>`:''}</div></button>`;}
function selectionSwap(mode,disabled=false){
 const label=mode==='matchup'?'내 캐릭터와 상대 캐릭터 맞바꾸기':'캐릭터 A와 B 맞바꾸기';
 return `<div class="selection-middle"><button class="icon-btn selection-swap" data-action="swap-selection" data-mode="${mode}" aria-label="${label}" title="${disabled?'두 캐릭터를 선택하면 맞바꿀 수 있습니다.':label}" ${disabled?'disabled':''}>${icon('swap')}</button><span class="selection-swap-label" aria-hidden="true">맞바꾸기</span></div>`;
}
function cleanCondition(t){return String(t||'').replace(/추가 공개 자료 \d+문서: 오른쪽 P:S 및 \[커뮤니티 근거\] 참조\.?/g,'').trim();}
function matchupPage(){
 const own=char(state.own);state.own=own.id;const opp=byId[state.opponent];
 const allEvidence=opp?pairEvidence(db.matchups,own,opp):[],situations=['추격','구출','커버','운영'].filter(s=>allEvidence.some(e=>e.situation.split('·').includes(s)));
 if(state.situation&&!situations.includes(state.situation)&&allEvidence.some(e=>e.situationDetail===state.situation))situations.push(state.situation);
 if(state.situation&&!situations.includes(state.situation))state.situation='';
 const evidence=opp?pairEvidence(db.matchups,own,opp,state.situation):[];
 return `${title('MATCHUP STUDIO','매치업','내 캐릭터와 상대를 선택해 상황별 상성을 확인하세요.')}<div class="selection-board">${selectionCard(own,'own','내 캐릭터')}${selectionSwap('matchup',!opp)}${selectionCard(opp,'opponent','상대 캐릭터','상대 선택')}</div>
 ${!opp?`<div class="empty">${icon('swords')}<h3>상대할 캐릭터를 선택해 주세요.</h3><button class="btn primary" data-action="picker" data-mode="opponent">상대 선택 ${icon('plus')}</button></div>`:
 `<div class="briefing-header"><div><div class="eyebrow">MATCHUP</div><h2>${esc(own.name)} → ${esc(opp.name)}</h2></div><button class="btn small share-btn" data-action="share" aria-label="현재 대진 공유">${icon('share')}<span>공유</span></button></div>
 <section class="section-gap"><div class="section-heading"><div><h2>상황별 상성</h2></div>${situations.length?`<select id="situation-filter" class="filter-select" aria-label="상성 상황 필터">${options(situations,state.situation,'모든 상황',s=>situationLabel(s,own.side))}</select>`:''}</div>${evidence.length?evidence.map(e=>`<article class="evidence-card"><div class="tag-row">${chip(situationLabel(e.situation,own.side))}${chip(e.advantage+'의 기회',e.advantage===own.name?'green':'warm')}${evidenceDetail(e)?chip(situationLabel(evidenceDetail(e),own.side)):''}</div><h3>[${esc(situationLabel(e.situation,own.side))}] ${matchupCopy(e.summary,e)}</h3><p class="matchup-condition"><strong>적용 조건</strong> ${matchupCopy(cleanCondition(e.condition),e)}</p></article>`).join(''):`<div class="empty">${icon('book')}<h3>이 대진에서 확인된 상성 정보가 없습니다.</h3><p>일반 대응은 참고할 수 있지만, 유리·불리한 상성으로 확정하지 않습니다.</p></div>`}</section>
 <details class="matchup-basics section-gap"><summary>기본 스킬·공통 대응 보기</summary><p class="muted">공통 대응법입니다. 대진별 유불리는 위의 적용 조건을 확인하세요.</p><div class="briefing"><article class="brief-card"><div class="brief-step">01 · 먼저 볼 것 ${icon('search')}</div><h3>경계할 핵심 스킬</h3><p>${guide(opp.skill,opp.id)}</p></article><article class="brief-card"><div class="brief-step">02 · 움직이는 방법 ${icon('arrow')}</div><h3>상대에게 대응하기</h3><p>${guide(opp.response,opp.id)}</p></article><article class="brief-card"><div class="brief-step">03 · 남겨 둘 자원 ${icon('clock')}</div><h3>내 스킬을 아낄 때</h3><p>${guide(own.hold,own.id)}</p></article></div> <div class="two-col section-gap"><div class="panel"><h2 class="panel-title">${icon('spark')}상대 대응 팁</h2>${opp.tips.map((t,i)=>`<p class="prose ${i?'section-gap':''}">${guide(t,opp.id)}</p>`).join('')}</div><div class="panel"><h2 class="panel-title">${icon('shield')}내 인격 기준</h2>${personaBuild(own)}<p class="muted section-gap">${guide(own.personaReason,own.id)}</p><div class="divider"></div><p class="muted">기본 인격입니다. 대진·팀 역할·맵·시작 위치에 맞춰 조정하세요.</p></div></div></details>`}`;
}
function miniCharacters(c,kind){const html=c[kind].map(item=>matchupSummary(c,item,kind)).join('');return html?`<div class="matchup-summaries">${html}</div>`:'<p class="muted small">확인된 상성이 없습니다.</p>';}
function compareColumn(c,bundle){
 const s=bundle?tournamentResult(bundle,c):null;
 return `<div class="compare-column"><div class="panel"><div class="compare-header">다루는 난이도</div><div class="compare-stars"><strong>${c.difficulty} <small>/ 5</small></strong>${difficulty(c.difficulty)}</div><p class="muted">${guide(c.difficultyReason,c.id)}</p></div>${statisticsUI.compareCharacter(c,{data:rankedData,settings:state.statistics,tournament:s})}${listPanel('장점',c.strengths,'green','plus',c.id)}${listPanel('단점',c.weaknesses,'warm','info',c.id)}<div class="panel"><h2 class="panel-title">${icon('spark')}기본 인격</h2>${personaBuild(c)}<p class="muted section-gap">${guide(c.personaReason,c.id)}</p></div></div>`;
}
function compareMatchups(c){return `<section class="panel compare-matchups">${characterHeading(c)}<h2 class="panel-title">${matchupLabel(c,'hard')}</h2>${miniCharacters(c,'hard')}<div class="divider"></div><h2 class="panel-title">${matchupLabel(c,'easy')}</h2>${miniCharacters(c,'easy')}<p class="muted small section-gap">상성 검토 ${esc(c.matchupReviewedAt||c.reviewedAt)}. 표시된 상황에 한해 읽고, 적용 조건을 펼쳐 확인하세요.</p></section>`;}
function comparePage(rows){const a=char(state.a),b=char(state.b,'붉은 나비');state.a=a.id;state.b=b.id;return `${title('SIDE BY SIDE','캐릭터 비교','같은 진영의 난이도·장단점·통계를 비교하세요.')}<div class="selection-board">${selectionCard(a,'compare-a','캐릭터 A')}${selectionSwap('compare')}${selectionCard(b,'compare-b','캐릭터 B')}</div>${statisticsUI.scopeSwitch(state.statistics.scope)}${state.statistics.scope!=='ranked'?statisticsUI.series.controls(state.statistics.unit)+commonFilters('compare')+statisticsUI.series.heading(statisticsUI.series.compute(rows,state.stats,state.statistics.unit),state.stats):''}${state.statistics.scope!=='tournament'?statisticsUI.rankFilters(rankedData,state.statistics):''}<div class="note">대회와 랭킹전은 각각의 집계 조건으로 비교합니다. 승률에는 실력·조합·맵·밴픽의 영향이 포함됩니다.${rankedError?' '+esc(rankedError):''}</div><div class="compare-grid section-gap">${compareColumn(a,rows)}${compareColumn(b,rows)}</div><section class="section-gap"><div class="section-heading"><div><h2>상황별 상성 비교</h2></div></div><div class="compare-matchup-grid">${compareMatchups(a)}${compareMatchups(b)}</div></section>`;}
function statisticsSections(active){return `<nav class="statistics-sections" aria-label="통계 메뉴"><a href="#v=statistics" ${active==='characters'?'aria-current="page"':''}>캐릭터 통계</a><a href="#v=bans" ${active==='bans'?'aria-current="page"':''}>밴 조합 기록</a></nav>`;}
function banPage(bundle){
 const unit=state.banUnit,half=unit==='half',label=half?'전·후반':unit==='set'?'세트':'매치';
 const selected=[...state.bans,...state.hunterBans].some(Boolean);
 const view=statisticsUI.series;
 const r=view.draftRecords(bundle,unit,state.banFilters,state.bans,state.hunterBans);
 const visible=r.hits.filter(x=>!state.banRecordHunter||x.ids.has(state.banRecordHunter)).map(x=>x.record);
 const page=banRecordPage(visible,state.banPage);
 state.banPage=page.page;
 const slot=(id,i)=>{
  const c=byId[id];
  return `<div class="ban-slot"><button data-action="picker" data-mode="ban-${i}" aria-label="생존자 밴 ${i+1} ${c?esc(c.name):'선택'}"><span class="label">생존자 밴 ${i+1}</span>${c?portrait(c):`<span class="slot-empty">${icon('plus')}</span>`}<strong>${c?esc(c.name):'생존자 선택'}</strong></button>${c?`<button class="remove" data-action="remove-ban" data-index="${i}" aria-label="밴 ${i+1} ${esc(c.name)} 선택 해제">${icon('close')}<span>해제</span></button>`:''}</div>`;
 };
 const hunterSelect=(id,i)=>`<label class="filter-label">감시자 밴 ${i+1}<select class="filter-select" data-scope="bans" data-filter="hunterBan-${i}"><option value="">선택 안 함</option>${db.characters.filter(c=>c.side==='감시자'&&(!state.hunterBans.includes(c.id)||c.id===id)).map(c=>`<option value="${c.id}" ${c.id===id?'selected':''}>${esc(c.name)}</option>`).join('')}</select></label>`;
 const names=ids=>ids?ids.map(id=>esc(byId[id].name)).join(' · ')||'밴 기회 없음':'미확인';
 const rowList=half?page.rows.map(row=>`<li><div><strong>${esc(byId[row[2]].name)}</strong><span>${esc(row[0])} · ${esc(row[4])} · ${esc(row[1])}</span></div><div><p><span class="muted">생존자 밴</span> ${names(row[3])}</p><p><span class="muted">감시자 밴</span> ${names(row[5])}</p></div></li>`).join(''):'';
 return `${statisticsSections('bans')}${title('TOURNAMENT RECORDS','밴 조합별 대회 기록','양 팀의 전체 밴픽을 확인하세요. 같은 밴픽에서 제외된 생존자와 감시자를 함께 검색할 수 있습니다.')}
 <div class="ban-slots">${state.bans.map(slot).join('')}</div>
 <div class="toolbar section-gap hunter-ban-select">${state.hunterBans.map(hunterSelect).join('')}</div>
 <p class="statistics-caption">생존자는 최대 7명, 감시자는 최대 3명까지 선택할 수 있습니다. 선밴과 이후 밴을 모두 포함합니다.</p>
 ${view.controls(unit)}${commonFilters('bans')}
 <details><summary>조회에서 제외할 감시자</summary><div class="toolbar section-gap">${[0,1].map(i=>`<label class="filter-label">제외 감시자 ${i+1}<select class="filter-select" data-filter="excluded-${i}" data-scope="bans">${options(db.characters.filter(c=>c.side==='감시자').map(c=>c.name),byId[state.banFilters.excluded[i]]?.name,'없음')}</select></label>`).join('')}</div></details>
 <section class="section-gap" aria-label="밴 조합 조회 결과"><div class="heading-inline"><h2>${selected?'함께 관측된 감시자':'전체 밴 기록'}</h2><button class="btn small share-btn" data-action="share" aria-label="밴 조합 기록 공유">${icon('share')}<span>공유</span></button></div>
 <p class="ban-result-summary" role="status">${label} <strong>${num(r.base)}건</strong> 중 일치 <strong>${num(r.matched)}건</strong></p>
 ${r.matched&&selected?`<p class="statistics-caption">해당 밴 조합에서 실제로 출전한 감시자입니다. 한 ${label}에 여러 감시자가 일치할 수 있습니다.</p><div class="ban-observations">${r.groups.map(x=>`<article class="ban-observation"><button class="mini-character" data-action="character" data-id="${x.id}">${portrait(byId[x.id])}<span>${esc(byId[x.id].name)}</span></button><div class="ban-observation-count"><strong>${num(x.count)}건</strong><span>일치 기록의 ${pct(x.share)}</span></div><button class="btn small" data-action="ban-records" data-id="${x.id}" aria-label="${esc(byId[x.id].name)}의 일치 기록 보기">기록 보기</button></article>`).join('')}</div>`:''}
 ${!r.matched?'<div class="empty"><h3>일치하는 대회 기록이 없습니다.</h3><p>선택한 밴을 줄이거나 기간·맵·대회 조건을 넓혀 보세요.</p></div>':''}</section>
 ${r.matched?`<section class="panel section-gap ban-records" id="ban-records"><div class="section-heading"><h2>일치 경기 목록</h2><label class="filter-label">출전 감시자<select id="ban-record-hunter" class="filter-select"><option value="">전체 감시자</option>${r.groups.map(x=>`<option value="${x.id}" ${state.banRecordHunter===x.id?'selected':''}>${esc(byId[x.id].name)} · ${num(x.count)}건</option>`).join('')}</select></label></div>
 ${!visible.length?'<p class="muted">출전 감시자를 전체로 변경해 주세요.</p>':half?`<ol class="ban-record-list" start="${(page.page-1)*20+1}">${rowList}</ol><div class="ban-pagination"><button class="btn small" data-action="ban-page" data-page="${page.page-1}" ${page.page===1?'disabled':''}>이전</button><span role="status">${page.page} / ${page.pages} · ${num(page.total)}건</span><button class="btn small" data-action="ban-page" data-page="${page.page+1}" ${page.page===page.pages?'disabled':''}>다음</button></div>`:view.directory(bundle,visible,unit,state.statistics.seriesPage)}</section>`:''}`;
}
function refreshBanRecords({focusRecords=false}={}){
 const active=document.activeElement,scrollY=window.scrollY;
 const focus=active?.dataset?.scope==='bans'?`[data-filter="${active.dataset.filter}"][data-scope="bans"]`:'';
 const hash=route(currentViewParams());window.history.replaceState(null,'',hash);
 const pending=render(),token=renderToken;
 return pending.then(()=>{
  if(token!==renderToken||state.view!=='bans')return;
  if(focusRecords){$('#ban-records')?.scrollIntoView({block:'start',behavior:'instant'});$('#ban-record-hunter')?.focus({preventScroll:true});}
  else{window.scrollTo({top:scrollY,behavior:'instant'});if(focus)$(focus)?.focus({preventScroll:true});}
 });
}
function loadError(e){return `<div class="empty">${icon('info')}<h3>자료를 불러오지 못했습니다.</h3><p>${esc(e.message)} 연결 상태를 확인하고 다시 시도하세요.</p><button class="btn primary" data-action="retry">다시 시도</button></div>`;}
async function render({scroll=false}={}){
 clearTimeout(statisticsSearchTimer);
 disposeView();disposeView=()=>{};
 const token=++renderToken;header();if(scroll)window.scrollTo({top:0,behavior:'instant'});
 document.title=`${state.view==='character'?char(state.character).name:({explore:'캐릭터 도감',matchup:'매치업',compare:'캐릭터 비교',bans:'밴 조합 기록',statistics:'통계',feedback:'피드백',recovery:'로그인',patchnotes:'MANOR 업데이트',laboratory:'연구실',arcade:'아케이드'}[state.view])} · MANOR`;
 $('#main').innerHTML='<div class="shell"><div class="page" id="page-body"></div></div>';const body=$('#page-body');
 const feature=({feedback:'feedback',laboratory:'laboratory',recovery:'recovery',arcade:'arcade'}[state.view])||(state.view==='character'?(state.tab==='tips'?'tips':state.tab==='overview'?'highlights':''):state.view==='matchup'&&state.opponent?'tips':'');
 const needsGuides=['character','matchup','compare'].includes(state.view)||(state.view==='explore'&&state.favoriteOnly);
 const needsStatistics=(state.view==='matchup'&&state.opponent)||state.view==='bans'||state.view==='statistics'||state.view==='compare'||state.view==='character'&&state.tab==='stats';
 let featureModule;
 if(feature||(needsGuides&&!db.matchups)||(needsStatistics&&!statisticsUI)){
  body.innerHTML='<div class="loading-screen"><span class="loading-orbit" aria-hidden="true"></span><p>화면을 준비하고 있습니다.</p></div>';
  try{[featureModule]=await Promise.all([feature?loadFeature(feature):null,needsGuides?ensureGuides():null,needsStatistics?prepareStatistics():null]);}
  catch(error){if(token===renderToken)body.innerHTML=loadError(error);return;}
  if(token!==renderToken)return;
 }
 const {mountFeedback,mountSynergy,mountRecoveryPage,mountResearchHighlights,mountMatchupTips}=featureModule||{};
 if(state.view==='explore'){body.innerHTML=explore();updateExplorer();disposeView=mountHeroCarousel($('#hero-carousel'),heroSession,{onSelect:id=>navigate({v:'character',c:id}),icon});}
 else if(state.view==='character'){
  const character=char(state.character);
  body.innerHTML=characterPage();
  if(!characterSkills&&state.tab==='skills'){
   const placeholder=$('.skill-loading');
   loadCharacterSkills().then(data=>{
    characterSkills=data;
    if(token===renderToken)placeholder.outerHTML=skillPanel(character);
   }).catch(error=>{if(token===renderToken)placeholder.innerHTML=loadError(error);});
  }
  if(state.tab==='overview'){const highlights=$('#research-highlights');disposeView=mountResearchHighlights(highlights,{characterId:state.character,characters:byId});}if(state.tab==='tips')disposeView=mountMatchupTips($('#matchup-tips'),{characters:byId,ownId:state.character});if(state.tab==='stats'){
  const [t,r,d]=await Promise.allSettled([state.statistics.scope==='ranked'?Promise.resolve(null):loadTournament(),state.statistics.scope==='tournament'?Promise.resolve(null):loadRanked(),state.statistics.scope==='ranked'?Promise.resolve(null):loadDetails()]);if(token!==renderToken)return;
  rankedData=r.status==='fulfilled'?r.value:null;rankedError=r.status==='rejected'?r.reason.message:'';
  $('#character-content').innerHTML=statisticsUI.character(char(state.character),{data:r.status==='fulfilled'?r.value:null,settings:state.statistics,tournamentHTML:state.statistics.scope==='ranked'?'':t.status==='fulfilled'?statsPanel(char(state.character),t.value,d.status==='fulfilled'?d.value:null,d.status==='rejected'?d.reason.message:''):loadError(t.reason),rankError:rankedError});
 }}
 else if(state.view==='statistics'){
  body.innerHTML='<div class="loading-screen"><span class="loading-orbit" aria-hidden="true"></span><p>대회·랭킹전 통계를 불러오고 있습니다.</p></div>';
  const wantPlayers=state.statistics.scope!=='ranked'&&state.statistics.tourMode==='players';
  const [t,r,players]=await Promise.allSettled([state.statistics.scope==='ranked'?null:loadTournament(),state.statistics.scope==='tournament'?loadRankedIndex():loadRanked(),wantPlayers?loadPlayers():null]);if(token!==renderToken)return;
  if(t.status==='fulfilled'&&t.value){
   const s=state.statistics;
   if(s.tourYear&&!t.value.rows.some(r=>r[0].startsWith(s.tourYear+'-')))s.tourYear='';
   for(const k of ['team','rival'])if(s[k]&&!t.value.index.series.some(g=>g[0]===s[k]||g[1]===s[k]))s[k]='';
  }
  if(t.status==='fulfilled'&&t.value&&players.status==='fulfilled'&&players.value?.rows.length===t.value.rows.length)t.value.players=players.value;
  body.innerHTML=statisticsSections('characters')+statisticsUI.page({data:r.status==='fulfilled'?r.value:null,bundle:t.status==='fulfilled'?t.value:null,settings:state.statistics,tournamentFilters:state.stats,summary:db.meta,errors:{tournament:t.status==='rejected'?t.reason.message:'',ranked:r.status==='rejected'?r.reason.message:''}});
 }
 else if(state.view==='matchup'){
  body.innerHTML=matchupPage();
  const own=char(state.own),opp=byId[state.opponent];
  if(opp){
   body.innerHTML+='<div id="matchup-tips"></div><section class="panel section-gap" id="pair-observations"><p class="muted">두 캐릭터가 만난 대회 기록을 불러오고 있습니다.</p></section>';
   disposeView=mountMatchupTips($('#matchup-tips'),{characters:byId,ownId:own.id,opponentId:opp.id});
   try{
    const unit=state.statistics.unit,series=statisticsUI.series;
    const bundle=unit==='half'?{rows:await loadMatches()}:await loadTournament(unit);
    if(token!==renderToken)return;
    const s=unit==='half'?statsFor(bundle.rows,own,{...state.stats,opponent:opp.id}):series.encounters(bundle,state.stats,unit,own,opp);
    $('#pair-observations').innerHTML=`<h2 class="panel-title">${icon('chart')}대회에서 만난 두 캐릭터</h2>${series.controls(unit)}${commonFilters('matchup')}<p class="statistics-caption">${unit==='half'?'전·후반별로 두 캐릭터가 실제 상대했던 기록을 셉니다.':'두 캐릭터가 실제로 상대했던 '+(unit==='match'?'매치':'세트')+'에서 같은 팀의 대결은 한 번만 세고, 그 팀의 '+(unit==='match'?'매치':'세트')+' 결과를 반영합니다.'}</p><p class="muted">${esc(own.name)} 관점 · 대결 ${num(s.appearances)}회 · 결과 ${num(s.results)}건</p>${resultChart(s)}<p class="statistics-caption">${num(s.win)}승 · ${num(s.draw)}무 · ${num(s.loss)}패. 해당 팀의 결과이며, 개인 ${chaseActivity(own.side)} 승률이나 위 상성 설명의 검증 점수가 아닙니다.</p>`;
   }catch(e){if(token===renderToken)$('#pair-observations').innerHTML=loadError(e);}
  }
 }
 else if(state.view==='arcade'){
  disposeView=featureModule.mountArcade(body);
 }
 else if(state.view==='laboratory'){
  body.innerHTML=title('MANOR LABORATORY','연구실','생존자 조합과 인격, 게임 속 전략을 함께 연구하는 공간입니다.')+'<div id="synergy-board"></div>';
  disposeView=mountSynergy($('#synergy-board'),{characters:byId,ownId:state.researchCharacter,partnerId:state.synergyPartner,postId:state.feedbackPost,initialMine:state.synergyMine,initialTopic:state.researchTopic,initialSituation:state.researchSituation,initialQuery:state.researchQuery,initialSort:state.researchSort,navigate:(post,filters)=>navigate({v:'laboratory',...(filters.character?{c:filters.character}:{}),...(filters.partner?{partner:filters.partner}:{}),...(filters.topic?{topic:filters.topic}:{}),...(post?{post}:{}),...(filters.mine?{mine:'1'}:{}),...(filters.situation?{situation:filters.situation}:{}),...(filters.q?{q:filters.q}:{}),...(filters.sort==='discussed'?{sort:filters.sort}:{})})});
 }
 else if(state.view==='recovery'){disposeView=mountRecoveryPage(body);}
 else if(state.view==='patchnotes')body.innerHTML=releaseNotesPage(releaseLog,releaseFilters,{icon});
 else if(state.view==='feedback'){disposeView=mountFeedback(body,{characters:byId,postId:state.feedbackPost,focusComment:state.feedbackComment,navigate:(id,comment)=>navigate({v:'feedback',...(id?{post:id}:{}),...(id&&comment?{comment:'1'}:{})})});}
 else{
  const view=state.view;
  body.innerHTML='<div class="loading-screen"><span class="loading-orbit" aria-hidden="true"></span><p>조건에 맞는 기록을 준비하고 있습니다.</p></div>';
  try{
   const [records,ranked]=await Promise.allSettled([view==='bans'?loadTournament(state.banUnit):state.statistics.scope==='ranked'?Promise.resolve(null):loadTournament(),view==='compare'&&state.statistics.scope!=='tournament'?loadRanked():Promise.resolve(null)]);
   if(token!==renderToken)return;
   if(records.status==='rejected')throw records.reason;
   if(view==='compare'){rankedData=ranked.status==='fulfilled'?ranked.value:null;rankedError=ranked.status==='rejected'?ranked.reason.message:'';}
   body.innerHTML=view==='bans'?banPage(records.value):comparePage(records.value);
  }catch(error){if(token===renderToken)body.innerHTML=loadError(error);}
 }
}
function openPicker(mode='jump'){
 let side='',excluded=[],heading='캐릭터 빠른 검색';
 if(mode==='opponent'){side=char(state.own).side==='감시자'?'생존자':'감시자';heading='상대 캐릭터 선택';}
 if(mode==='own')heading='내 캐릭터 선택';
 if(mode==='compare-a')heading='캐릭터 A 선택';
 if(mode==='compare-b'){heading='캐릭터 B 선택';side=char(state.a).side;excluded=[state.a];}
 if(mode.startsWith('ban-')){side='생존자';const idx=Number(mode.split('-')[1]);excluded=state.bans.filter((x,i)=>x&&i!==idx);heading=`생존자 밴 ${idx+1}`;}
 pickerContext={mode,side,excluded,sort:'release'};$('#picker').innerHTML=`<div class="dialog-head"><div class="dialog-title"><h2>${heading}</h2><button class="icon-btn" data-action="close-dialog" data-dialog="picker" aria-label="선택 창 닫기">${icon('close')}</button></div><div class="picker-toolbar"><label class="search-box">${icon('search')}<input id="picker-search" type="search" aria-label="캐릭터 이름 검색" placeholder="캐릭터 검색" autocomplete="off" maxlength="120" spellcheck="false"></label><label class="picker-sort"><select id="picker-sort" class="filter-select" aria-label="검색 결과 정렬">${characterSortOptions.map(([value,label])=>`<option value="${value}">${label}</option>`).join('')}</select></label></div><p class="search-help">초성·영문 자판 검색 · 글로벌 서버 출시순</p></div><div class="dialog-body"><div id="picker-results"></div></div>`;updatePicker('');$('#picker').showModal();$('#picker-search').focus();
}
function updatePicker(q){const list=sortCharacters(db.characters.filter(c=>(!pickerContext.side||c.side===pickerContext.side)&&!pickerContext.excluded.includes(c.id)&&matchesCharacter(c,q)),pickerContext.sort);$('#picker-results').innerHTML=`<p class="result-count" role="status" aria-live="polite">${list.length}명${pickerContext.side?' · '+pickerContext.side:''}</p><div class="picker-grid">${list.map(c=>`<button class="pick-option" data-action="pick" data-id="${c.id}">${portrait(c)}<span>${esc(c.name)}</span></button>`).join('')}</div>${!list.length?'<div class="empty"><p>일치하는 캐릭터가 없습니다.</p></div>':''}`;}
function selectCharacter(id){
 const m=pickerContext.mode;$('#picker').close();
 if(m==='jump'){navigate({v:'character',c:id});return;}
 if(m==='own'){state.own=id;if(byId[state.opponent]?.side===byId[id].side)state.opponent='';state.situation='';navigate({v:'matchup',own:id,...(state.opponent?{opp:state.opponent}:{})});return;}
 if(m==='opponent'){state.opponent=id;state.situation='';navigate({v:'matchup',own:state.own,opp:id});return;}
 if(m==='compare-a'){state.a=id;if(byId[state.b]?.side!==byId[id].side||state.b===id)state.b=db.characters.find(c=>c.side===byId[id].side&&c.id!==id).id;navigate({v:'compare',a:id,b:state.b});return;}
 if(m==='compare-b'){state.b=id;navigate({v:'compare',a:state.a,b:id});return;}
 if(m.startsWith('ban-')){state.bans[Number(m.split('-')[1])]=id;state.banPage=1;state.statistics.seriesPage=1;state.banRecordHunter='';navigate(currentViewParams());}
}
function currentViewParams(){
 const p={v:state.view};if(state.view==='character'){p.c=state.character;p.tab=state.tab;}if(state.view==='matchup'){p.own=state.own;if(state.opponent)p.opp=state.opponent;}if(state.view==='compare'){p.a=state.a;p.b=state.b;}if(state.view==='bans'){p.bans=state.bans.join(',');p.hb=state.hunterBans.join(',');if(state.banPage>1)p.page=state.banPage;if(state.banRecordHunter)p.recordHunter=state.banRecordHunter;}
 if(['bans','compare'].includes(state.view)||(state.view==='character'&&state.tab==='stats')){const f=state.view==='bans'?state.banFilters:state.stats;p.days=f.days;p.map=f.map;p.tour=f.tournament;if(state.view==='bans'){p.ex=f.excluded.filter(Boolean).join(',');p.unit=state.banUnit;if(state.statistics.seriesPage>1)p.seriesPage=state.statistics.seriesPage;}}
 if(state.view==='statistics'){p.days=state.stats.days;p.map=state.stats.map;p.tour=state.stats.tournament;}
 if(['statistics','compare'].includes(state.view)||(state.view==='character'&&state.tab==='stats'))Object.assign(p,statisticsParams());
 if(state.view==='matchup')Object.assign(p,{situation:state.situation,unit:state.statistics.unit,days:state.stats.days,map:state.stats.map,tour:state.stats.tournament});
 return p;
}
async function share(){
 const p=currentViewParams();
 const url=location.origin+location.pathname+route(p);
 if(typeof navigator.share==='function'){
  try{await navigator.share({title:document.title,url});return;}
  catch(error){if(error?.name==='AbortError'||error?.name==='InvalidStateError')return;}
 }
 try{await navigator.clipboard.writeText(url);toast('공유 링크를 복사했습니다.');}
 catch{$('#share-dialog').innerHTML=`<div class="dialog-head"><div class="dialog-title"><h2>공유</h2><button class="icon-btn" data-action="close-dialog" data-dialog="share-dialog" aria-label="공유 창 닫기">${icon('close')}</button></div></div><div class="dialog-body"><p>공유할 링크를 길게 누르거나 선택해 복사하세요.</p><input class="share-link-input" aria-label="공유 링크" value="${esc(url)}" readonly></div>`;$('#share-dialog').showModal();$('#share-dialog input').focus();$('#share-dialog input').select();}
}
function openThemePicker(){
 const dialog=$('#theme-picker');
 dialog.innerHTML=`<div class="dialog-head"><div class="dialog-title"><h2 id="theme-title">${icon('palette')}컬러 테마</h2><button class="icon-btn" data-action="close-dialog" data-dialog="theme-picker" aria-label="테마 선택 창 닫기">${icon('close')}</button></div></div><div class="theme-options" role="radiogroup" aria-label="컬러 테마 선택">${themeOptions(state.theme,icon('check'))}</div><div class="seasonal-motion-settings"><label class="seasonal-motion-label"><span>크리스마스 애니메이션<small data-seasonal-motion-status>눈 내림 · 전구 반짝임 · 오너먼트 움직임</small></span><input type="checkbox" role="switch" name="seasonal-motion" checked></label></div><p class="theme-status" id="theme-status" role="status">${resolveTheme(state.theme).name} 테마 사용 중 · ${preferenceSync?.message()||'선택한 테마는 자동으로 저장됩니다.'}</p>`;
 seasonalEffects?.refresh();
 dialog.showModal();
 dialog.querySelector('input[name="color-theme"]:checked')?.focus();
}
function selectColorTheme(id){
 if(!colorThemes.some(theme=>theme.id===id))return;
 preferenceSync?.prepare();
 const {theme,saved}=applyTheme(id,{document,storage:themeStorage});
 state.theme=theme.id;header();
 if(saved)preferenceSync?.themeChanged(id);
 $('#theme-status').textContent=theme.name+' 테마 사용 중 · '+(saved?'다음 방문에도 유지됩니다.':'브라우저에서 저장을 허용하지 않아 이번 방문에만 적용됩니다.');
 if(saved&&preferenceSync)updatePreferenceStatus(preferenceSync.message());
}
function updatePreferenceStatus(message){
 const status=document.querySelector('#theme-status');
 if(status)status.textContent=resolveTheme(state.theme).name+' 테마 사용 중 · '+message;
}
function applyPreferences(value){
 if(value.theme&&value.theme!==state.theme){
  state.theme=applyTheme(value.theme,{document,remember:false}).theme.id;
  if(navigationController)header();
  document.querySelectorAll('input[name="color-theme"]').forEach(input=>{input.checked=input.value===state.theme;});
 }
 const favorites=new Set(value.favorites);
 if(favorites.size!==state.favorites.size||[...favorites].some(id=>!state.favorites.has(id))){state.favorites=favorites;refreshFavoriteDisplay();}
}
async function swapSelections(mode){
 if(mode!==state.view||!['matchup','compare'].includes(mode))return;
 const matchup=mode==='matchup',left=byId[matchup?state.own:state.a],right=byId[matchup?state.opponent:state.b];
 if(!left||!right||left.id===right.id||(matchup?left.side===right.side:left.side!==right.side))return;
 const params=currentViewParams(),scrollY=window.scrollY;
 if(matchup){params.own=right.id;params.opp=left.id;}else{params.a=right.id;params.b=left.id;}
 const next=route(params);
 // Keep the selection board in place; history and shared URLs retain the new order and filters.
 window.history.pushState(null,'',next);readRoute();
 await render();
 if(location.hash!==next)return;
 window.scrollTo({top:scrollY,behavior:'instant'});
 $('[data-action="swap-selection"]')?.focus({preventScroll:true});
 toast(`${right.name} · ${left.name} 순서로 맞바꿨습니다.`);
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]');if(!b||!db)return;const a=b.dataset.action;
 if(a==='scroll-characters'){e.preventDefault();$('#characters')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'});return;}
 if(a==='character')navigate({v:'character',c:b.dataset.id});
 if(a==='theme')openThemePicker();
 if(a==='latest-update')openLatestRelease(releaseLog);
 if(a==='side'){state.side=b.dataset.side;state.favoriteOnly=false;if(!availableSpecialties().includes(state.specialty))state.specialty='';refreshExplorer();}
 if(a==='specialty'){state.specialty=availableSpecialties().includes(b.dataset.specialty)?b.dataset.specialty:'';document.querySelectorAll('[data-action="specialty"]').forEach(el=>{const active=el.dataset.specialty===state.specialty;el.classList.toggle('active',active);el.setAttribute('aria-pressed',String(active));});updateExplorer();}
 if(a==='favorites')toggleFavorites();
 if(a==='reset-explore'){state.side='전체';state.specialty='';state.favoriteOnly=false;state.search='';refreshExplorer();}
 if(a==='favorite')return setFavorite(b);
 if(a==='own-matchup'){state.own=b.dataset.id;state.opponent='';state.situation='';navigate({v:'matchup',own:state.own});}
 if(a==='picker')openPicker(b.dataset.mode);
 if(a==='swap-selection')swapSelections(b.dataset.mode);
 if(a==='pick')selectCharacter(b.dataset.id);
 if(a==='close-dialog')$('#'+b.dataset.dialog).close();
 if(a==='share')share();
 if(a==='remove-ban'){state.bans[Number(b.dataset.index)]='';state.banPage=1;state.statistics.seriesPage=1;state.banRecordHunter='';navigate(currentViewParams());}
 if(a==='report-mode'&&['rankMode','tourMode'].includes(b.dataset.key)){
  const key=b.dataset.key;
  state.statistics[key]=b.dataset.value;resetReportPages();
  if(state.statistics.scope==='all')state.statistics.scope=key==='rankMode'?'ranked':'tournament';
  const section=key==='rankMode'?'#ranked-title':'#tournament-title';
  const change=refreshStatistics(),token=renderToken;
  change.then(()=>{if(token===renderToken)$(section)?.closest?.('section')?.scrollIntoView({block:'start',behavior:'instant'});});
 }
 if(a==='report-results'){
  const section=b.closest('.statistics-section');
  const target=section?.querySelector('.stat-figure,#pro-results,#lineup-results,.statistics-table-wrap,.statistics-empty,.note.warm');
  if(target){if(!target.hasAttribute('tabindex'))target.setAttribute('tabindex','-1');target.focus({preventScroll:true});target.scrollIntoView({block:'start'});}
 }
 if(a==='rank-track'){
  Object.assign(state.statistics,{rankMode:'trend',tracked:b.dataset.id,rankSpan:''});
  refreshStatistics().then(()=>$('.stat-figure')?.scrollIntoView({block:'center',behavior:'instant'}));
 }
 if(a==='team-record'){
  state.statistics.team=b.dataset.value;state.statistics.proPage='1';state.statistics.seriesPage=1;
  refreshStatistics().then(()=>$('#pro-results')?.scrollIntoView({block:'start',behavior:'instant'}));
 }
 if(a==='combo-page'||a==='pro-page'){
  const combo=a==='combo-page';state.statistics[combo?'comboPage':'proPage']=b.dataset.page;
  const change=refreshStatistics(),token=renderToken;
  change.then(()=>{if(token===renderToken)$(combo?'#lineup-results':'#pro-results')?.scrollIntoView({block:'start',behavior:'instant'});});
 }
 if(a==='see-series')$('#series-records')?.scrollIntoView({block:'start'});
 if(a==='series-page'){
  state.statistics.seriesPage=Math.max(1,Number(b.dataset.page)||1);
  const change=state.view==='bans'?refreshBanRecords():refreshStatistics();
  const token=renderToken;change.then(()=>{if(token===renderToken)$('#series-records')?.scrollIntoView({block:'start',behavior:'instant'});});
 }
 if(a==='tour-unit'&&['match','set','half'].includes(b.dataset.value)){
  resetReportPages();
  if(state.view==='bans'){state.banUnit=b.dataset.value;state.banPage=1;state.statistics.seriesPage=1;state.banRecordHunter='';refreshBanRecords();}
  else{state.statistics.unit=b.dataset.value;refreshStatistics();}
 }
 if(a==='statistics-scope'&&['all','tournament','ranked'].includes(b.dataset.value)){state.statistics.scope=b.dataset.value;refreshStatistics();}
 if(a==='statistics-side'&&['생존자','감시자'].includes(b.dataset.value)){state.statistics.side=b.dataset.value;refreshStatistics();}
 if(a==='statistics-sort'){const v=b.dataset.value;if(['pick','win','draw','loss','ban','appearances','name'].includes(v)){state.statistics.direction=state.statistics.sort===v&&state.statistics.direction==='desc'?'asc':'desc';state.statistics.sort=v;refreshStatistics();}}
 if(a==='ban-records'){state.banRecordHunter=b.dataset.id;state.banPage=1;state.statistics.seriesPage=1;refreshBanRecords({focusRecords:true});}
 if(a==='ban-page'){state.banPage=Number(b.dataset.page);refreshBanRecords({focusRecords:true});}
 if(a==='retry')render();
});
document.addEventListener('input',e=>{if(!db)return;if(e.target.id==='release-search'){releaseFilters.query=e.target.value;updateReleaseNotes();}if(e.target.id==='pro-search'){state.statistics.proQuery=e.target.value;resetReportPages();clearTimeout(statisticsSearchTimer);statisticsSearchTimer=setTimeout(refreshStatistics,220);}
 if(e.target.id==='statistics-search'){state.statistics.search=e.target.value;clearTimeout(statisticsSearchTimer);statisticsSearchTimer=setTimeout(refreshStatistics,220);}if(e.target.id==='character-search'){state.search=e.target.value;updateExplorer();}if(e.target.id==='picker-search')updatePicker(e.target.value);});
document.addEventListener('change',e=>{if(!db)return;const el=e.target;if(el.id==='ban-record-hunter'){state.banRecordHunter=el.value;state.banPage=1;state.statistics.seriesPage=1;refreshBanRecords({focusRecords:true});return;}if(el.name==='color-theme'){selectColorTheme(el.value);return;}if(el.id==='release-type'){releaseFilters.type=releaseTypes.includes(el.value)?el.value:'전체';updateReleaseNotes();return;}if(el.dataset.statFilter){changeStatFilter(el.dataset.statFilter,el.value);return;}if(el.id==='character-sort'){state.sort=el.value;updateExplorer();}if(el.id==='picker-sort'){pickerContext.sort=el.value;updatePicker($('#picker-search').value);}if(el.id==='situation-filter'){state.situation=el.value;render();}if(el.dataset.filter){resetReportPages();const f=el.dataset.scope==='bans'?state.banFilters:state.stats,n=el.dataset.filter;if(n.startsWith('hunterBan-'))state.hunterBans[Number(n.split('-')[1])]=byId[el.value]?.side==='감시자'?el.value:'';else if(n.startsWith('excluded-'))f.excluded[Number(n.split('-')[1])]=byName[el.value]?.id||'';else f[n]=n==='days'?Number(el.value):el.value;if(el.dataset.scope==='bans'){state.banPage=1;state.statistics.seriesPage=1;state.banRecordHunter='';refreshBanRecords();}else refreshStatistics();}});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&db){e.preventDefault();if(!$('#picker').open&&!$('#theme-picker').open)openPicker();}});
for(const d of[$('#picker'),$('#share-dialog'),$('#theme-picker')])d.addEventListener('click',e=>{if(e.target===d){const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)d.close();}});
window.addEventListener('hashchange',()=>{if(!db||location.hash==='#characters')return;readRoute();render({scroll:true});});
window.addEventListener('storage',event=>{if(event.key===FAVORITES_KEY||event.key===null)syncFavorites();});
window.addEventListener('pageshow',syncFavorites);
window.addEventListener('focus',syncFavorites);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')syncFavorites();});
document.addEventListener('error',e=>{if(e.target.tagName==='IMG'&&!e.target.dataset.fallback){e.target.dataset.fallback='true';e.target.src='fallback.svg';}},true);
async function boot(){try{
 seasonalEffects=mountSeasonalEffects({document,storage:themeStorage,media:matchMedia('(prefers-reduced-motion:reduce)')});
 const responses=await Promise.all([fetch('catalog.json?v=6004b0078e41'),fetch('specialties.json?v=ea20d265e25a'),fetch('introductions.json?v=7c11a6e7eb0b'),fetch('releases.json?v=3a16937801ef')]);
 if(responses.some(r=>!r.ok))throw Error('사이트 자료를 불러오지 못했습니다.');
 const [data,specialties,introductions,releases]=await Promise.all(responses.map(r=>r.json()));
 if(releases.stage!=='STABLE'||!releases.version||releases.releases?.[0]?.stage!==releases.stage||releases.releases[0].version!==releases.version)throw Error('사이트 버전 정보를 확인하지 못했습니다.');
 releaseLog=releases;db=data;Object.assign(db.meta,specialties.meta);
 for(const c of db.characters){const role=specialties.characters[c.id];if(!validSpecialties(c.side,role))throw Error('캐릭터 역할 태그 자료를 확인하지 못했습니다.');Object.assign(c,role);const introduction=introductions.characters[c.id];if(typeof introduction!=='string'||!introduction.trim())throw Error('캐릭터 소개 자료를 확인하지 못했습니다.');c.introduction=introduction;}
 byId=Object.fromEntries(db.characters.map(c=>[c.id,c]));byName=Object.fromEntries(db.characters.map(c=>[c.name,c]));state.character=byName['블러디 퀸'].id;state.own=state.character;state.a=state.character;state.b=byName['붉은 나비'].id;
 preferenceSync=createPreferenceSync({characterIds:Object.keys(byId),themeIds:colorThemes.map(theme=>theme.id),apply:applyPreferences,onStatus:updatePreferenceStatus});
 footer();readRoute();await render();preferenceSync.start();
 }catch(e){$('#main').innerHTML=`<div class="shell"><div class="empty section-gap"><h1>사이트 자료를 불러오지 못했습니다.</h1><p>${esc(e.message)}</p><button class="btn primary" id="reload-app">다시 불러오기</button></div></div>`;$('#reload-app')?.addEventListener('click',()=>location.reload());}}
boot();
