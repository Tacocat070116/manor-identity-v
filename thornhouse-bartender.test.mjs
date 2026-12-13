import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse,buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';
const {Run,Dovlin,Grafts,Equipment,Market,Foes,Smith,RELICS,m}=loadThornhouse('({Run:ThornGame.Run,Dovlin:ThornDovlin,Grafts:ThornGrafts,Equipment:ThornEquipment,Market:ThornMarket,Smith:ThornSmith,Foes:ThornFoes,RELICS:ThornGame.RELICS,m:ThornDungeon.TILE_WIDTH})');
const auto={x:0,y:0},right={x:1,y:0};
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-6,actual+' ≠ '+expected);
function arena(equip=true){
  const g=new Run(2);g.start('bartender');assert.ok(g.offers.includes('dovlin'));
  if(equip)assert.ok(g.choose('dovlin'));else g.phase='play';
  g.beds=[];g.room.drops=[];g.room.clear=true;g.enemies=[];g.enemyStep=()=>{};
  Object.assign(g.player,{x:100,y:150,shoot:0});return g;
}
function dummy(g,x=160,y=150,r=4){
  const e=g.spawn('bud',x,y);Object.assign(e,{hp:200,max:200,r,armor:0});return e;
}
function coinTarget(g,type='mob',x=160){
  const profile=Foes.champions.find(e=>e.rank===type)||Foes.species[0];
  const e=g.spawn(type,x,150,profile);Object.assign(e,{hp:200,max:200,r:4,xp:0,armor:0});return e;
}
const extraCoins=g=>g.room.drops.filter(d=>d.kind==='coin'&&d.source==='dovlin');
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
  const b=launch(g,'shock');near(b.x,100+4*m);advance(g,b.lands);near(200-e.hp,1.4);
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
test('each bottle independently shocks at 0.9, 1.8 and 2.7s, sharing 24% plus 8 points per neighbour',()=>{
  for(const dt of [.013,.12]){
    const g=arena(),a=dummy(g),edge=dummy(g,160+5*m+4),out=dummy(g,160+5*m+4.01);
    const b=launch(g,'shock');advance(g,b.lands+.899,dt);
    near(200-a.hp,1.4);near(edge.hp,200);
    advance(g,b.lands+.9,dt);near(200-a.hp,1.72);near(200-edge.hp,.32);near(out.hp,200);
    edge.x+=20;out.x+=20;
    const second=launch(g,'shock');advance(g,second.lands+3.1,dt);
    near(200-a.hp,1.72+1.4+2*.48+3*.48);near(200-edge.hp,.32);
    assert.equal(g.dovlin.shocks.length,0);
  }
});
test('a burn follows only the directly hit target for three seconds with no landing damage',()=>{
  for(const dt of [.013,.12]){
    const g=arena(),a=dummy(g),nearby=dummy(g,165),b=launch(g,'fire');
    advance(g,b.lands+.249,dt);near(a.hp,200);assert.ok(g.dovlin.heat.has(a));
    a.y+=80;advance(g,b.lands+3.1,dt);
    near(200-a.hp,2*3.8);near(nearby.hp,200);
    assert.equal(g.dovlin.heat.size,0);
    const miss=launch(g,'fire');nearby.y+=40;advance(g,miss.lands+.5,dt);assert.equal(g.dovlin.heat.size,0);
  }
});
test('refreshing burn extends a single tick stream, preserves tiers up to 260% DPS, and starts fresh after expiry',()=>{
  const g=arena(),e=dummy(g),first=launch(g,'fire');
  for(const t of [2,4,6,8]){advance(g,t);launch(g,'fire')}
  advance(g,first.lands+8);const before=e.hp;
  advance(g,first.lands+9);near(before-e.hp,2*2.6);
  advance(g,first.lands+11.1);assert.equal(g.dovlin.heat.size,0);
  const fresh=launch(g,'fire');advance(g,fresh.lands);const hp=e.hp;
  advance(g,fresh.lands+.25);near(hp-e.hp,2*.25);
});
test('blast applies tipsy before the 75% hit, reaches 1m and uses a 0.35–0.65s fuse',()=>{
  for(const distance of [0,2*m,4*m]){
    const g=arena(),x=g.player.x+distance,e=dummy(g,x),edge=dummy(g,x+m+4),out=dummy(g,x+m+4.01);
    const b=launch(g,'blast',right);near(b.burst-b.lands,.35+.30*distance/(4*m));
    g.coinRoll=()=>.9;
    advance(g,b.burst-.001);near(e.hp,200);assert.equal(e.tipsyUntil,undefined);
    advance(g,b.burst);near(200-e.hp,1.5);near(200-edge.hp,1.5);near(out.hp,200);
    near(e.tipsyUntil,b.burst+2);near(edge.tipsyUntil,b.burst+2);near(e.x,x);
  }
});
test('only a damaging euphoric explosion rolls once per eligible target, including when the bottle was switched in flight',()=>{
  const g=arena(),e=coinTarget(g,'mini');
  let rolls=[.1799,0,.18,.1,.5,.05,.999];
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
  for(const expected of [1,3,4]){
    const bottle=launch(g,'blast');advance(g,bottle.burst);
    assert.equal(g.room.drops.length,expected);near(e.tipsyUntil,bottle.burst+2);
  }
  assert.equal(rolls.length,0);
  const blocked=launch(g,'blast',right);e.shield=true;advance(g,blocked.burst);e.shield=false;
  advance(g,e.tipsyUntil+.01);g.damage(e,1);assert.equal(g.room.drops.length,4);
  g.player.x=e.x;g.player.y=e.y;g.collect();assert.equal(g.coins,4);
});
test('euphoric coin budgets match enemy classes, clip the last roll and keep dealing damage after the cap',()=>{
  for(const [type,limit] of [['mob',2],['bud',1],['mini',4],['mid',6],['boss',10]]){
    const g=arena(),e=coinTarget(g,type);g.room.type=type;let rolls=0;
    g.coinRoll=()=>++rolls%2?0:.999;
    const attempts=Math.ceil(limit/2)+2;
    for(let i=0;i<attempts;i++){
      const b=launch(g,'blast');advance(g,b.burst);
      assert.equal(extraCoins(g).length,Math.min(limit,2*(i+1)));
    }
    assert.equal(e.dovlinCoinBudget.limit,limit);
    assert.equal(e.dovlinCoinBudget.generated,limit);
    assert.equal(g.dovlinCoinsGenerated,limit);
    assert.equal(rolls,2*attempts);
    near(200-e.hp,attempts*1.5);
  }
});
test('failed rolls do not spend the budget; generated coins count before collection and never refill on drink reset',()=>{
  const g=arena(),e=coinTarget(g);let rolls=[.18,0,0,0,.999];
  g.coinRoll=()=>{assert.ok(rolls.length,'unexpected coin roll');return rolls.shift()};
  for(const expected of [0,1,2]){
    const b=launch(g,'blast');advance(g,b.burst);
    assert.equal(e.dovlinCoinBudget.generated,expected);
    assert.equal(extraCoins(g).length,expected);
    assert.equal(g.coins,0);
  }
  assert.equal(rolls.length,0);
  rolls.push(0,.999,.18);
  assert.ok(g.dash());advance(g,g.dovlin.swapEnd);Dovlin.finishSwap(g);
  Dovlin.reset(g);e.tipsyUntil=0;e.hp=e.max;e.type='boss';
  assert.equal(e.dovlinCoinBudget.limit,2);
  const b=launch(g,'blast');advance(g,b.burst);
  assert.equal(extraCoins(g).length,2);assert.equal(g.dovlinCoinsGenerated,2);
  g.player.x=e.x;g.player.y=e.y;g.collect();assert.equal(g.coins,2);
  assert.equal(extraCoins(g).length,0);
  const next=launch(g,'blast');advance(g,next.burst);
  assert.equal(extraCoins(g).length,0);assert.equal(g.dovlinCoinsGenerated,2);
  assert.equal(rolls.length,0);
  assert.equal(arena().dovlinCoinsGenerated,0);
});
test('capped explosions preserve the coin draw sequence and later natural kill and prop drops',()=>{
  function sample(limit){
    const g=arena(),e=coinTarget(g),rolls=[],coinRoll=g.coinRoll;
    e.dovlinCoinBudget={limit,generated:0};
    g.coinRoll=()=>{const value=coinRoll();rolls.push(value);return value};
    for(let i=0;i<20;i++){const b=launch(g,'blast');advance(g,b.burst)}
    e.hp=1;const last=launch(g,'blast');advance(g,last.burst);
    for(let i=0;i<10;i++)Market.breakLoot(g,30+i*10,150);
    return {rolls,additional:g.dovlinCoinsGenerated,natural:g.room.drops.filter(d=>d.kind==='coin'&&!d.source)};
  }
  const capped=sample(2),uncapped=sample(1000);
  assert.equal(capped.additional,2);assert.equal(uncapped.additional,4);
  assert.deepEqual(capped.rolls,uncapped.rolls);
  assert.deepEqual(capped.natural,uncapped.natural);
});
test('simultaneous explosions respect separate per-enemy budgets in one update',()=>{
  const g=arena(),a=coinTarget(g),b=coinTarget(g,'mob',180);
  g.coinRoll=()=>0;
  const bottles=Array.from({length:5},()=>launch(g,'blast'));
  assert.ok(bottles.every(b=>b.burst===bottles[0].burst));
  advance(g,bottles[0].burst,.5);
  for(const e of [a,b]){assert.equal(e.dovlinCoinBudget.generated,2);near(200-e.hp,7.5)}
  assert.equal(extraCoins(g).length,4);assert.equal(g.dovlinCoinsGenerated,4);
});
test('a killing explosion can generate its last coins while natural kill and prop drops stay outside the budget',()=>{
  const g=arena(),e=coinTarget(g,'bud');e.hp=1;g.coinRoll=()=>0;
  const b=launch(g,'blast');advance(g,b.burst);
  assert.equal(e.hp,0);assert.equal(e.dovlinCoinBudget.generated,1);
  assert.equal(extraCoins(g).length,1);
  assert.equal(g.room.drops.filter(d=>d.kind==='coin'&&!d.source).length,1);
  Market.breakLoot(g,e.x,e.y);
  assert.equal(g.room.drops.filter(d=>d.kind==='coin'&&!d.source).length,2);
  assert.equal(g.dovlinCoinsGenerated,1);
  g.player.x=e.x;g.player.y=e.y;g.collect();assert.equal(g.coins,3);
  assert.equal(g.dovlinCoinsGenerated,1);
  const other=coinTarget(g,'bud',200),next=launch(g,'blast');advance(g,next.burst);
  assert.equal(other.dovlinCoinBudget.generated,1);assert.equal(g.dovlinCoinsGenerated,2);
});
test('zero damage and shields never roll coins; boss phase changes preserve the existing budget',()=>{
  const g=arena(),e=coinTarget(g,'boss');let rolls=0;
  g.coinRoll=()=>{rolls++;return 0};
  const empty=launch(g,'blast');empty.power=0;advance(g,empty.burst);
  assert.equal(rolls,0);assert.equal(e.dovlinCoinBudget,undefined);
  const blocked=launch(g,'blast');e.shield=true;advance(g,blocked.burst);e.shield=false;
  assert.equal(rolls,0);assert.equal(e.dovlinCoinBudget,undefined);
  const first=launch(g,'blast');advance(g,first.burst);
  assert.equal(e.dovlinCoinBudget.generated,1);
  g.floor=2;e.hp=Math.ceil(e.max*2/3)+1;
  const phase=launch(g,'blast');advance(g,phase.burst);
  assert.equal(e.shield,true);assert.equal(e.summoned,1);
  assert.equal(e.dovlinCoinBudget.generated,2);assert.equal(e.dovlinCoinBudget.limit,10);
  e.shield=false;e.hp=e.max;Dovlin.reset(g);
  const after=launch(g,'blast');advance(g,after.burst);
  assert.equal(e.dovlinCoinBudget.generated,3);assert.equal(g.dovlinCoinsGenerated,3);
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

function engravedArena(){
  const g=arena();
  assert.ok(buyTestEngraving(g,Smith,'engravedDovlin'));
  return g;
}
test('engraving throws one random secondary on the same volley, at 110% flight speed with the original fuse',()=>{
  const g=engravedArena(),plain=arena();
  dummy(g);dummy(plain);
  const original=launch(plain,'blast');
  for(const [i,roll] of [0,.34,.999].entries()){
    g.rng=()=>roll;const main=launch(g,'blast');
    advance(g,main.start+.399);
    assert.deepEqual([...g.dovlin.bottles],[main]);
    advance(g,main.start+.4);
    const extra=g.dovlin.bottles.at(-1);
    assert.ok(extra.extra);near(extra.start-main.start,.4);
    near(main.lands-main.start,(original.lands-original.start)/1.1);
    near(main.burst-main.lands,original.burst-original.lands);
    near(extra.lands,main.lands+.4);near(extra.burst,main.burst+.4);assert.equal(extra.mode,Dovlin.modes[i]);assert.equal(main.mode,'blast');
    assert.equal(main.attack,extra.attack);near(extra.power,main.power*.30);
    near(g.player.volley,i+1);near(g.player.shoot,1/1.8);
    advance(g,g.clock+1.3);
  }
});
test('continuous fire releases one extra per main throw without delaying the next basic attack',()=>{
  for(const frame of [.013,.03]){
    const g=engravedArena();dummy(g);g.rng=()=>0;
    const seen=new Set();
    while(g.clock<3){
      g.step(frame);
      for(const b of g.dovlin.bottles)seen.add(b);
    }
    const bottles=[...seen],main=bottles.filter(b=>!b.extra);
    assert.equal(main.length,6);
    for(const [i,b] of main.entries()){
      assert.ok(Math.abs(b.start-main[0].start-i/1.8)<frame+1e-8);
      if(i===main.length-1)break;
      const extra=bottles.filter(other=>other.extra&&other.attack===b.attack);
      assert.equal(extra.length,1);near(extra[0].start,b.start+.4);
    }
  }
});
test('a pending bottle follows game time, leaves the current hand and stays in the room of its volley',()=>{
  const g=engravedArena();dummy(g);g.rng=()=>.5;
  const main=launch(g,'shock');
  advance(g,.35);
  g.phase='reward';g.step(2);near(g.clock,.35);
  assert.equal(g.dovlin.bottles.length,0);
  g.phase='play';g.player.y+=12;
  assert.ok(g.dash());
  for(let i=0;i<5;i++)g.step(.01);
  const extra=g.dovlin.bottles.at(-1);
  near(extra.start,.4);near(extra.origin.y,162);
  near(extra.x,main.x);near(extra.y,main.y);near(main.attack.origin.y,150);
  assert.equal(extra.mode,'fire');assert.equal(g.player.volley,1);
  advance(g,1);Dovlin.finishSwap(g);
  launch(g,'blast');g.enter(g.roomId);
  advance(g,1.4);assert.equal(g.dovlin.bottles.length,0);
});
test('both shock bottles split their own pool out to the seven-metre edge and stop on source death',()=>{
  const g=engravedArena(),center=dummy(g),edge=dummy(g,160+7*m+4),out=dummy(g,160+7*m+4.01);
  g.rng=()=>0;const b=launch(g,'shock');
  advance(g,b.lands);near(200-center.hp,g.attackPower*.70);
  assert.equal(g.dovlin.shocks.length,1);
  advance(g,b.lands+.4);near(200-center.hp,g.attackPower*.70*1.3);
  assert.equal(g.dovlin.shocks.length,2);
  advance(g,b.lands+.9);near(200-edge.hp,g.attackPower*(.24+.12)/2);
  advance(g,b.lands+1.3);near(200-edge.hp,g.attackPower*(.24+.12)/2*1.3);near(out.hp,200);
  near(200-center.hp,g.attackPower*(.70+.18)*1.3);
  center.hp=0;const hp=edge.hp;advance(g,b.lands+3);near(edge.hp,hp);assert.equal(g.dovlin.shocks.length,0);
});
test('one engraved burn keeps full damage for three seconds after a main hit then uses 30% on the extended tail',()=>{
  for(const frame of [.017,.14]){
    const g=engravedArena(),e=dummy(g);g.rng=()=>.5;
    const fireDamage=[];const damage=g.damage.bind(g);
    g.damage=(enemy,amount,melee,pin,source)=>{
      if(source==='dovlinFire')fireDamage.push(amount);
      return damage(enemy,amount,melee,pin,source);
    };
    const sum=()=>fireDamage.reduce((a,b)=>a+b,0)/g.attackPower;
    // First only the secondary is fire. The main upgrades it from 30% mid-tick.
    const first=launch(g,'shock'),start=first.lands+.4;advance(g,start+.31,frame);
    const main=launch(g,'fire');advance(g,main.lands,frame);
    const up=main.lands-start;
    for(const t of [2,4,6,8]){
      advance(g,start+t,frame);launch(g,'shock');
    }
    const integral=(from,to)=>{
      let total=0;
      for(let i=0;i<=10;i++){
        const span=Math.max(0,Math.min(to,i===10?to:(i+1)*.7)-Math.max(from,i*.7));
        total+=span*Math.min(3,1+i*.20);
      }
      return total;
    };
    const expected=t=>.30*integral(0,up)+integral(up,up+3)+.30*integral(up+3,t);
    advance(g,start+8.25,frame);
    near(sum(),expected(8.25));assert.equal(g.dovlin.heat.size,1);
    const before=sum();advance(g,start+9.25,frame);
    near(sum()-before,3*.30);
    advance(g,start+12,frame);assert.equal(g.dovlin.heat.size,0);
  }
});
test('only the engraved main explosion rolls 1–3 coins per target; both reach 1.2 metres',()=>{
  for(const [roll,amount] of [[0,1],[.34,2],[.999,3]]){
    const g=engravedArena(),e=coinTarget(g,'boss'),edge=coinTarget(g,'mini',160+1.2*m+4);
    const outside=coinTarget(g,'mob',160+1.2*m+4.01);g.rng=()=>.9;g.room.type='boss';
    let rolls=0;g.coinRoll=()=>++rolls%2?.179:roll;
    const b=launch(g,'blast');advance(g,b.burst);
    for(const hit of [e,edge])near(200-hit.hp,g.attackPower*.75);
    advance(g,b.burst+.4);
    for(const hit of [e,edge]){near(200-hit.hp,g.attackPower*.75*1.3);near(hit.tipsyUntil,b.burst+.4+2)}
    near(e.dovlinCoinBudget.generated,amount);near(edge.dovlinCoinBudget.generated,amount);assert.equal(rolls,4);
    near(outside.hp,200);assert.equal(outside.dovlinCoinBudget,undefined);
    g.coinRoll=()=>.18;const next=launch(g,'blast');advance(g,next.burst+.4);
    near(e.dovlinCoinBudget.generated,amount);
  }
});

test('room budgets are shared across a wave, summons and engraving, persist on return and start fresh in another room',()=>{
  for(const [type,limit] of [['normal',4],['mini',4],['mid',6],['boss',10]]){
    const g=arena(),room=g.room;
    room.type=type;
    // Leave one room coin available before collecting any drops.
    const e=coinTarget(g,type==='normal'?'mob':type);
    g.coinRoll=()=>0;
    for(let i=0;i<limit-1;i++){
      const target=i===limit-2?e:coinTarget(g,'bud');
      g.enemies=[target];
      const b=launch(g,'blast');advance(g,b.burst);
    }
    assert.equal(room.dovlinCoinsGenerated,limit-1);
    assert.equal(e.dovlinCoinBudget.generated,1);
    assert.ok(buyTestEngraving(g,Smith,'engravedDovlin'));
    g.rng=()=>.9;
    const wave=coinTarget(g,'mob',170);
    let rolls=0;g.coinRoll=()=>++rolls%2?0:.999;
    const b=launch(g,'blast');advance(g,b.burst+.4);
    assert.equal(e.dovlinCoinBudget.generated,2);
    assert.equal(wave.dovlinCoinBudget.generated,0);
    assert.equal(room.dovlinCoinsGenerated,limit);
    assert.equal(extraCoins(g).length,limit);
    const other=g.rooms.find(r=>r.id!==room.id);other.clear=true;
    for(const dest of [other,room]){
      g.enter(dest.id);Object.assign(g.player,{x:100,y:150});
      coinTarget(g);const shot=launch(g,'blast');advance(g,shot.burst+.4);
    }
    assert.equal(other.dovlinCoinsGenerated,2);
    assert.equal(room.dovlinCoinsGenerated,limit);
    assert.equal(g.dovlinCoinsGenerated,limit+2);
  }
});

test('a lethal secondary blast pays only the natural kill drop',()=>{
  const g=engravedArena(),e=coinTarget(g);g.rng=()=>.99;g.coinRoll=()=>0;
  const main=launch(g,'fire');advance(g,main.start+.4);
  const extra=g.dovlin.bottles.find(b=>b.extra);
  // Move the main burn target clear of the blast, then present a fresh target at impact.
  e.y=220;
  const target=coinTarget(g);target.hp=.3;
  advance(g,extra.burst);
  assert.equal(target.hp,0);assert.equal(target.dovlinCoinBudget,undefined);
  assert.equal(g.dovlinCoinsGenerated,0);assert.equal(extraCoins(g).length,0);
  assert.equal(g.room.drops.filter(d=>d.kind==='coin'&&!d.source).length,1);
});

test('wallet size never changes the main or secondary damage, cadence or ability to switch',()=>{
  for(const make of [arena,engravedArena])for(const wallet of [0,20,100,200]){
    const g=make(),e=dummy(g);g.coins=wallet;g.rng=()=>.9;g.coinRoll=()=>.99;
    const b=launch(g,'shock');
    assert.ok(g.dash());advance(g,b.start+.45);Dovlin.finishSwap(g);
    assert.equal(g.dovlin.mode,'fire');
    advance(g,b.lands+3);
    const explosion=make===engravedArena?.75*.30:0;
    near(200-e.hp,g.attackPower*(1.42+explosion));
    assert.equal(g.player.volley,1);near(g.dovlin.nextThrow-b.start,1/1.8);
    assert.equal(g.coins,wallet);
  }
});

test('damage at 100 attack matches the group shock pools, the first full burn and the seven-second tier boundary',()=>{
  for(const [make,share,fullBurn] of [[arena,12,380],[engravedArena,15,400]]){
    const g=make();g.player.power=100;g.rng=()=>.99;
    const enemies=[160,175,190,205].map(x=>coinTarget(g,'mob',x));
    const main=launch(g,'shock');advance(g,main.lands+.9);
    const extra=make===engravedArena?22.5:0;
    near(200-enemies[0].hp,70+share+extra);
    near(200-enemies[1].hp,share+extra);
    const h=make(),target=dummy(h);h.player.power=100;target.hp=target.max=1000;
    h.rng=()=>0; // The extra shock has its own damage channel.
    let fire=0;const damage=h.damage.bind(h);
    h.damage=(enemy,n,melee,pin,source)=>{
      if(source==='dovlinFire')fire+=n;
      return damage(enemy,n,melee,pin,source);
    };
    const bottle=launch(h,'fire');advance(h,bottle.lands+3.01);
    near(fire,fullBurn);assert.equal(h.dovlin.heat.size,0);
  }
  assert.equal(Dovlin.burnTier(6.99),9);assert.equal(Dovlin.burnTier(7),10);
});

test('old lighter extends full-strength and secondary fire windows without double-scaling or boosting explosions',()=>{
  for(const engraved of [false,true]){
    const g=engraved?engravedArena():arena();
    g.phase='reward';g.offers=['utility48'];assert.ok(g.choose('utility48'));
    assert.equal(g.inventory.dovlin,1);
    const e=dummy(g);g.rng=()=>.5;  // Secondary fire lands 0.4s after the main.
    const bottle=launch(g,'fire');advance(g,bottle.lands+1);
    const h=g.dovlin.heat.get(e);near(h.duration,4);near(h.fullUntil,bottle.lands+4);
    near(h.until,bottle.lands+4+(engraved?.4:0));
    advance(g,bottle.lands+4);near(200-e.hp,g.attackPower*1.3*(engraved?5.9:5.52));
    if(engraved){
      const hp=e.hp;advance(g,bottle.lands+4.4);
      near(hp-e.hp,g.attackPower*1.3*.30*(.2*2+.2*2.2));
    }
    assert.equal(g.dovlin.heat.size,0);
    g.rng=()=>.999;const hp=e.hp,blast=launch(g,'blast');advance(g,blast.burst+.4);
    near(hp-e.hp,g.attackPower*.75*(engraved?1.3:1));
  }
});
