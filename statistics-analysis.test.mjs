import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {comparisonWindows,rankedChanges,difference} from './dist/statistics-model.js';
import {createRankedLoader} from './dist/ranked-data.js';
import {tournamentGroups} from './dist/tournament-series.js';
import {competitionReport,splitReport} from './dist/competition.js';

const read=file=>JSON.parse(fs.readFileSync('dist/'+file+'.json','utf8'));
const data=read('ranked/index');
const bundle={rows:read('matches'),index:read('tournament-series'),players:read('tournament-players')};
const sum=(rows,key)=>rows.reduce((n,r)=>n+r[key],0);

test('season history uses one last published value per eligible season and the selected date as a ceiling',()=>{
 const w=comparisonWindows(data,{server:'cn',season:'S46',rankSpan:'seasons'});
 assert.deepEqual(w.timeline.map(d=>d.season),['S41','S42','S43','S45','S46']);
 assert.equal(w.timeline.at(-1),w.focus);
 assert.equal(w.focus.periodEnd,'2026-12-27');
 assert.ok(w.choices.every(d=>d.tier===w.focus.tier&&d.server==='cn'&&d.periodKind==='season-cumulative'&&d.periodEnd<w.focus.periodEnd));
 const older=comparisonWindows(data,{server:'cn',snapshot:w.baseline.id,baseSnap:w.focus.id});
 assert.ok(older.timeline.every(d=>d.periodEnd<=older.focus.periodEnd));
 assert.notEqual(older.baseline,w.focus);
 assert.equal(older.tiers.length,9);
 assert.equal(new Set(older.tiers.map(d=>d.tier)).size,9);
 assert.ok(older.tiers.every(d=>d.periodEnd===older.focus.periodEnd&&d.periodStart===older.focus.periodStart));
 const daily=comparisonWindows(data,{server:'cn',rankPeriod:'daily',rankSpan:'seasons'});
 assert.equal(daily.span,'periods');
 assert.ok(daily.timeline.every(d=>d.periodKind==='daily'||d.alsoPublishedAs?.includes('daily')));
 assert.equal(comparisonWindows(data,{server:'naeu'}).timeline.length,3);
 assert.equal(comparisonWindows(data,{server:'asia'}).focus.season,'S44');
});

test('comparison excludes other regions, incompatible denominators and held publications, keeping equivalent weeks once',()=>{
 const row={server:'cn',tier:'all',season:'S1',periodKind:'weekly',periodEnd:'2026-01-07',pickBasis:'a',banBasis:'b'};
 const datasets=[{...row,id:'new',periodEnd:'2026-01-14'},{...row,id:'old',periodKind:'season-cumulative',alsoPublishedAs:['weekly']},
  {server:'asia'},{tier:'peak7'},{pickBasis:'x'},{banBasis:'x'},{status:'held'},{periodKind:'daily'}].map((v,i)=>({...row,id:'other'+i,...v}));
 const w=comparisonWindows({datasets},{server:'cn',rankPeriod:'weekly',baseSnap:'other4'});
 assert.deepEqual(w.timeline.map(d=>d.id),['old','new']);assert.equal(w.baseline.id,'old');
});

test('rate movement uses competition ranks per faction and distinguishes missing, zero and sub-centesimal differences',()=>{
 const snapshot=values=>({rows:values.map((win,id)=>({id,win,side:id===4?'생존자':'감시자'}))});
 const r=rankedChanges(snapshot([25,25,0,3,90,null]),snapshot([0,20,1,null,99,15]),'감시자','win');
 assert.deepEqual(r.map(x=>x.rank),[1,1,4,3,undefined]);
 assert.deepEqual(r.map(x=>x.movement),[3,0,-1,null,null]);
 assert.deepEqual(r.map(x=>x.delta),[25,5,-1,null,null]);
 assert.equal(difference(46.38,46.3807),-.0007);
 assert.equal(difference(0,0),0);assert.equal(difference(null,0),null);
});

