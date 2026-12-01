import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,Books,Grafts,Field,Attack}=loadThornhouse('({Run:ThornGame.Run,Books:ThornBooks,Grafts:ThornGrafts,Field:ThornFieldRelics,Attack:ThornAttacks})');
const titles=Object.keys(Books.catalog);
function offer(g,id){g.phase='reward';g.offers=[id]}
test('all seven spellbooks stack to three and can replace each other after a second confirmation',()=>{
 for(const held of titles)for(const fresh of titles.filter(id=>id!==held)){
  const g=new Run(201);g.start();
  for(let rank=1;rank<=3;rank++){
   offer(g,held);assert.ok(g.choose(held));assert.equal(g.book.rank,rank);
  }
  assert.equal(g.canChoose(held),false);assert.equal(g.canChoose(fresh),true);
  offer(g,fresh);
  assert.equal(g.choose(fresh),false);
  assert.equal(g.choose(fresh,{replace:[held],heldRank:2}),false);
  assert.equal(g.choose(fresh,{replace:[fresh],heldRank:3}),false);
  assert.equal(g.phase,'reward');assert.equal(g.book.id,held);assert.equal(g.book.rank,3);
  assert.ok(g.choose(fresh,{replace:[held],heldRank:3}));
  assert.equal(g.book.id,fresh);assert.equal(g.book.rank,1);assert.equal(g.canChoose(held),true);
  assert.equal(g.choose(fresh,{replace:[held],heldRank:3}),false);
 }
});
test('a full spellbook still rolls other titles at the normal nine percent slot rate',()=>{
 const g=new Run(503);g.start();
 for(let i=0;i<3;i++){offer(g,titles[0]);assert.ok(g.choose(titles[0]))}
 const found=new Set();let books=0;
 for(let i=0;i<4000;i++){
  const offers=g.drawRewards();assert.equal(new Set(offers).size,3);
  for(const id of offers)if(Books.catalog[id]){found.add(id);books++}
 }
 assert.deepEqual([...found].sort(),titles.slice(1).sort());
 assert.ok(Math.abs(books/12000-.09)<.01);
});
test('confirmed replacement ends lingering book effects and preserves the base weapon',()=>{
 const g=new Run(408);g.start();offer(g,'bookReturn');g.choose('bookReturn');
 const weapon={power:2},enchanted={power:2,leaf:true,bookReturn:.6};
 const natural={returning:true,power:2.64,leaf:true,bookReturn:.6,bookCrescent:true,naturalReturnPower:1.44};
 g.bolts=[weapon,enchanted,natural,{book:true},{returning:true,bookReturn:.6}];
 g.bookQueue=[{at:2}];g.bookMarkCount=2;g.bookMarkTarget=13;g.bookSide=-1;
 g.enemies=[{bookFrostUntil:8,bookSlow:.26}];
 offer(g,'bookEcho');assert.equal(g.choose('bookEcho'),false);assert.equal(g.bookQueue.length,1);
 assert.ok(g.choose('bookEcho',{replace:['bookReturn'],heldRank:1}));
 assert.equal(g.bookQueue.length,0);assert.equal(g.bookMarkTarget,null);assert.equal(g.bookMarkCount,0);assert.equal(g.bookSide,0);
 assert.equal(g.bolts.length,3);assert.ok(g.bolts.includes(weapon));assert.equal(enchanted.leaf,false);
 assert.equal(natural.leaf,true);assert.equal(natural.power,1.44);assert.equal(g.enemies[0].bookSlow,undefined);
 assert.equal(g.inventory.seed,1);
});

