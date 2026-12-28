import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {lineupHTML,lineupStatistics} from './dist/lineups.js';
import {tournamentGroups} from './dist/tournament-series.js';

const read=file=>JSON.parse(readFileSync('dist/'+file+'.json','utf8'));
const characters=read('data').characters;
const bundle={rows:read('matches'),index:read('tournament-series')};
const aggregate=(data,unit,settings={},filters={})=>{
 const records=unit==='half'?[]:tournamentGroups(data.rows,data.index,filters,unit);
 return lineupStatistics({bundle:data,stats:{unit,records},settings,filters});
};
const draft=(map,hunter,ids,result='무',escaped=2)=>['2026-12-27',map,hunter,[...ids],'IJL',result,escaped];
// Team 1 uses abcd twice in a different order. Team 0 wins the first set
// but uses a different lineup on the second map, where the sides swap.
const fixture={
 rows:[draft('A','x','abcd','승',1),draft('A','y','efgh','패',3),
  draft('B','x','efij','승',0),draft('B','y','dcba','패',4)],
 index:{series:[['Red','Blue',1,[[1,0,1,0],[2,2,3,1]]]]}
};
const find=(report,key)=>report.groups.find(r=>r.key===key);

test('matches count distinct real lineups per team, independently of order, map and side swaps',()=>{
 const all=aggregate(fixture,'match');
 assert.equal(all.base,2);
 assert.equal(all.groups.length,3);
 const four=find(all,'a,b,c,d');
 assert.deepEqual([four.count,four.wins,four.loss,four.win,four.frequency],[1,1,0,1,.5]);
 const pair=aggregate(fixture,'match',{comboSize:'2'});
 assert.equal(find(pair,'e,f').count,1);
 assert.equal(find(pair,'e,f').loss,1);
 assert.equal(find(pair,'g,i'),undefined);
 assert.equal(find(pair,'a,e'),undefined);
 const set=find(aggregate(fixture,'set'),'a,b,c,d');
 assert.deepEqual([set.count,set.wins,set.loss,set.win],[2,1,1,.5]);
 const mirror={...fixture,rows:[fixture.rows[0],draft('A','y','bcda'),...fixture.rows.slice(2)]};
 const both=find(aggregate(mirror,'match'),'a,b,c,d');
 assert.deepEqual([both.count,both.win,both.frequency],[2,.5,1]);
});

test('survivor, hunter and map filters must all match one draft, preserving the full result',()=>{
 const settings={comboSize:'2',comboSurvivor:'a',comboHunter:'x'};
 const report=aggregate(fixture,'match',settings,{map:'A'});
 assert.equal(report.base,1);
 assert.deepEqual(report.groups.map(r=>r.key),['a,b','a,c','a,d']);
 assert.ok(report.groups.every(r=>r.wins===1&&r.frequency===1));
 for(const unit of ['match','set','half']){
  for(const f of [{map:'B'},{tournament:'IVL'},{days:1,reference:'2026-12-29'}]){
   const result=aggregate(fixture,unit,settings,f);
   assert.equal(result.base,0);assert.deepEqual(result.groups,[]);
  }
 }
});

test('draws count towards results and missing outcomes do not become losses or zero win rates',()=>{
 const data={rows:[draft('A','x','abcd','패',3),draft('A','x','bcda'),draft('A','x','dcba',null,null),
  draft('A','x','efgh',null,null),draft('B','x','ijkl','승',1)]};
 const half=aggregate(data,'half',{comboSort:'win'});
 assert.deepEqual(half.groups.map(r=>r.win),[.5,0,null]);
 const first=half.groups[0];
 assert.deepEqual([first.wins,first.draw,first.loss,first.unknown,first.results],[1,1,0,1,2]);
 const min=aggregate(data,'half',{comboMin:'3'});
 assert.equal(min.base,5);assert.equal(min.groups.length,1);assert.equal(min.groups[0].frequency,.6);
 const tie=aggregate({rows:[draft('A','x','abcd'),draft('A','x','efgh')],index:{series:[['Red','Blue',null,[[1,0,1,0]]]]}},'set');
 assert.equal(tie.groups.length,2);assert.ok(tie.groups.every(r=>r.draw===1&&r.win===0));
});

test('real half and set totals reconcile with the source rows, six distinct pairs per survivor lineup',()=>{
 for(const [unit,base] of [['set',2*bundle.index.counts.sets],['half',bundle.rows.length]]){
  const unknown=unit==='half'?bundle.rows.filter(r=>!r[5]).length:0;
  for(const comboSize of ['2','4']){
   const factor=comboSize==='2'?6:1;
   const result=aggregate(bundle,unit,{comboSize});
   assert.equal(result.base,base);
   assert.equal(result.groups.reduce((n,r)=>n+r.count,0),factor*base);
   assert.equal(result.groups.reduce((n,r)=>n+r.unknown,0),factor*unknown);
   for(const r of result.groups){
    assert.equal(r.ids.length,Number(comboSize));
    assert.equal(r.count,r.wins+r.draw+r.loss+r.unknown);
    assert.ok(r.count<=result.base&&r.frequency>0&&r.frequency<=1);
   }
  }
 }
});

test('lineup controls, accessible results and paging handle empty and malformed URL states',()=>{
 const records=tournamentGroups(bundle.rows,bundle.index,{},'match');
 const props={bundle,stats:{unit:'match',records},characters,num:String,esc:v=>String(v).replaceAll('<','&lt;'),portrait:()=>''};
 const draw=settings=>lineupHTML({...props,settings});
 const html=draw({comboSize:'2',comboHunter:'<script>',comboSort:'constructor',comboPage:'invalid'});
 assert.match(html,/생존자 2인 조합/);
 assert.match(html,/data-stat-filter="comboSurvivor"/);
 assert.match(html,/data-stat-filter="comboHunter"/);
 assert.match(html,/data-action="combo-page" data-page="2"/);
 assert.match(html,/value="1" data-stat-filter="comboPage"/);
 assert.doesNotMatch(html,/NaN|undefined|<script>/);
 assert.notEqual(html,draw({comboSize:'2',comboPage:'2'}));
 assert.match(draw({comboSize:'2',comboPage:'99999'}),/data-page="\d+" disabled>다음/);
 const empty=lineupHTML({...props,stats:{...props.stats,records:[]},settings:{}});
 assert.match(empty,/조건에 맞는 조합이 없습니다/);
 assert.doesNotMatch(empty,/NaN|undefined|<table/);
});
