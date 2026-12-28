import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import {gunzipSync} from 'node:zlib';
import {setScore,tournamentGroups,seriesStatistics,draftRecords,encounters} from './dist/tournament-series.js';

const read=path=>JSON.parse(fs.readFileSync(path,'utf8'));
const {characters}=read('dist/data.json');
const byId=Object.fromEntries(characters.map(c=>[c.id,c]));
const rows=read('dist/matches.json'),archive=read('dist/bans-observed.json'),index=read('dist/tournament-series.json');
const source='research/refresh/2026-12-28/tournament/';
const bundle={rows,archive,index};
const hash=path=>createHash('sha256').update(fs.readFileSync(path)).digest('hex');

test('the match index is tied to the audited data, with one owner per distinct half and a reconciled winner',()=>{
 const coverage=read(source+'series-coverage.json');
 assert.deepEqual(index.counts,coverage.counts);
 assert.equal(hash('dist/tournament-series.json'),coverage.outputSha256);
 for(const name of ['matches.json','bans-observed.json'])assert.equal(hash('dist/'+name),coverage.inputs[name]);
 for(const [path,expected] of Object.entries(coverage.baselineInputs))assert.equal(hash(path),expected);
 for(const name of ['series-input.json.gz','normalized-observations.json.gz','match-log.json.gz'])assert.equal(hash(source+name),coverage.inputs[name]);
 const refs=JSON.parse(gunzipSync(fs.readFileSync(source+'series-sources.json.gz')));
 assert.equal(refs.length,index.series.length);
 assert.equal(new Set(refs.map(r=>JSON.stringify(r))).size,refs.length);
 const used=new Set(),leagues={};
 let all=0,complete=0,inComplete=0;
 for(const [a,b,winner,sets] of index.series){
  assert.ok(a&&b&&a!==b&&sets.length);
  const first=rows[sets[0][1]],past=[new Set(),new Set()];
  let wins=0,margin=0;
  for(const [i,set] of sets.entries()){
   const [label,x,y,team]=set;
   assert.ok(team===0||team===1);
   if(winner!==null)assert.equal(label||sets.length,i+1);
   for(const [id,hunter] of [[x,team],[y,1-team]]){
    assert.ok(!used.has(id));used.add(id);
    const r=rows[id],[s,h,gs,gh]=index.drafts[id];
    assert.equal(r[0],first[0]);assert.equal(r[4],first[4]);assert.equal(r[1],rows[x][1]);
    assert.ok(Number.isInteger(r[6])&&r[6]>=0&&r[6]<=4);
    for(const cid of gs||[])assert.ok(past[1-hunter].has(cid)&&!r[3].includes(cid)&&!s?.includes(cid));
    for(const cid of gh||[])assert.ok(past[hunter].has(cid)&&r[2]!==cid&&!h?.includes(cid));
    past[hunter].add(r[2]);for(const cid of r[3])past[1-hunter].add(cid);
   }
   const [l,r]=setScore(rows,set);
   wins+=Math.sign(l-r);margin+=l-r;
  }
  all+=sets.length;
  if(winner===null)continue;
  assert.ok(winner===0||winner===1);assert.ok(sets.length>=2);
  const direction=winner? -1:1;
  assert.ok(wins*direction>0||wins===0&&margin*direction>=0);
  complete++;inComplete+=sets.length;
  leagues[first[4]]=(leagues[first[4]]||0)+1;
 }
 assert.deepEqual([complete,inComplete,all,used.size],[2956,8444,8791,17582]);
 assert.deepEqual(leagues,{IVL:1344,IVS:72,IVC:240,COA:664,IVT:107,IJL:529});
});

test('all recorded survivor bans match the original multiset and neither faction bans its actual picks',()=>{
 const key=(r,s)=>JSON.stringify([r[0],r[1],r[2],[...s].sort(),r[4]]);
 const bank=new Map();
 for(const r of archive){const k=key(r,r[3]);bank.set(k,(bank.get(k)||0)+1);}
 assert.equal(index.drafts.length,rows.length);
 let linked=0,hunters=0,unused=0,missing=0;
 for(const [i,[s,h]] of index.drafts.entries()){
  const r=rows[i];
  if(s){
   const k=key(r,s);assert.ok(bank.get(k)>0);bank.set(k,bank.get(k)-1);linked++;
   assert.ok(s.length<=7&&new Set(s).size===s.length&&s.every(id=>byId[id].side==='생존자'&&!r[3].includes(id)));
  }
  if(h===null)missing++;
  else if(!h.length)unused++;
  else{
   hunters++;
   assert.ok(h.length<=3&&new Set(h).size===h.length&&h.every(id=>byId[id].side==='감시자'&&id!==r[2]));
  }
 }
 assert.deepEqual([linked,hunters,unused,missing],[17758,11530,6211,210]);
 assert.equal([...bank.values()].reduce((a,b)=>a+b,0),8);
});