function siphonArena(...extras){
 const game=new Run(207);game.start();game.beds=[];game.enemies=[];
 for(const id of ['atk06',...extras]){
  offer(game,id);assert.ok(game.choose(id),id);
 }
 return game;
}
function targetAt(game,distance){
 const enemy=game.spawn('bud',game.player.x+distance,game.player.y);
 enemy.hp=enemy.max=100;
 return enemy;
}
function advanceChannel(game,seconds){
 for(let frame=0;frame<Math.round(seconds*100);frame++){
  game.clock+=.01;
  Field.update(game,.01,Attack.hit);
 }
}
test('the straw never fires, produces marks or activates a spellbook without a reachable target',()=>{
 for(const id of Object.keys(Books.catalog)){
  const game=siphonArena(id),shielded=targetAt(game,40),blocked=targetAt(game,80);
  shielded.shield=true;targetAt(game,200);
  game.beds=[{x:blocked.x-20,y:blocked.y-15,w:8,h:30,hp:Infinity}];
  for(const aim of [{x:0,y:0},{x:1,y:0}]){
   Grafts.aimAndFire(game,aim,false);advanceChannel(game,.7);
   assert.equal(game.player.volley,0);assert.equal(game.player.shoot,0);
   assert.equal(game.attackTarget,null);assert.equal(game.patternStrokes.length,0);
   assert.equal(game.bolts.length+game.bookQueue.length+game.patternMarks.length,0);
  }
 }
});
test('straw has one direct connection, no contact hit and three increasing pulses with the original full damage',()=>{
 const game=siphonArena(),far=targetAt(game,95),near=targetAt(game,68);
 const start=near.hp,aim={x:0,y:0},hits=[];
 Grafts.fire(game,aim);
 assert.equal(start,near.hp);assert.equal(game.patternStrokes[0].latched,near);
 for(let i=0;i<3;i++){
  const before=near.hp;advanceChannel(game,.22);
  hits.push(before-near.hp);
  assert.ok(game.patternMarks.every(mark=>!mark.head));
  assert.equal(game.bolts.length,0);
  if(i===0)Grafts.fire(game,aim);
 }
 assert.equal(game.player.volley,1);assert.equal(game.patternStrokes.length,0);
 assert.ok(hits[0]>0&&hits[1]>hits[0]&&hits[2]>hits[1]);
 assert.ok(Math.abs(start-near.hp-game.attackPower*1.2152)<1e-8);
 assert.equal(far.hp,100);
});
test('breaking a siphon cancels remaining damage and a fresh target begins at the first pulse',()=>{
 for(const cause of ['range','cover','shield','dead','dash']){
  const game=siphonArena(),e=targetAt(game,65);
  Grafts.fire(game,{x:0,y:0});advanceChannel(game,.22);
  const first=100-e.hp;
  if(cause==='range')e.x=game.player.x+200;
  if(cause==='cover')game.beds=[{x:e.x-25,y:e.y-15,w:8,h:30,hp:Infinity}];
  if(cause==='shield')e.shield=true;
  if(cause==='dead')e.hp=0;
  if(cause==='dash')game.player.dashTime=.5;
  const previous=e.hp;advanceChannel(game,.65);
  assert.equal(e.hp,previous);assert.equal(game.patternStrokes.length,0);
  e.hp=0;game.beds=[];game.player.dashTime=0;
  const next=targetAt(game,55);Grafts.fire(game,{x:0,y:0});advanceChannel(game,.22);
  assert.ok(Math.abs(100-next.hp-first)<1e-8);
 }
});
test('siphon range follows the actual caster and respects toolbox reach and facing',()=>{
 const melee=siphonArena('toolbox','bookEcho'),ahead=targetAt(melee,90),back=targetAt(melee,-24);
 Grafts.fire(melee,{x:1,y:0});assert.equal(melee.player.volley,0);
 ahead.x=melee.player.x+30;Grafts.fire(melee,{x:1,y:0});
 assert.equal(melee.patternStrokes[0].latched,ahead);
 assert.equal(melee.swings.length,1);advanceChannel(melee,.22);
 assert.ok(ahead.hp<100);assert.equal(back.hp,100);
 const g=siphonArena(),image={x:85,y:g.player.y,volley:0,until:10},enemy=targetAt(g,95);
 Grafts.cloneFire(g,image);assert.equal(image.volley,0);
 enemy.x=image.x+60;Grafts.cloneFire(g,image);
 assert.equal(image.volley,1);assert.equal(g.patternStrokes[0].latched,enemy);
 advanceChannel(g,.22);assert.ok(enemy.hp<100);
 image.until=g.clock;const before=enemy.hp;advanceChannel(g,.45);assert.equal(enemy.hp,before);
});
test('the wick fusion borrows only other damage for the third pulse and keeps its cap',()=>{
 const trials=[0,.4,20].map(external=>{
  const g=siphonArena('atk20'),e=targetAt(g,70);
  Grafts.fire(g,{x:0,y:0});advanceChannel(g,.44);e.hp-=external;
  const before=e.hp;advanceChannel(g,.22);return before-e.hp;
 });
 assert.ok(Math.abs(trials[1]-trials[0]-.4)<1e-8);
 assert.ok(Math.abs(trials[2]-trials[0]-1.2)<1e-8);
});
