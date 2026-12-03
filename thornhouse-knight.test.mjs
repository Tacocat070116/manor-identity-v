import test from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';
const {Run,K}=loadThornhouse('({Run:ThornGame.Run,K:ThornKnight})');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
function game(){
  const g=new Run(173);g.start('knight');g.offers=['honorSword'];assert.ok(g.choose('honorSword'));
  g.beds=[];g.player.invul=0;g.player.shoot=1000;g.enemyStep=()=>{};g.events=[];return g;
}
function spawn(g,hp,max=hp){const e=g.spawn('bud',300+g.enemies.length*10,150);Object.assign(e,{hp,max,baseMax:max,xp:0});return e}
function until(g,t){while(g.phase==='play'&&g.clock<t-1e-8)g.step(Math.min(1/60,t-g.clock))}
const strikes=g=>g.events.filter(e=>e.type==='duelStrike').length;
test('only knight can take the sword; original dash works without it; no undesigned engraving or smith coefficient',()=>{
  const other=new Run(1);other.start('gardener');assert.equal(other.canChoose('honorSword'),false);
  const g=new Run(1);g.start('knight');assert.ok(g.canChoose('honorSword'));g.phase='play';assert.ok(g.dash());assert.ok(g.player.dashTime>0);assert.ok(!g.hall);
  const k=game();assert.equal(k.canChoose('honorSword'),false);assert.equal(k.exclusiveOffer,undefined);
});
test('seven seconds of free movement, unchanged HP on opening, no automatic pledge, exact twenty-second cooldown',()=>{
  const g=game(),p=g.player;p.hp=2.5;const x=p.x;spawn(g,200);
  assert.ok(g.dash());near(p.hp,2.5);near(p.max,4);near(p.invul,0);near(p.dashTime,0);
  g.step(.02,{x:1});assert.ok(p.x>x);until(g,6.999);assert.ok(g.hall);near(p.hp,2.5);assert.equal(strikes(g),0);
  until(g,7);assert.equal(g.hall,null);near(p.dashCD,20);until(g,26.999);assert.equal(g.dash(),false);
  until(g,27);assert.ok(g.dash());
});
test('one press costs exactly one heart; each hit samples current enemy HP and current effective attack against the highest-maximum-HP target',()=>{
  const g=game(),a=spawn(g,60,200),b=spawn(g,98,100);g.dash();g.dash();near(g.player.hp,3);
  until(g,.115);assert.equal(strikes(g),1);near(a.hp,60);near(g.hall.records.get(a).damage,4.6);
  g.damage(a,20);near(a.hp,40);g.player.power=3;g.talents.aim=1;near(g.attackPower,3.18);const x=g.player.x;g.step(.025,{x:1});assert.ok(g.player.x>x);
  until(g,.72);assert.equal(strikes(g),6);near(g.hall.records.get(a).damage,32.86);near(a.hp,40);near(b.hp,98);
  until(g,7);near(a.hp,7.14);near(b.hp,98);near(g.player.hp,3);K.tick(g);near(a.hp,7.14);
});
test('settlement handles multiple targets, repeated pledges, early kills and unrecoverable incoming hits',()=>{
  const g=game(),p=g.player;p.hp=p.max=8;
  const a=spawn(g,100,200),b=spawn(g,100,190),c=spawn(g,100,180);g.dash();
  g.dash();g.dash();until(g,.8);g.damage(a,100);until(g,.85);assert.ok(!g.enemies.includes(a));
  g.dash();until(g,1.6);g.damage(b,87);c.max=230;g.dash();until(g,2.4);
  g.hurt('contact',c);near(p.hp,3);near(b.hp,13);near(c.hp,100);until(g,7);
  near(p.hp,6);near(c.hp,65.2);near(b.hp,0);assert.equal(g.hallAfter.refund,3);assert.equal(g.kills,2);
  K.tick(g);near(p.hp,6);
});
test('no charge for invalid casts; fractional life and lethal incoming damage stay real',()=>{
  const g=game();g.dash();assert.equal(g.dash(),false);const e=spawn(g,160);e.shield=true;assert.equal(g.dash(),false);near(g.player.hp,4);
  e.shield=false;g.player.hp=1;assert.equal(g.dash(),false);near(g.player.hp,1);
  g.player.hp=1.25;assert.ok(g.dash());near(g.player.hp,.25);assert.equal(g.dash(),false);
  g.hurt('contact',e);assert.equal(g.phase,'lost');near(g.player.hp,0);assert.equal(g.hall,null);g.step(.03);near(g.player.hp,0);
});
test('mid-combo death cancels remaining hits without charging another heart or switching targets',()=>{
  const g=game(),a=spawn(g,50,300),b=spawn(g,60);g.dash();g.dash();until(g,.24);assert.equal(strikes(g),2);
  g.damage(a,100);until(g,6.99);near(g.player.hp,3);assert.equal(strikes(g),2);near(b.hp,60);
  until(g,7);near(g.player.hp,4);near(b.hp,60);
});
test('a late press fits all six hits inside the hall, including its final simulation frame',()=>{
  const g=game(),a=spawn(g,100);g.dash();until(g,6.99);g.dash();assert.ok(g.hall);until(g,7);
  assert.equal(strikes(g),6);near(a.hp,65.2);near(g.player.hp,3);near(g.player.dashCD,20);
});
test('cleared rooms preserve pledged hearts through travel, with no spillover to a new enemy',()=>{
  const g=game(),a=spawn(g,50);g.dash();g.dash();g.damage(a,100);until(g,.2);
  g.enter(Object.values(g.room.doors)[0]);const b=spawn(g,77);assert.equal(g.dash(),false);until(g,7);
  near(g.player.hp,4);near(b.hp,77);
});
test('settlement respects existing boss shields and does not trigger fork execution or hit effects',()=>{
  const g=game(),a=spawn(g,100);g.dash();g.dash();until(g,.8);a.forkDamage=500;a.bellBurr={until:99};
  g.clock=7;K.tick(g);near(a.hp,65.2);assert.equal(g.kills,0);
  const k=game(),b=spawn(k,100);k.dash();k.dash();until(k,.8);b.shield=true;until(k,7);near(b.hp,100);near(k.player.hp,3);
});
test('final-room victory persists through settlement and automatic heart return',()=>{
  const g=game();g.floor=2;g.room.type='boss';g.room.clear=false;const boss=spawn(g,40);boss.type='boss';boss.summoned=2;
  g.dash();g.dash();g.damage(boss,100);until(g,6.9);assert.equal(g.phase,'play');near(g.player.hp,3);
  until(g,7);near(g.player.hp,4);assert.equal(g.guardians,1);until(g,8.02);assert.equal(g.phase,'won');assert.equal(g.guardians,1);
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