test('match, set and individual periods are overlapping views, with independent denominators and filters',()=>{
 for(const [unit,expected] of [['match',[2956,2956,5866,5885,71177]],['set',[8791,8791,17535,11371,87910]],['half',[17951,17930,17766,11530,89755]]]){
  const s=seriesStatistics(rows,index,characters,{},unit,archive);
  assert.deepEqual([s.games,s.results,s.survivorBase,s.hunterBase,s.rows.reduce((n,r)=>n+r.appearances,0)],expected);
  assert.equal(s.last,'2026-12-28');
  for(const r of s.rows){
   assert.equal(r.appearances,r.wins+r.draws+r.losses+r.unknown);
   assert.equal(r.banBase,r.side==='감시자'?s.hunterBase:s.survivorBase);
   assert.ok(r.banCount<=r.banBase&&r.appearances<=r.pickBase);
   assert.equal(r.ban,r.banCount/r.banBase*100);
  }
  const empty=seriesStatistics(rows,index,characters,{map:'no matches'},unit,archive);
  assert.ok(empty.rows.every(r=>r.pick===null&&r.win===null&&r.ban===null));
 }
 assert.equal(tournamentGroups(rows,index,{tournament:'IJL'}).length,529);
 const recent=tournamentGroups(rows,index,{days:30,tournament:'IVL'});
 assert.ok(recent.length&&recent.every(g=>rows[g[3][0][1]][0]>='2026-11-28'&&rows[g[3][0][1]][4]==='IVL'));
 const full=draftRecords(bundle,'half',{},[],[]);
 assert.equal(full.base,17797);assert.equal(full.matched,17797);
 assert.equal(full.hits.filter(x=>x.record[3]?.length).length,17766);
 assert.equal(full.hits.filter(x=>x.record[5]?.length).length,11530);
 assert.equal(draftRecords(bundle,'half',{},['c64'],[]).base,17766);
 assert.equal(draftRecords(bundle,'half',{},[],['c33']).base,11530);
 assert.equal(draftRecords(bundle,'match',{},['c64'],['c33']).matched,9);
});

const sampleRows=[
 ['2026-12-27','A','h',['s'],'IJL','승',0],
 ['2026-12-27','A','i',['t'],'IJL','승',0],
 ['2026-12-27','B','i',['t'],'IJL','무',2],
 ['2026-12-27','B','h',['s'],'IJL','무',2]
];
const sampleIndex={series:[['A','B',1,[[1,0,1,0],[2,2,3,1]]]],drafts:[
 [['x'],[]],[['y'],[]],[['y'],null],[['x'],['i']]
]};
const sample={rows:sampleRows,index:sampleIndex,archive:[]};
const roster=['h','i','s','t','x','y'].map(id=>({id,side:'hi'.includes(id)?'감시자':'생존자'}));

test('tied sets keep the stated match winner, repeated appearances and bans count once per team',()=>{
 const sum=unit=>seriesStatistics(sampleRows,sampleIndex,roster,{},unit);
 assert.deepEqual(setScore(sampleRows,[1,0,1,0]),[5,5]);
 assert.deepEqual(setScore(sampleRows,[2,2,3,1]),[4,4]);
 const match=sum('match'),sets=sum('set');
 assert.equal(match.hunterBase,1);assert.equal(match.survivorBase,2);
 const forId=(data,id)=>data.rows.find(r=>r.id===id);
 assert.equal(forId(match,'h').losses,1);assert.equal(forId(match,'s').wins,1);
 assert.equal(forId(sets,'h').draws,2);assert.equal(forId(match,'x').ban,50);
 assert.equal(forId(match,'i').ban,100);
 assert.equal(encounters(sample,{},'match',roster[0],roster[2]).loss,1);
 assert.equal(encounters(sample,{},'set',roster[2],roster[0]).draw,2);
 assert.equal(encounters(sample,{},'match',roster[0],roster[3]).appearances,0);
});

test('a selected draft must be present together, including the map and any hunter filter',()=>{
 const query=(s,h,f={})=>draftRecords(sample,'match',f,s,h);
 assert.equal(query(['x','y'],[]).matched,0);
 assert.equal(query(['y'],['i']).matched,0);
 assert.equal(query(['x'],['i']).matched,1);
 assert.equal(query(['x'],['i'],{map:'A'}).matched,0);
 assert.equal(query(['x'],[],{excluded:['h']}).matched,0);
 assert.equal(query(['x'],[]).groups[0].count,1);
 assert.equal(query(['x'],[]).matched,1);
 assert.equal(tournamentGroups(sampleRows,sampleIndex,{map:'A'})[0][3].length,2);
 assert.equal(tournamentGroups(sampleRows,sampleIndex,{map:'A'},'set').length,1);
});

