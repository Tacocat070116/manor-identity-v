import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loadThornhouse,buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';
const {Run,K,Field,Grafts,Attacks,Smith}=loadThornhouse('({Run:ThornGame.Run,K:ThornKnight,Field:ThornFieldRelics,Grafts:ThornGrafts,Attacks:ThornAttacks,Smith:ThornSmith})');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function game(){
  const g=new Run(173);g.start('knight');g.offers=['honorSword'];assert.ok(g.choose('honorSword'));
  g.beds=[];g.player.invul=0;g.player.shoot=1000;g.enemyStep=()=>{};g.events=[];return g;
}
function spawn(g,hp,max=hp){const e=g.spawn('bud',300+g.enemies.length*10,g.player.y);Object.assign(e,{hp,max,baseMax:max,xp:0,armor:0});return e}
function until(g,t){while(g.phase==='play'&&g.clock<t-1e-8)g.step(Math.min(1/60,t-g.clock))}
const strikes=g=>g.events.filter(e=>e.type==='duelStrike').length;
test('only knight can take the sword; original dash works without it; no engraving offered as a reward',()=>{
  const other=new Run(1);other.start('gardener');assert.equal(other.canChoose('honorSword'),false);
  const g=new Run(1);g.start('knight');assert.ok(g.canChoose('honorSword'));g.phase='play';assert.ok(g.dash());assert.ok(g.player.dashTime>0);assert.ok(!g.hall);
  const k=game();assert.equal(k.canChoose('honorSword'),false);assert.equal(k.exclusiveOffer,undefined);
});
const left=g=>g.hall.hearts;
function recorded(hp,attack,count,prior=0){
  for(let i=0;i<count;i++)prior+=Math.max(0,hp-prior)*.03+attack*1.35;
  return prior;
}
test('seven-second hall grants exactly two independent hearts even at fractional life, then starts a twenty-second cooldown',()=>{
  const g=game(),p=g.player;p.hp=.25;spawn(g,200);
  assert.ok(g.dash());near(p.hp,.25);near(p.max,4);near(left(g),2);near(p.invul,0);
  const x=p.x;g.step(.02,{x:1});assert.ok(p.x>x);until(g,6.999);near(left(g),2);near(strikes(g),0);
  until(g,7);assert.equal(g.hall,null);near(g.hallAfter.unused,2);near(p.dashCD,20);near(p.hp,.25);
  until(g,26.999);assert.equal(g.dash(),false);until(g,27);assert.ok(g.dash());near(left(g),2);
});
test('an invalid target costs nothing; low HP permits two overlapping six-hit series but never a third',()=>{
  const g=game();g.player.hp=.5;assert.ok(g.dash());assert.equal(g.dash(),false);
  const dead=spawn(g,0,400),shield=spawn(g,150,300);shield.shield=true;assert.equal(g.dash(),false);near(left(g),2);
  const a=spawn(g,60,200),b=spawn(g,98,100);assert.ok(g.dash());assert.ok(g.dash());assert.equal(g.dash(),false);
  near(left(g),0);assert.equal(g.hall.series.length,2);assert.equal(g.hall.records.size,1);
  near(g.hall.records.get(a).duels,2);near(g.player.hp,.5);
  until(g,.115);near(strikes(g),2);near(a.hp,60);
  let pending=recorded(60,2,2);near(g.hall.records.get(a).damage,pending);
  g.damage(a,20);g.player.power=3;g.talents.aim=1;near(g.attackPower,3.18);
  until(g,.72);pending=recorded(40,3.18,10,pending);near(strikes(g),12);
  near(g.hall.records.get(a).damage,pending);near(a.hp,40);near(b.hp,98);near(dead.hp,0);near(shield.hp,150);
  until(g,7);near(a.hp,0);near(g.player.hp,.5);const kills=g.kills;K.tick(g);near(g.kills,kills);
});
test('attack twice, attack/guard in either order, or guard twice share the same two hearts',()=>{
  for(const plan of ['AA','AD','DA','DD']){
    const g=game(),p=g.player,e=spawn(g,300);p.hp=p.max=8;g.dash();
    for(const [i,use] of [...plan].entries()){
      if(use==='A')assert.ok(g.dash());
      else{p.invul=0;g.hurt('contact',e);assert.ok(p.invul>0);g.hurt('contact',e)}
      near(left(g),1-i);near(p.hp,8);
    }
    assert.equal(g.dash(),false);p.invul=0;g.hurt('contact',e);near(p.hp,7);near(left(g),0);
    until(g,.8);near(strikes(g),[...plan].filter(x=>x==='A').length*6);
    near(e.hp,300);const pending=g.hall.records.get(e)?.damage||0;
    until(g,7);near(e.hp,300-pending);near(p.hp,7);
  }
});
test('only accepted duels start a separate bloom, including back-to-back presses',()=>{
  const g=game();g.dash();assert.equal(g.dash(),false);near(g.hall.pledges.length,0);
  spawn(g,300);g.dash();g.step(.03,{x:1});g.dash();
  const [first,second]=g.hall.pledges;
  near(first.at,0);near(second.at,.03);assert.ok(second.origin.x>first.origin.x);
  assert.equal(g.dash(),false);until(g,7);
  near(g.hallAfter.pledges.length,2);assert.equal(g.hallAfter.pledges[0],first);
  const k=game(),foe=spawn(k,300);k.dash();k.hurt('contact',foe);k.dash();
  near(k.hall.pledges.length,1);until(k,7);near(k.hallAfter.pledges.length,1);
});
test('honor defense follows invulnerability, wards, buckler and mitigation; one heart only blocks up to one',()=>{
  const g=game(),p=g.player,e=spawn(g,100);g.dash();
  p.invul=.25;g.hurt('contact',e);near(left(g),2);
  p.invul=0;p.ward=.5;p.wardUntil=2;g.hurt('contact',e,.25);near(left(g),2);near(p.hp,4);
  p.invul=0;g.room.clear=false;g.pendants.pendant05=1;g.hurt('contact',e,.5);near(left(g),2);
  g.inventory.survival18=1;p.invul=0;p.ward=.5;p.wardUntil=2;g.hurt('contact',e,.75);
  near(left(g),1);near(p.hp,4);assert.ok(p.invul>0);assert.equal(g.passiveHitUntil,0);
  g.hurt('contact',e);near(left(g),1);
  p.invul=0;g.hurt('contact',e,2.5);near(left(g),0);near(p.hp,2.5);
  near(g.passiveHitUntil,g.clock+4);assert.equal(p.hitTone,'health');
  const k=game(),v=spawn(k,110);k.dash();k.hurt('contact',v,2);near(left(k),1);near(k.player.hp,3);
});
test('normal movement and basic attacks continue during a duel; recorded hits do not trigger spellbooks or extra hits',()=>{
  const g=game(),e=spawn(g,400),other=spawn(g,90);g.phase='reward';g.offers=['bookEcho'];assert.ok(g.choose('bookEcho'));g.dash();g.dash();
  const initialX=g.player.x,volley=g.player.volley;g.player.shoot=0;g.step(.03,{x:1,ax:1});
  assert.ok(g.player.x>initialX);assert.ok(g.player.volley>volley);g.player.shoot=1000;
  const shotCount=g.events.filter(e=>e.type==='shot').length;
  until(g,.8);near(strikes(g),6);near(g.player.volley,volley+1);near(g.events.filter(e=>e.type==='shot').length,shotCount);near(e.hp,400);assert.ok(other.hp<90);assert.equal(g.attackTarget,other);
});
test('lethal damage and executions cannot kill either designated duelist before a single settlement',()=>{
  const g=game(),a=spawn(g,50,200),b=spawn(g,12,100);g.player.hp=1;g.dash();g.dash();
  until(g,.24);near(strikes(g),2);
  a.forkDamage=500;g.damage(a,2);near(a.hp,48);near(g.kills,0);
  g.damage(a,100,false,0,'book');near(a.hp,1);
  a.hp=.35;g.damage(a,50,false,0,'willReflect');near(a.hp,.35);
  b.max=300;assert.ok(g.dash());near(left(g),0);
  g.damage(b,1000);near(b.hp,1);until(g,6.999);near(strikes(g),12);near(g.kills,0);
  assert.ok(!g.events.some(e=>e.type==='execute'||e.type==='kill'));
  until(g,7);near(g.kills,2);near(a.hp,0);near(b.hp,0);near(g.player.hp,1);
  K.tick(g);near(g.kills,2);
});
test('a living duelist can be targeted and killed normally after settlement',()=>{
  const g=game(),e=spawn(g,450);g.dash();g.dash();until(g,7);
  near(e.hp,450-recorded(450,2,6));assert.equal(Grafts.targetPlan(g,{x:0,y:0}).target,e);
  g.damage(e,999);near(g.kills,1);
});
test('an airborne seed passes through a newly marked opponent to the next enemy',()=>{
  const g=game(),front=spawn(g,25,300),back=spawn(g,90),aim={x:0,y:0};front.x=275;back.x=304;
  g.dash();assert.equal(Grafts.targetPlan(g,aim).target,front);
  Grafts.fire(g,aim);assert.equal(g.bolts.length,1);g.dash();
  for(const dir of [aim,{x:1,y:0}])assert.equal(Grafts.targetPlan(g,dir).target,back);
  until(g,.7);near(front.hp,25);assert.ok(back.hp<90);
  back.hp=0;g.player.shoot=0;const volley=g.player.volley;until(g,1);
  near(volley,g.player.volley);assert.equal(g.attackTarget,null);
  Grafts.fire(g,{x:1,y:0});until(g,1.5);near(front.hp,25);
  assert.equal(Attacks.hit(g,front,1e4,Attacks.volley()),0);
});
test('equipped attack relics skip marked targets, including a siphon attached before designation',()=>{
  for(const id of Object.keys(Field.rules)){
    const g=game(),front=spawn(g,25,300),back=spawn(g,90);front.x=262;back.x=271;
    g.inventory[id]=1;g.fieldSlots=[id];
    if(id==='atk06'){Grafts.fire(g,{x:0,y:0});assert.equal(Field.activeSiphon(g,g.player)?.latched,front)}
    g.dash();g.dash();g.player.shoot=0;g.step(.02);
    assert.equal(g.attackTarget,back,id);near(front.hp,25);
    if(id==='atk06')assert.equal(Field.activeSiphon(g,g.player)?.latched,back);
  }
});
test('a boss defeat cannot despawn a living marked add before the hall settles',()=>{
  const g=game();g.room.type='boss';g.room.clear=false;
  const boss=spawn(g,10,400);Object.assign(boss,{type:'boss',shield:true});
  const add=spawn(g,180);g.dash();g.dash();boss.shield=false;g.damage(boss,999);
  until(g,6.99);assert.ok(g.enemies.includes(add));assert.ok(!g.room.clear);
  until(g,7);near(add.hp,180-recorded(180,2,6));assert.ok(g.room.clear);
  near(g.guardians,1);near(g.kills,1);
});
test('actual healing and max-HP items leave hearts unchanged',()=>{
  const g=game();spawn(g,90);g.player.hp=.5;g.dash();g.dash();
  g.phase='reward';g.offers=['vial'];assert.ok(g.choose('vial'));near(g.player.max,4.5);near(g.player.hp,1);near(left(g),1);
  g.room.drops.push({kind:'heart',x:g.player.x,y:g.player.y});g.collect();assert.ok(g.player.hp>1.5);near(left(g),1);
});
test('late input fits all six attacks and reaches the same single settlement',()=>{
  const g=game(),a=spawn(g,100);g.dash();until(g,6.99);assert.ok(g.dash());until(g,7);
  near(strikes(g),6);near(a.hp,100-recorded(100,2,6));near(g.player.dashCD,20);near(g.player.hp,4);
});
test('leaving disables attacks and defense, re-entry preserves time and stock, and room identity isolates damage',()=>{
  const g=game(),orig=g.roomId,other=Object.values(g.room.doors)[0],a=spawn(g,150);
  g.dash();g.dash();until(g,.8);const end=g.hall.end;g.enter(other);const b=spawn(g,77);
  assert.equal(g.dash(),false);g.hurt('contact',b);near(g.player.hp,4);near(left(g),1);
  g.player.invul=0;g.hurt('contact',b);near(g.player.hp,3);near(left(g),1);near(g.hall.end,end);
  g.enter(orig);near(left(g),1);near(g.hall.end,end);assert.equal(K.activeHere(g),true);
  g.enter(other);const n=spawn(g,81);g.clock=end;K.tick(g);near(n.hp,81);near(a.hp,150);near(g.player.hp,3);
});
test('a shield and final boss phase cap apply at settlement even with a lethal shared reservation',()=>{
  const g=game();g.floor=2;const boss=spawn(g,120);Object.assign(boss,{type:'boss',summoned:0});g.player.power=100;
  g.dash();g.dash();g.dash();until(g,.8);near(left(g),0);near(boss.hp,120);
  until(g,7);near(boss.hp,80);near(boss.summoned,1);assert.ok(boss.shield);near(g.player.hp,4);near(g.kills,0);
  const k=game(),b=spawn(k,100);k.dash();k.dash();until(k,.8);b.shield=true;until(k,7);near(b.hp,100);near(k.hallAfter.marks.length,0);
  const j=game(),c=spawn(j,100);j.dash();j.dash();until(j,.8);c.forkDamage=500;c.bellBurr={until:99};
  j.clock=7;K.tick(j);near(c.hp,100-recorded(100,2,6));near(j.kills,0);
});
test('lethal excess damage clears the hall; a fresh run starts empty; victory waits for settlement',()=>{
  const g=game(),e=spawn(g,200);g.player.hp=.25;g.dash();g.dash();g.hurt('contact',e,2);
  near(g.player.hp,0);assert.equal(g.phase,'lost');assert.ok(!g.hall&&!g.hallAfter);assert.equal(g.dash(),false);
  const k=game();assert.ok(!k.hall&&!k.hallAfter);k.floor=2;k.room.type='boss';k.room.clear=false;
  const b=spawn(k,12);Object.assign(b,{type:'boss',summoned:2});k.dash();k.dash();until(k,7);near(b.hp,0);near(k.player.hp,4);
  until(k,8.02);assert.equal(k.phase,'won');near(k.guardians,1);
});

