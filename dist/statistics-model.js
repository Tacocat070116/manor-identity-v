import {filterRows,matchesCharacter} from './model.js?v=cac3a02b78cb';

export const SERVER_LABELS={asia:'아시아',cn:'중국',naeu:'북미·유럽'};
export const TIER_LABELS={all:'전체 랭크',peak7:'최고 7티어','7':'7티어','6':'6티어','5':'5티어','4':'4티어','3':'3티어','2':'2티어','1':'1티어'};
export const TIER_ORDER=['all','peak7','7','6','5','4','3','2','1'];
export const METRIC_LABELS={pick:'픽률',win:'승률',draw:'무승부율',loss:'패배율',ban:'밴율',appearances:'출전 수',name:'이름'};
const seasonNumber=s=>Number(String(s).match(/\d+/)?.[0]||0);
export const compareSnapshots=(a,b)=>seasonNumber(b.season)-seasonNumber(a.season)||String(b.asOf||b.periodEnd||'').localeCompare(String(a.asOf||a.periodEnd||''))||(b.priority||0)-(a.priority||0)||a.id.localeCompare(b.id);

// A ranked dataset is a published aggregate, never an individual match sample.
// Selecting one cohort avoids averaging overlapping seasons, ranks or sources.
// Dataset metadata stays fixed while the loader fills in rows on demand.
const byServer=new WeakMap();
export function selectRanked(data,filters={}){
 const datasets=data?.datasets||[];
 let index=byServer.get(datasets);
 if(!index||index.size!==datasets.length){
  const regions=new Map();
  for(const name of Object.keys(SERVER_LABELS)){
   const group=datasets.filter(d=>d.server===name&&d.status!=='held').sort(compareSnapshots);
   if(group.length)regions.set(name,group);
  }
  index={regions,size:datasets.length};byServer.set(datasets,index);
 }
 const servers=[...index.regions.keys()];
 const server=servers.includes(filters.server)?filters.server:(servers.includes('asia')?'asia':servers[0]||'');
 const region=index.regions.get(server)||[];
 const seasons=[...new Set(region.map(d=>d.season))];
 const season=seasons.includes(filters.season)?filters.season:region.find(d=>!d.excludeFromDefault)?.season||seasons[0]||'';
 const seasonSets=region.filter(d=>d.season===season);
 const tiers=TIER_ORDER.filter(t=>seasonSets.some(d=>d.tier===t));
 const tier=tiers.includes(filters.tier)?filters.tier:tiers[0]||'';
 const available=seasonSets.filter(d=>d.tier===tier);
 const periods=[...new Set(available.flatMap(d=>[d.periodKind,...(d.alsoPublishedAs||[])]).filter(Boolean))];
 const period=periods.includes(filters.rankPeriod)?filters.rankPeriod:'';
 const snapshots=period?available.filter(d=>matchesPeriod(d,period)):available;
 const dataset=snapshots.find(d=>d.id===filters.snapshot)||snapshots.find(d=>!d.excludeFromDefault)||snapshots[0]||null;
 return {servers,seasons,tiers,periods,snapshots,dataset,filters:{server,season,tier,rankPeriod:period,snapshot:dataset?.id||''}};
}

export function tournamentStatistics(matches,bans,characters,filters={}){
 const games=filterRows(matches,filters),banRows=filterRows(bans,filters);
 const map=new Map(characters.map(c=>[c.id,{id:c.id,name:c.name,side:c.side,appearances:0,results:0,wins:0,draws:0,losses:0,unknown:0,banCount:c.side==='생존자'?0:null}]));
 for(const g of games){
  for(const id of new Set([g[2],...g[3]])){
   const r=map.get(id);if(!r)continue;r.appearances++;
   if(!['승','무','패'].includes(g[5])){r.unknown++;continue;}
   r.results++;if(g[5]==='무')r.draws++;else if((g[5]==='승')===(r.side==='감시자'))r.wins++;else r.losses++;
  }
 }
 for(const b of banRows)for(const id of new Set(b[3])){const r=map.get(id);if(r?.banCount!==null&&r?.banCount!==undefined)r.banCount++;}
 const rows=[...map.values()].map(r=>({...r,pick:games.length?r.appearances/games.length*100:null,win:r.results>0?r.wins/r.results*100:null,draw:r.results>0?r.draws/r.results*100:null,loss:r.results>0?r.losses/r.results*100:null,ban:banRows.length&&r.banCount!==null?r.banCount/banRows.length*100:null}));
 return {rows,games:games.length,banGames:banRows.length,results:games.filter(g=>['승','무','패'].includes(g[5])).length,first:games.reduce((v,g)=>!v||g[0]<v?g[0]:v,''),last:games.reduce((v,g)=>g[0]>v?g[0]:v,'')};
}

