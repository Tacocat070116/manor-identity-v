import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const {Run, Attack, Foes} = loadCombatHarness(
  '({Run: ThornGame.Run, Attack: ThornAttacks, Foes: ThornFoes})'
);

function runWith(...items) {
  const run = new Run(73);
  run.start();
  run.beds = [];
  for (const item of items) {
    run.phase = 'reward';
    run.offers = [item];
    assert.ok(run.choose(item));
  }
  return run;
}

// Measure raw damage coefficients independently of the target's default armor.
function unarmored(game, ...args) {
  return Object.assign(game.spawn(...args), {armor:0});
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} should equal ${expected}`);
}

test('a dash grants temporary protection, respects cover, and does not damage nearby enemies',()=>{
  const game=runWith(),p=game.player;
  game.phase='play';game.enemyStep=()=>{};
  game.beds=[{kind:'stone',x:240,y:150,w:24,h:25,hp:Infinity}];
  Object.assign(p,{x:234,y:158,dx:1,dy:0,shoot:1000,invul:0});
  const behind=game.spawn('bud',247,143),exposed=game.spawn('bud',228,151);
  assert.equal(game.reaches(behind),false);assert.equal(game.reaches(exposed),true);
  assert.ok(game.dash());assert.equal(game.dash(),false);
  near(p.dashCD,game.skillCooldown);
  game.hurt('contact',exposed);
  near(p.hp,p.max);
  for(let i=0;i<12;i++)game.step(1/60);
  near(p.x,234);near(p.dashTime,0);near(behind.hp,behind.max);near(exposed.hp,exposed.max);
  for(let i=0;i<4;i++)game.step(1/60);
  game.hurt('contact',exposed);
  near(p.hp,p.max-1);
});

test('visible ground spike warnings and hitboxes share three slots across attackers and delayed waves',()=>{
  const g=runWith(),e=g.spawn('bud',40,40);
  g.phase='play';g.player.shoot=1000;g.enemyStep=()=>{};g.player.invul=100;
  const visible=()=>g.hazards.filter(h=>h.groundSpike&&!(h.delay>0)&&h.live>0);
  const other={x:40,y:40,r:3,wait:4,live:.1};g.hazards.push(other);
  for(let i=0;i<6;i++)Foes.warning(g,e,'flare');
  assert.equal(visible().length,3);
  g.warnGuardian(e,'furrow');g.warnGuardian(e,'lattice');
  for(let i=0;i<250;i++){g.step(.01);assert.ok(visible().length<=3)}
  assert.ok(g.hazards.includes(other));assert.equal(visible().length,0);
  Foes.warning(g,e,'mine');assert.equal(visible().length,1);
});

test('ember ticks at half-second intervals and old lighter extends and amplifies only the burn',()=>{
  for(const extended of [false,true]){
    const g=extended?runWith('ember','utility48'):runWith('ember');
    const e=unarmored(g,'bud',275,150);e.hp=e.max=100;
    Attack.hit(g,e,g.attackPower,Attack.volley());
    near(100-e.hp,g.attackPower);near(e.burn.left,extended?4:3);
    const ticks=extended?8:6;
    for(let i=0;i<ticks;i++){
      const before=e.hp;
      Attack.updateBurns(g,.5);
      const multiplier=(1+.2*Math.floor(i/3))*(extended?1.3:1);
      near(before-e.hp,g.attackPower*.20*multiplier);
    }
    assert.equal(e.burn,null);
  }
});