test('Knight art uses the same native sprite, motion and portrait grids as the other survivors',()=>{
  for(const [suffix,width,height] of [['',28,28],['-motion',224,56],['-portrait',64,64]]){
    for(const name of ['gardener','perfumer','mercenary','mime','knight']){
      const file=name+suffix+'.png';
      const png=readFileSync(new URL('./dist/arcade/thornhouse/art/'+file,import.meta.url));
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[width,height],file);
    }
  }
});

test('engraving grants one attack-only use and three seven-hit duels; only the last hit sweeps',()=>{
  const g=game();assert.ok(buyTestEngraving(g,Smith,'roseSword'));
  const main=spawn(g,1500),nearby=spawn(g,200),edge=spawn(g,190),outside=spawn(g,180),shield=spawn(g,140),behind=spawn(g,150);
  edge.x=main.x+43;outside.x=edge.x+.01;shield.shield=true;behind.x=main.x;behind.y+=32;
  g.beds.push({x:main.x-5,y:main.y+12,w:10,h:5,hp:Infinity});
  g.dash();assert.ok(g.dash());near(left(g),2);assert.ok(g.dash());assert.ok(g.dash());assert.equal(g.dash(),false);
  until(g,.7);near(strikes(g),18);assert.equal(g.hall.records.size,1);
  until(g,.82);near(strikes(g),21);near(g.hall.pledges.length,3);
  near(g.hall.records.get(main).damage,recorded(1500,2,21));
  for(const e of [nearby,edge]){near(g.hall.records.get(e).damage,recorded(e.hp,2,3));assert.ok(g.canBasicAttack(e))}
  for(const e of [outside,behind,shield])assert.ok(!g.hall.records.has(e));
  near(nearby.hp,200);g.damage(edge,999);assert.ok(edge.hp<=0);until(g,7);
  near(main.hp,1500-recorded(1500,2,21));near(nearby.hp,200-recorded(200,2,3));
  near(g.events.filter(e=>e.type==='duelStrike'&&e.final).length,3);
});
test('guards consume only the two hearts and the late bonus duel still finishes in the hall',()=>{
  const g=game();assert.ok(buyTestEngraving(g,Smith,'roseSword'));g.dash();assert.equal(g.dash(),false);
  const main=spawn(g,800),other=spawn(g,80);
  for(let i=0;i<3;i++){g.player.invul=0;g.hurt('contact',main)}
  near(left(g),0);near(g.player.hp,3);assert.ok(g.hall.bonusDuel);
  until(g,6.99);assert.ok(g.dash());assert.equal(g.dash(),false);until(g,7);
  near(strikes(g),7);near(main.hp,800-recorded(800,2,7));near(other.hp,80-recorded(80,2,1));near(g.player.dashCD,20);
});