test('published player aliases bind to the exact hunter and ordered survivor slots, preserving gaps',()=>{
 const players=read('dist/tournament-players.json'),coverage=read(source+'player-coverage.json');
 assert.equal(players.schema,1);
 assert.equal(players.rows.length,rows.length);
 assert.equal(hash('dist/tournament-players.json'),coverage.outputSha256);
 for(const [path,expected] of Object.entries(coverage.inputs))assert.equal(hash(path),expected);
 assert.equal(new Set(players.names).size,players.names.length);
 assert.ok(players.names.every(n=>typeof n==='string'&&n&&n.trim()===n&&!['-','空','0','资料缺失','弃赛','求生者缺赛'].includes(n)));
 const linked=new Set(),totals={rows:0,completeRows:0,hunterSlots:0,survivorSlots:0};
 for(const slots of players.rows){
  if(slots===null)continue;
  assert.equal(slots.length,5);
  const aliases=slots.filter(i=>i!==null);
  assert.ok(aliases.length>0);
  assert.equal(new Set(aliases).size,aliases.length);
  for(const id of aliases){assert.ok(Number.isInteger(id)&&id>=0&&id<players.names.length);linked.add(id);}
  totals.rows++;totals.completeRows+=aliases.length===5;
  totals.hunterSlots+=slots[0]!==null;
  totals.survivorSlots+=slots.slice(1).filter(v=>v!==null).length;
 }
 assert.equal(linked.size,coverage.aliases);
 assert.equal(linked.size,players.names.length);
 assert.deepEqual(totals,{rows:17773,completeRows:17663,hunterSlots:17768,survivorSlots:70727});
 for(const [field,count] of Object.entries(totals))assert.equal(count,coverage[field]);
 const teamNames=new Set();
 let teamSlots=0;
 for(const [,,,sets] of index.series)for(const [,x,y] of sets)for(const i of [x,y]){
  assert.ok(players.rows[i]);
  for(const id of players.rows[i])if(id!==null){teamNames.add(id);teamSlots++;}
 }
 assert.deepEqual([teamNames.size,teamSlots],[2456,87553]);
 const additions=read(source+'verified-additions.json');
 const final=additions.before.matches+additions.addedMatches.findIndex(r=>r.id==='454-1');
 assert.deepEqual(rows[final].slice(0,5),['2026-12-28','레오의 기억','c33',['c89','c69','c52','c68'],'IJL']);
 assert.deepEqual(players.rows[final].map(i=>players.names[i]),['toma','katsuki','appai','takoyaki','nerisu']);
 const [a,b,winner,sets]=index.series.find(([, , ,s])=>s[0][1]===final);
 assert.deepEqual([a,b,winner,sets.length,sets[0][3]],['DFM','AXIZ',1,5,1]);
});

test('December 28 adds only the corrected IJL half and newly completed playoff rounds',()=>{
 const v=read(source+'verified-additions.json');
 assert.equal(v.sourceFacts.path,source+'normalized-observations.json.gz');
 assert.equal(v.sourceFacts.sha256,hash(v.sourceFacts.path));
 const {observations}=JSON.parse(gunzipSync(fs.readFileSync(v.sourceFacts.path)));
 const held=read('research/refresh/2026-12-27/tournament/source-disagreements.json');
 const [resolution]=read(source+'source-disagreements.json').resolved;
 assert.equal(v.before.matches,17932);
 assert.equal(v.addedOpeningBans.length,11);
 assert.equal(v.addedObservedBans.length,19);
 assert.equal(resolution.ids[0],'436-2');
 assert.ok(held.records.some(x=>x.id===resolution.ids[0]));
 const [ml,bw]=resolution.ids.map(id=>Object.values(observations).flat().find(r=>r.id===id));
 assert.equal(ml.coreIndex,bw.coreIndex);
 const ordered=row=>row.map((value,i)=>i===3?[...value].sort():value);
 assert.deepEqual(ordered(ml.row),ordered(bw.row));
 assert.equal(ml.row[6],0);
 assert.equal(v.addedMatches.length,19);
 assert.deepEqual(['2026-12-26','2026-12-27','2026-12-28'].map(date=>v.addedMatches.filter(x=>x.row[0]===date).length),[1,8,10]);
 assert.ok(v.addedMatches.every(x=>x.row[4]==='IJL'));
 assert.deepEqual(rows.slice(v.before.matches),v.addedMatches.map(x=>x.row));
 assert.deepEqual(archive.slice(v.before.observedBans),v.addedObservedBans.map(x=>x.row));
 assert.deepEqual(read('dist/bans.json').slice(v.before.openingBans),v.addedOpeningBans.map(x=>x.row));
});