// Presentation-only changes (search, sorting, side) reuse the same aggregates.
// Keep a single result so visiting many filter combinations cannot grow memory.
export function createTournamentStatistics(characters){
 let previous;
 return (matches,bans,filters={})=>{
  const key=JSON.stringify([filters.days||0,filters.reference||'',filters.map||'',filters.tournament||'']);
  if(previous?.matches===matches&&previous.bans===bans&&previous.matchCount===matches.length&&previous.banCount===bans.length&&previous.key===key)return previous.result;
  const result=tournamentStatistics(matches,bans,characters,filters);
  previous={matches,bans,matchCount:matches.length,banCount:bans.length,key,result};
  return result;
 };
}

export function sortStatistics(rows,{side='생존자',search='',sort='pick',direction='desc'}={}){
 const key=Object.hasOwn(METRIC_LABELS,sort)?sort:'pick';
 return rows.filter(r=>(side==='전체'||r.side===side)&&matchesCharacter(r,search)).sort((a,b)=>{
  if(key==='name')return a.name.localeCompare(b.name,'ko')*(direction==='asc'?1:-1);
  const x=a[key],y=b[key];if(x==null&&y==null)return a.name.localeCompare(b.name,'ko');if(x==null)return 1;if(y==null)return -1;
  return (direction==='asc'?x-y:y-x)||a.name.localeCompare(b.name,'ko');
 });
}

export function rankedCharacter(dataset,id){return dataset?.rows?.find(r=>r.id===id)||null;}
export function cohortLabel(d){return d?[SERVER_LABELS[d.server]||d.server,d.season,TIER_LABELS[d.tier]||d.tier].join(' · '):'공개 자료 없음';}
export function snapshotLabel(d){return d.asOf?`${d.asOf} 기준`:d.periodEnd?`${d.periodEnd}까지`:d.timeLabel||'시즌 집계';}
export function resultPercentages(row){return ['win','draw','loss'].every(k=>Number.isFinite(row?.[k]))?[row.win,row.draw,row.loss]:null;}

// Period aliases identify a single published observation, never extra games.
export const PERIODS={'season-cumulative':'시즌 누적',weekly:'주간',daily:'일간','published-period':'공개 기간'};
const matchesPeriod=(d,kind)=>d.periodKind===kind||d.alsoPublishedAs?.includes(kind);
const through=d=>d.periodEnd||d.asOf||'';
export function comparisonWindows(data,settings){
 const {dataset:focus,filters}=selectRanked(data,settings);
 if(!focus)return {choices:[],timeline:[],tiers:[]};
 const kind=filters.rankPeriod||focus.periodKind;
 const pool=data.datasets.filter(d=>d.server===focus.server&&d.status!=='held'&&d.status!=='needs-review'&&
  d.pickBasis===focus.pickBasis&&d.banBasis===focus.banBasis&&matchesPeriod(d,kind));
 const tiers=TIER_ORDER.map(t=>pool.find(d=>d.tier===t&&d.season===focus.season&&through(d)===through(focus)&&d.periodStart===focus.periodStart)).filter(Boolean);
 const history=pool.filter(d=>d.tier===focus.tier&&(seasonNumber(d.season)<seasonNumber(focus.season)||
  d.season===focus.season&&through(d)<=through(focus))).sort(compareSnapshots);
 const choices=history.filter(d=>d.id!==focus.id);
 const baseline=choices.find(d=>d.id===settings.baseSnap)||choices[0];
 const local=history.filter(d=>d.season===focus.season);
 const seasons=kind==='season-cumulative'&&history.some(d=>d.season!==focus.season);
 const span=seasons&&(settings.rankSpan==='seasons'||(!settings.rankSpan&&local.length===1))?'seasons':'periods';
 const timeline=span==='seasons'?[...new Map([...history].reverse().map(d=>[d.season,d])).values()].slice(-5):local.reverse();
 return {focus,kind,choices,baseline,tiers,timeline,span,seasons};
}

export function difference(a,b){
 return Number.isFinite(a)&&Number.isFinite(b)?Math.round((a-b)*10000)/10000:null;
}
export function rankedChanges(focus,baseline,side,key){
 const order=d=>d.rows.filter(r=>r.side===side&&Number.isFinite(r[key])).sort((a,b)=>b[key]-a[key]);
 const ranks=d=>{
  let place=0;
  return new Map(order(d).map((r,i,all)=>{
   if(!i||r[key]!==all[i-1][key])place=i+1;
   return [r.id,place];
  }));
 };
 const current=ranks(focus),earlier=ranks(baseline);
 const old=new Map(baseline.rows.map(r=>[r.id,r]));
 return focus.rows.filter(r=>r.side===side).map(row=>{
  const prior=old.get(row.id),rank=current.get(row.id),was=earlier.get(row.id);
  return {row,rank,previous:prior?.[key],delta:difference(row[key],prior?.[key]),movement:difference(was,rank)};
 });
}
