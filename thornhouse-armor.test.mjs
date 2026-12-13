import test from 'node:test';
import assert from 'node:assert/strict';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';
const {Run,Armor,Foes,Grafts}=loadThornhouse('({...ThornGame,Foes:ThornFoes,Grafts:ThornGrafts})');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8,actual+' != '+expected);
function game(){
  const g=new Run(173);
  g.start('knight');g.offers=['honorSword'];assert.ok(g.choose('honorSword'));
  g.beds=[];g.player.shoot=999;g.enemyStep=()=>{};
  return g;
}
function dummy(g,armor){
  return Object.assign(g.spawn('bud',310,180),{armor,hp:1000,max:1000,xp:0});
}

test('armor has three distinct stages, including fractional excess and no healing',()=>{
  for(const [base,debuff,pen,expected] of [
    [75,0,50,75],[75,25,70,106],[75,100,50,115],[75,999,0,100],[100,0,0,0],
    [105,0,0,0],[105,0,6,1],[5,3,2,100],[0,0,.3,100.09],[1,0,1.2,100.06],
    [1,.6,.3,99.9],[1,2,.3,100.09],[7,0,.3,93.3],[-4,-2,-1,100]
  ])near(Armor.resolve(base,debuff,pen).multiplier*100,expected);
});

test('all 60 regular enemies, summons, mini, mid and floor bosses get the correct floor defense',()=>{
  const g=game();
  assert.equal(Foes.species.length,60);
  for(let floor=0;floor<3;floor++){
    g.floor=floor;g.makeFloor();
    for(const profile of Foes.species.slice(floor*20,floor*20+20)){
      assert.equal(g.spawn('mob',260,180,profile).armor,1+floor);
    }
    assert.equal(g.spawn('bud',300,200).armor,1+floor);
    for(const [type,base] of [['mini',3],['mid',5],['boss',7]]){
      const room=g.rooms.find(r=>r.type===type);
      g.enter(room.id);
      assert.equal(g.enemies[0].armor,base+floor);
    }
  }
});

test('each level-up spends exactly one point and grants 0.3 independently of projectile pierce',()=>{
  const g=game(),pierce=g.player.pierce;
  assert.equal(Grafts.talents.penetration.name,'방어력 관통');
  assert.equal(g.learn('penetration'),false);
  for(let i=1;i<=19;i++){
    g.gainXP(g.xpGoal);
    assert.equal(g.learn('penetration'),true);assert.equal(g.points,0);
    assert.equal(g.learn('penetration'),false);
    assert.equal(g.armorPenetration,i*3/10);
  }
  assert.equal(g.player.pierce,pierce);
  g.gainXP(g.xpGoal);assert.equal(g.points,0);
  g.enter(g.rooms.find(r=>r.type==='mini').id);assert.equal(g.armorPenetration,5.7);
  assert.equal(new Run(173).armorPenetration,0);
});

test('only distinct defense reduction sources stack, expiration restores armor and personal hits never consume it',()=>{
  const g=game(),e=dummy(g,10),other=dummy(g,10);
  assert.equal(e.armorReductions,undefined);
  g.applyArmorReduction(e,'a',3,1);g.applyArmorReduction(e,'a',4,4);
  g.applyArmorReduction(e,'b',9,2);
  assert.equal(g.armorState(e).remaining,0);
  near(g.damage(e,100,false,0,undefined,.3),100.09);
  near(g.damage(e,100,false,0,undefined,0),100);
  near(g.damage(other,100),90);
  g.clock+=2;
  assert.equal(g.armorState(e).remaining,6);
  near(g.damage(e,100,false,0,undefined,8),100.6);
  near(g.damage(e,100,false,0,undefined,1),95);
  assert.equal(g.armorState(e).remaining,6);
  g.clock+=2;
  assert.equal(g.armorState(e).remaining,10);
  assert.equal(e.armorReductions.size,0);assert.equal(e.armor,10);
  g.applyArmorReduction(e,'a',2);g.applyArmorReduction(e,'a',0);
  assert.equal(g.armorState(e).remaining,10);
});

test('native seed shot applies personal penetration and keeps fractional HP, with no automatic debuff',()=>{
  const g=game(),e=dummy(g,1);
  g.gainXP(g.xpGoal);g.learn('penetration');
  g.player.shoot=0;
  const expected=g.attackPower*.993;
  for(let i=0;i<45&&e.hp===1000;i++)g.step(1/60);
  near(1000-e.hp,expected);
  assert.equal(e.armorReductions,undefined);assert.equal(e.armor,1);
});

test('no minimum damage, healing, on-hit feedback or shield bypass at zero damage',()=>{
  const g=game(),e=dummy(g,100);
  assert.equal(g.damage(e,100),0);assert.equal(e.hp,1000);assert.equal(e.flash,0);
  e.shield=true;assert.equal(g.damage(e,100,false,0,undefined,150),0);
  assert.equal(e.hp,1000);
});

test('six duel hits are mitigated at reservation only, even when armor changes before settlement',()=>{
  const g=game(),e=dummy(g,7);
  g.gainXP(g.xpGoal);g.learn('penetration');
  const attack=g.attackPower;
  assert.ok(g.dash());assert.ok(g.dash());
  for(let i=0;i<2*60;i++)g.step(1/60);
  let expected=0;
  for(let i=0;i<6;i++)expected+=((1000-expected)*.03+attack*1.35)*.933;
  near(g.hall.records.get(e).damage,expected);near(e.hp,1000);
  g.applyArmorReduction(e,'late',100);
  for(let i=0;i<6*60;i++)g.step(1/60);
  near(1000-e.hp,expected);
});
