import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';
const {Run,Dovlin,Grafts,Equipment,RELICS,m}=loadThornhouse('({Run:ThornGame.Run,Dovlin:ThornDovlin,Grafts:ThornGrafts,Equipment:ThornEquipment,RELICS:ThornGame.RELICS,m:ThornDungeon.TILE_WIDTH})');
const auto={x:0,y:0},right={x:1,y:0};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,actual+' ≠ '+expected);
function arena(equip=true){
  const g=new Run(2);g.start('bartender');assert.ok(g.offers.includes('dovlin'));
  if(equip)assert.ok(g.choose('dovlin'));else g.phase='play';
  g.beds=[];g.room.drops=[];g.room.clear=true;g.enemies=[];g.enemyStep=()=>{};
  Object.assign(g.player,{x:100,y:150,shoot:0});return g;
}
function dummy(g,x=160,y=150,r=4){
  const e=g.spawn('bud',x,y);Object.assign(e,{hp:200,max:200,r});return e;
}
function advance(g,to,frame=.017){
  while(g.clock<to-1e-10){
    const dt=Math.min(frame,to-g.clock);g.clock+=dt;Dovlin.update(g,dt);
  }
}
function launch(g,mode,aim=auto){
  g.dovlin.mode=mode;g.player.shoot=0;Grafts.fire(g,aim);return g.dovlin.bottles.at(-1);
}
test('exclusive replaces held weapons through confirmation and excludes all later attack relics, including rerolls',()=>{
  const g=arena(false);g.offers=['thorn'];g.phase='reward';assert.ok(g.choose('thorn'));near(g.attackPower,3);
  g.phase='reward';g.offers=['dovlin'];assert.equal(g.choose('dovlin'),false);
  assert.ok(g.choose('dovlin',{replace:['thorn']}));near(g.attackPower,2);
  assert.equal(Equipment.weapon(g),'dovlin');assert.equal(g.inventory.thorn,undefined);assert.equal(g.inventory.seed,undefined);
  for(const [id,r] of Object.entries(RELICS))if(r.category==='attack')assert.equal(g.canChoose(id),false,id);
  for(let i=0;i<25;i++)assert.ok(g.drawRewards().every(id=>RELICS[id]?.category!=='attack'));
  const other=new Run(43);other.start('knight');assert.equal(other.canChoose('dovlin'),false);
});
test('only the bottles acquire targets through both kinds of cover; acquisition and retention respect the 4.5/5m bands',()=>{
  const g=arena(),e=dummy(g,100+4.5*m+4);
  g.beds=[{x:135,y:110,w:15,h:80,hp:Infinity},{x:163,y:110,w:15,h:80,hp:2}];
  assert.equal(Grafts.targetPlan(g,auto).target,e);
  e.x+=.01;assert.equal(Grafts.targetPlan(g,auto).target,null);g.attackTarget=e;
  e.x=100+5*m+4;assert.equal(Grafts.targetPlan(g,auto).target,e);
  const b=launch(g,'shock');near(b.x,100+5*m);advance(g,b.lands);near(200-e.hp,1.6);
  assert.equal(g.beds[1].hp,2);
  e.x+=.01;assert.equal(Grafts.targetPlan(g,auto).target,null);
  e.x=190;delete g.inventory.dovlin;assert.equal(Grafts.targetPlan(g,auto).target,null);
});
test('one direct hit and five shared shocks, reacquiring nearby enemies each tick, regardless of update cadence',()=>{
  for(const dt of [.013,.12]){
    const g=arena(),source=dummy(g),neighbor=dummy(g,160+4*m),outside=dummy(g,320);
    g.book={id:'bookMark',rank:1};const b=launch(g,'shock');
    advance(g,b.lands+.449,dt);near(200-source.hp,1.6);near(200-neighbor.hp,0);
    advance(g,b.lands+.45,dt);near(200-source.hp,2.4);near(200-neighbor.hp,.8);
    neighbor.x=395;
    advance(g,b.lands+2.7,dt);near(200-source.hp,8.8);near(200-outside.hp,0);
    near(600-source.hp-neighbor.hp-outside.hp,9.6);assert.equal(g.dovlin.shocks.length,0);assert.equal(g.bookMarkCount,1);
  }
});
test('fire has no landing hit, overlapping pools sustain a single burn to its cap; exiting resets it',()=>{
  const g=arena(),e=dummy(g),b=launch(g,'fire'),land=b.lands;
  advance(g,land);near(e.hp,200);advance(g,land+.249);near(e.hp,200);
  // Identical landing points. A new bottle every two seconds bridges the three-second pools.
  for(let i=1;i<=6;i++){advance(g,2*i);launch(g,'fire')}
  advance(g,land+12);near(200-e.hp,2*1.2*2*(1+1.2+1.4+1.6+1.8+2));
  const capped=e.hp;advance(g,land+12.25);near(capped-e.hp,1.2);
  e.y+=1.25*m+e.r+.01;advance(g,land+12.55);const left=e.hp;
  assert.equal(g.dovlin.heat.has(e),false);advance(g,land+12.8);near(e.hp,left);
  e.y=150;advance(g,land+13.06);near(left-e.hp,.6);
});
test('an isolated pool lasts exactly three seconds and does not reach past its radius plus the hurtbox',()=>{
  const g=arena(),target=dummy(g),edge=dummy(g,160+1.25*m+4),outside=dummy(g,edge.x+.001);
  const b=launch(g,'fire');advance(g,b.lands+4);
  for(const e of [target,edge])near(200-e.hp,2*1.2*(2+1.2));
  near(outside.hp,200);assert.equal(g.dovlin.zones.length,0);assert.equal(g.dovlin.heat.size,0);
});
test('blast waits for the distance-based fuse, deals 130% once in 1m, and pushes 0.3m without crossing cover',()=>{
  for(const distance of [0,2.5*m,5*m]){
    const g=arena(),x=g.player.x+distance,e=dummy(g,x),edge=dummy(g,x+m+4),outside=dummy(g,x+m+4.01);
    const b=launch(g,'blast',right);near(b.burst-b.lands,.25+.2*distance/(5*m));
    advance(g,b.burst-.001);near(e.hp,200);near(edge.hp,200);
    advance(g,b.burst+.3);near(200-e.hp,2.6);near(200-edge.hp,2.6);near(outside.hp,200);
    near(e.x-x,.3*m);near(edge.x-(x+m+4),.3*m);
  }
  const g=arena(),e=dummy(g);g.beds=[{x:e.x+6,y:e.y-12,w:2,h:24,hp:Infinity}];
  const b=launch(g,'blast');advance(g,b.burst+.2);assert.ok(e.x+e.r<=g.beds[0].x);
});
test('0.35s swap freezes player actions, preserves effects already released, and resumes with the next bottle',()=>{
  const g=arena(),e=dummy(g);g.points=1;
  launch(g,'shock');assert.ok(g.dash());assert.equal(g.dash(),false);
  const x=g.player.x,initialInvul=g.player.invul;g.player.shoot=0;
  assert.equal(g.tool(),false);assert.equal(g.learn('aim'),false);
  for(let i=0;i<10;i++)g.step(.033,{x:1,ax:1});
  near(g.player.x,x);near(g.clock,.33);assert.equal(g.player.volley,1);assert.ok(e.hp<200);
  assert.equal(g.dovlin.mode,'shock');assert.ok(g.player.invul<=initialInvul);
  g.phase='reward';g.step(2,{x:1});near(g.clock,.33);g.phase='play';
  g.step(.02,{x:1,ax:1});assert.equal(g.swapping,false);near(g.player.x,x);assert.equal(g.dovlin.mode,'fire');
  assert.equal(g.dovlin.bottles.at(-1).mode,'fire');g.step(.02,{x:1});assert.ok(g.player.x>x);
  for(const next of ['blast','shock']){assert.ok(g.dash());for(let i=0;i<11;i++)g.step(.033);assert.equal(g.dovlin.mode,next)}
});
test('bottles land where aimed even if the target moves; rooms clear attacks while preserving the equipped mode',()=>{
  const g=arena(),e=dummy(g);const b=launch(g,'shock');e.y+=32;advance(g,b.lands+.5);near(e.hp,200);
  const f=launch(g,'fire');advance(g,f.lands+.3);assert.equal(g.dovlin.zones.length,1);
  g.enter(g.roomId);
  assert.equal(g.dovlin.mode,'fire');for(const key of ['bottles','zones','shocks','effects'])assert.equal(g.dovlin[key].length,0);
  assert.equal(g.dovlin.heat.size,0);assert.equal(arena().dovlin.mode,'shock');
});
test('vertical Dovlin throws keep the release hand after the bartender turns, and land on the original aim line',()=>{
  for(const face of [-1,1])for(const direction of [-1,1]){
    const g=arena(),p=g.player;p.face=face;
    const b=launch(g,'blast',{x:0,y:direction});
    assert.equal(b.face,face);
    p.face=-face;
    assert.equal(b.face,face);
    near(b.x,p.x);assert.ok((b.y-p.y)*direction>0);
    near(b.attack.origin.x,100);near(b.attack.origin.y,150);
  }
});