test('hall and engraving use the same scaled clock; cuts and a newly learned rank persist',()=>{
  for(const engraved of [false,true]){
    const g=game();spawn(g,2000);
    if(engraved)assert.ok(buyTestEngraving(g,Smith,'roseSword'));
    g.phase='reward';g.offers=['amber'];assert.ok(g.choose('amber'));g.smithRanks.amber=2;
    g.talents.breath=1;g.trinkets.junk05=2;g.foods.food08=1;g.pendants.pendant07=1;
    const expected=20*.89/1.07/(1+.045+.05+.06);
    near(g.skillCooldown,expected);assert.ok(g.dash());until(g,6.99);near(g.player.dashCD,0);
    until(g,7);near(g.player.dashCD,expected);
    g.points=1;assert.ok(g.learn('breath'));near(g.player.dashCD,expected*1.07/1.14);
    g.room.clear=false;g.complete();const remaining=expected*1.07/1.14-1;
    near(g.player.dashCD,remaining);
    until(g,7+remaining-.01);assert.equal(g.dash(),false);
    until(g,7+remaining);assert.ok(g.dash());near(g.player.dashCD,0);
  }
});

test('one remaining duelist closes the hall one game second after the lethal beat',()=>{
  for(const engraved of [false,true]){
    const g=game(),e=spawn(g,5);
    if(engraved)assert.ok(buyTestEngraving(g,Smith,'roseSword'));
    g.dash();g.dash();until(g,.115);near(g.hall.end,7);
    until(g,.25);near(g.hall.end,1.23);near(e.hp,5);
    g.phase='paused';g.step(5);near(g.clock,.25);g.phase='play';
    assert.ok(g.dash());near(g.hall.end,1.23);
    until(g,1.229);near(e.hp,5);near(g.player.dashCD,0);
    until(g,1.23);near(e.hp,0);assert.equal(g.hall,null);near(g.hallAfter.start,1.23);near(g.player.dashCD,20);
    K.tick(g);near(g.events.filter(e=>e.type==='hallClose').length,1);
  }
});
test('the last-enemy timer requires lethal duel damage and restarts if a live reinforcement intervenes',()=>{
  const g=game(),last=spawn(g,4,100),other=spawn(g,1);
  g.dash();g.dash();until(g,.5);near(g.hall.end,7);
  g.damage(other,10);K.tick(g);near(g.hall.end,1.5);
  until(g,1.1);const reinforcement=spawn(g,1);reinforcement.shield=true;K.tick(g);near(g.hall.end,7);
  until(g,1.6);near(last.hp,4);reinforcement.shield=false;g.damage(reinforcement,10);K.tick(g);
  near(g.hall.end,2.6);until(g,2.6);near(last.hp,0);
  const k=game(),survivor=spawn(k,200);survivor.forkDamage=1000;k.dash();k.dash();until(k,.9);
  near(k.hall.end,7);survivor.shield=true;survivor.hp=.1;until(k,2);near(k.hall.end,7);
  survivor.shield=false;K.tick(k);near(k.hall.end,3);until(k,3);near(survivor.hp,0);
});
test('the final boss closes early only after its protected phases, then awards victory once',()=>{
  const g=game();g.floor=2;g.room.type='boss';g.room.clear=false;g.player.power=200;
  const boss=spawn(g,120);Object.assign(boss,{type:'boss',summoned:0});g.dash();g.dash();
  until(g,2);near(g.hall.end,7);near(boss.hp,120);until(g,7);near(boss.hp,80);assert.ok(boss.shield);
  const k=game();k.floor=2;k.room.type='boss';k.room.clear=false;
  const final=spawn(k,2);Object.assign(final,{type:'boss',summoned:2});k.dash();k.dash();
  until(k,1.114);near(final.hp,2);until(k,1.115);near(final.hp,0);
  until(k,2.14);assert.equal(k.phase,'won');near(k.guardians,1);near(k.kills,1);
});
