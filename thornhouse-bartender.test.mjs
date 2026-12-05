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
test('only the bottles acquire targets through both kinds of cover; acquisition and retention respect the 3.5/4m bands',()=>{
  const g=arena(),e=dummy(g,100+3.5*m+4);
  g.beds=[{x:135,y:110,w:15,h:80,hp:Infinity},{x:163,y:110,w:15,h:80,hp:2}];
  assert.equal(Grafts.targetPlan(g,auto).target,e);
  e.x+=.01;assert.equal(Grafts.targetPlan(g,auto).target,null);g.attackTarget=e;
  e.x=100+4*m+4;assert.equal(Grafts.targetPlan(g,auto).target,e);
  const b=launch(g,'shock');near(b.x,100+4*m);advance(g,b.lands);near(200-e.hp,1.6);
  assert.equal(g.beds[1].hp,2);
  e.x+=.01;assert.equal(Grafts.targetPlan(g,auto).target,null);
  e.x=190;delete g.inventory.dovlin;assert.equal(Grafts.targetPlan(g,auto).target,null);
});
test('fixed 1.8 throws per second ignores haste and does not bank idle time',()=>{
  for(const frame of [1/30,1/60,.013]){
    const g=arena();g.player.interval=.1;g.smithRanks.haste=3;g.talents.focus=5;
    g.foods.food06=3;g.forkHasteUntil=100;g.forkHaste=.5;
    near(g.attackInterval,1/1.8);
    for(let i=0;i<100;i++)g.step(frame);
    dummy(g);const start=g.clock;
    while(g.clock<start+9.9)g.step(Math.min(.033,frame));
    assert.equal(g.player.volley,18);
  }
});
test('each bottle independently shocks at 0.9, 1.8 and 2.7s, sharing 30% plus 10 points per neighbour',()=>{
  for(const dt of [.013,.12]){
    const g=arena(),a=dummy(g),edge=dummy(g,160+5*m+4),out=dummy(g,160+5*m+4.01);
    const b=launch(g,'shock');advance(g,b.lands+.899,dt);
    near(200-a.hp,1.6);near(edge.hp,200);
    advance(g,b.lands+.9,dt);near(200-a.hp,2);near(200-edge.hp,.4);near(out.hp,200);
    edge.x+=20;out.x+=20;
    const second=launch(g,'shock');advance(g,second.lands+3.1,dt);
    near(200-a.hp,2+1.6+2*.6+3*.6);near(200-edge.hp,.4);
    assert.equal(g.dovlin.shocks.length,0);
  }
});
test('a burn follows only the directly hit target for three seconds with no landing damage',()=>{
  for(const dt of [.013,.12]){
    const g=arena(),a=dummy(g),nearby=dummy(g,165),b=launch(g,'fire');
    advance(g,b.lands+.249,dt);near(a.hp,200);assert.ok(g.dovlin.heat.has(a));
    a.y+=80;advance(g,b.lands+3.1,dt);
    near(200-a.hp,2*1.2*(.7*(1+1.2+1.4+1.6)+.2*1.8));near(nearby.hp,200);
    assert.equal(g.dovlin.heat.size,0);
    const miss=launch(g,'fire');nearby.y+=40;advance(g,miss.lands+.5,dt);assert.equal(g.dovlin.heat.size,0);
  }
});
test('refreshing burn extends a single tick stream, preserves tiers up to +200%, and starts fresh after expiry',()=>{
  const g=arena(),e=dummy(g),first=launch(g,'fire');
  for(const t of [2,4,6,8]){advance(g,t);launch(g,'fire')}
  advance(g,first.lands+8);const before=e.hp;
  advance(g,first.lands+9);near(before-e.hp,2*3.6);
  advance(g,first.lands+11.1);assert.equal(g.dovlin.heat.size,0);
  const fresh=launch(g,'fire');advance(g,fresh.lands);const hp=e.hp;
  advance(g,fresh.lands+.25);near(hp-e.hp,2*1.2*.25);
});
test('blast applies tipsy before the 90% hit, reaches 1m and uses a 0.35–0.65s fuse',()=>{
  for(const distance of [0,2*m,4*m]){
    const g=arena(),x=g.player.x+distance,e=dummy(g,x),edge=dummy(g,x+m+4),out=dummy(g,x+m+4.01);
    const b=launch(g,'blast',right);near(b.burst-b.lands,.35+.30*distance/(4*m));
    g.coinRoll=()=>.9;
    advance(g,b.burst-.001);near(e.hp,200);assert.equal(e.tipsyUntil,undefined);
    advance(g,b.burst);near(200-e.hp,1.8);near(200-edge.hp,1.8);near(out.hp,200);
    near(e.tipsyUntil,b.burst+2);near(edge.tipsyUntil,b.burst+2);near(e.x,x);
  }
});
test('only a damaging euphoric explosion rolls once per eligible target, including when the bottle was switched in flight',()=>{
  const g=arena(),e=dummy(g);
  let rolls=[.2599,0,.26,.1,.5,.05,.999];
  g.coinRoll=()=>{assert.ok(rolls.length,'unexpected coin roll');return rolls.shift()};
  const first=launch(g,'blast');
  assert.ok(g.dash());advance(g,first.burst);Dovlin.finishSwap(g);
  assert.equal(g.dovlin.mode,'shock');assert.equal(g.room.drops.length,1);
  const previousExpiry=e.tipsyUntil;
  const shock=launch(g,'shock');advance(g,shock.lands);
  const fire=launch(g,'fire');advance(g,fire.lands+.95);
  assert.ok(g.clock<previousExpiry);assert.ok(g.dovlin.heat.has(e));
  g.damage(e,1);g.damage(e,1,false,0,'book');
  assert.equal(g.room.drops.length,1);assert.equal(rolls.length,5);
  for(const expected of [1,3,6]){
    const bottle=launch(g,'blast');advance(g,bottle.burst);
    assert.equal(g.room.drops.length,expected);near(e.tipsyUntil,bottle.burst+2);
  }
  assert.equal(rolls.length,0);
  const blocked=launch(g,'blast',right);e.shield=true;advance(g,blocked.burst);e.shield=false;
  advance(g,e.tipsyUntil+.01);g.damage(e,1);assert.equal(g.room.drops.length,6);
  g.player.x=e.x;g.player.y=e.y;g.collect();assert.equal(g.coins,6);
});
test('0.45s swap freezes actions, preserves released effects and cycles bottles',()=>{
  const g=arena(),e=dummy(g);g.points=1;
  launch(g,'shock');assert.ok(g.dash());assert.equal(g.dash(),false);
  const x=g.player.x;g.player.shoot=0;
  assert.equal(g.tool(),false);assert.equal(g.learn('aim'),false);
  for(let i=0;i<14;i++)g.step(.03,{x:1,ax:1});
  near(g.player.x,x);near(g.clock,.42);assert.equal(g.player.volley,1);assert.ok(e.hp<200);
  assert.equal(g.dovlin.mode,'shock');g.phase='reward';g.step(2,{x:1});near(g.clock,.42);g.phase='play';
  g.step(.03,{x:1,ax:1});assert.equal(g.swapping,false);near(g.player.x,x);assert.equal(g.dovlin.mode,'fire');
  assert.equal(g.dovlin.bottles.at(-1).mode,'fire');g.step(.02,{x:1});assert.ok(g.player.x>x);
  for(const next of ['blast','shock']){assert.ok(g.dash());for(let i=0;i<15;i++)g.step(.03);assert.equal(g.dovlin.mode,next)}
});
test('moving out of the landing point dodges a throw; changing rooms clears status effects',()=>{
  const g=arena(),e=dummy(g);const b=launch(g,'shock');e.y+=32;advance(g,b.lands+.5);near(e.hp,200);
  const f=launch(g,'fire');advance(g,f.lands+.3);assert.equal(g.dovlin.heat.size,1);
  g.enter(g.roomId);
  assert.equal(g.dovlin.mode,'fire');for(const key of ['bottles','shocks','effects'])assert.equal(g.dovlin[key].length,0);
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