test('history requests are lazy and a failed middle season does not suppress later seasons or poison retries',async()=>{
 const index=structuredClone(data),seen=[];
 const characters=Object.fromEntries(read('catalog').characters.map(c=>[c.id,c]));
 const loader=createRankedLoader({characters,loadIndex:async()=>index,loadJSON:async url=>{
  const file=url.split('?')[0];seen.push(file);
  if(file==='ranked/cn-s42.json'&&seen.filter(v=>v===file).length===1)throw Error('temporary');
  return read(file.slice(0,-5));
 }});
 const req={server:'cn',rankSpan:'seasons',rankMode:'trend'};
 await loader.load({server:'cn'});assert.deepEqual(seen,['ranked/cn-s46.json']);
 const partial=await loader.load(req);assert.equal(partial.compareError,true);
 assert.equal(seen.length,5);assert.equal(comparisonWindows(partial,req).timeline.filter(d=>d.rows).length,4);
 const full=await loader.load(req);assert.ok(!full.compareError);
 assert.equal(seen.length,6);assert.ok(comparisonWindows(full,req).timeline.every(d=>d.rows?.length));
});

test('team results reconcile to published totals across all three units and both sides of a head-to-head',()=>{
 for(const [unit,games] of [['match',5912],['set',17582],['half',35164]]){
  const stats={unit,records:tournamentGroups(bundle.rows,bundle.index,{},unit)};
  const {list}=competitionReport({bundle,stats});
  assert.equal(sum(list,'games'),games);assert.equal(sum(list,'wins'),sum(list,'losses'));
  assert.equal(sum(list,'points'),sum(list,'against'));
  assert.ok(list.every(r=>r.games===r.wins+r.losses+r.draws&&r.form.length===Math.min(5,r.games)));
  const head=(team,rival)=>competitionReport({bundle,stats,settings:{team,rival}}).list[0];
  const x=head('DFM','AXIZ'),y=head('AXIZ','DFM');
  assert.equal(x.wins,y.losses);assert.equal(x.points,y.against);
  if(unit==='match')assert.deepEqual([x.games,x.wins,x.losses],[10,5,5]);
 }
});

test('player index zero is valid, absent slots are ignored, and repeated picks are separate from team results',()=>{
 const rows=['A','A','B','B'].map((map,i)=>['2026-12-12',map,i===0?'h':'j',['s','t','u','v'],'L','승',0]);
 const b={rows,index:{series:[['X','Y',0,[[1,0,1,0],[2,2,3,0]]]]},players:{names:['Nick'],rows:rows.map(()=>[0,0,null,null,null])}};
 const stats={unit:'match',records:b.index.series};
 const report=(s={},filters={})=>competitionReport({bundle:b,stats,filters,settings:{tourMode:'players',...s}});
 const {list,drafts,named,slots}=report();
 assert.deepEqual([list.length,drafts,named,slots],[4,8,8,20]);
 assert.ok(list.every(r=>r.games===1&&r.wins===(r.team==='X'?1:0)));
 const settings={proQuery:'nIc',team:'X',proSide:'감시자'};
 assert.deepEqual([...report(settings).list[0].picks],[['h',1],['j',1]]);
 assert.equal(report({...settings,proMin:'5'}).list.length,0);
 assert.equal(report({...settings,proCharacter:'j'},{map:'A'}).list.length,0);
 assert.equal(report({...settings,tourYear:'2024'}).list.length,0);
 assert.equal(report({proSide:'생존자',proCharacter:'s'}).list.length,2);
});

test('paired player slots and map distributions reconcile, including draws and overtime',()=>{
 const stats={unit:'set',records:tournamentGroups(bundle.rows,bundle.index,{},'set')};
 const {list,named,slots}=competitionReport({bundle,stats,settings:{tourMode:'players'}});
 assert.equal(slots,8791*10);assert.equal(named,87553);assert.equal(sum(list,'games'),named);
 const report=splitReport(bundle);
 for(const group of [report.maps,report.rounds]){
  assert.equal(sum(group,'sets'),stats.records.length);
  assert.equal(sum(group,'draws'),stats.records.filter(r=>r[2]===2).length);
  for(const row of group){
   assert.equal(row.sets*2,row.survivor+row.ties+row.hunter);
   assert.equal(row.sets*2,row.distribution.reduce((n,v)=>n+v,0));
   assert.equal(row.escaped,row.distribution.reduce((n,v,i)=>n+i*v,0));
  }
 }
 const filters={map:report.maps[0].name,tournament:'IVL'};
 const targeted=splitReport(bundle,filters,'2026');
 assert.equal(targeted.maps.length,1);
 assert.equal(targeted.maps[0].sets,stats.records.filter(r=>{const [date,map,,,league]=bundle.rows[r[3][0][1]];return date.startsWith('2026')&&map===filters.map&&league==='IVL';}).length);
});
