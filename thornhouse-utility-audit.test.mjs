import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, Utility, Foes, Trinkets} = loadThornhouse(
  '({Run:ThornGame.Run, Utility:ThornUtility, Foes:ThornFoes, Trinkets:ThornTrinkets})'
);
function game(...relics) {
  const g = new Run(127);
  g.start();
  for (const id of relics) {
    g.phase = 'reward';
    g.offers = [id];
    assert.ok(g.choose(id));
  }
  g.beds = g.room.props = [];
  return g;
}

test('the interaction prompt and the tool use the same reachable target and trading priority', () => {
  const g = game('utility16');
  Object.assign(g.player, {x:200, y:150});
  const crate = {kind:'crate', x:231, y:145, w:14, h:12, hp:3};
  const rock = {kind:'stone', x:213, y:140, w:6, h:20, hp:Infinity};
  g.room.clear = true;
  g.beds = [rock, crate];
  assert.equal(g.toolContext(), null);
  g.beds = [crate];
  assert.equal(g.toolContext().prop, crate);
  g.player.x--;
  assert.equal(g.toolContext(), null);
  g.player.x++;
  g.room.jar = {x:200, y:150, stock:[]};
  g.room.smith = {x:204, y:150};
  assert.equal(g.toolContext().kind, 'smith');
  assert.ok(g.tool());
  assert.equal(g.phase, 'smith');
  g.phase = 'play';
  delete g.room.smith;
  assert.equal(g.toolContext().kind, 'shop');
  assert.ok(g.tool());
  assert.equal(g.phase, 'shop');
  g.phase = 'play';
  delete g.room.jar;
  assert.ok(g.tool());
  assert.ok(!g.beds.includes(crate));
  assert.equal(g.toolContext(), null);
  const shard = {kind:'shard', x:285, y:150};
  g.room.drops.push(shard);
  assert.equal(g.toolContext(),null);
  g.player.toolCD=0;assert.equal(g.tool(),false);assert.equal(shard.x,285);
});

test('level growth stays frozen across waves and boss buds until the next encounter',()=>{
  const g=game('utility07');g.enter(g.rooms.find(r=>r.type==='fight').id);
  const original=g.enemies[0],base=original.max;original.hp*=.4;const current=original.hp;
  g.gainXP(g.xpGoal);g.gainXP(g.xpGoal);assert.equal(g.level,3);
  assert.equal(original.max,base);assert.equal(original.hp,current);
  g.enemies=[];g.spawnWave(true);assert.ok(g.enemies.every(e=>e.max===e.baseMax));
  g.floor=2;const b=g.spawn('boss',260,145);g.beds=[];g.damage(b,b.max);
  assert.equal(b.shield,true);const buds=g.enemies.filter(e=>e.type==='bud');assert.equal(buds.length,2);
  assert.ok(buds.every(e=>e.max===15));
  g.complete();const next=g.rooms.find(r=>r!==g.room&&r.type==='fight'&&!r.clear);g.enter(next.id);
  for(const e of g.enemies)assert.ok(Math.abs(e.max-e.baseMax*1.10)<1e-8);
  g.level=20;g.enter(next.id);assert.ok(g.enemies.every(e=>Math.abs(e.max-e.baseMax*1.95)<1e-8));
});

test('talents cannot spend removed options; attack speed compounds only through the stated 5.5% additive ranks',()=>{
  const g=game('utility03');g.points=5;
  assert.equal(g.learn('grip'),false);assert.equal(g.learn('gather'),false);assert.equal(g.points,5);
  const interval=g.attackInterval;for(let i=1;i<=3;i++){assert.ok(g.learn('focus'));assert.ok(Math.abs(g.attackInterval-interval/(1+.055*i))<1e-10)}
});

test('kill explosion cannot retrigger itself or ignore cover; it never generates a spellbook attack',()=>{
  const g=game('utility07');g.room.clear=false;g.enemies=[];g.player.invul=0;
  const enemies=[[200,150],[206,150],[229,150],[293,150]].map(([x,y])=>g.spawn('bud',x,y));
  for(const e of enemies){e.max=e.hp=10;e.xp=0}
  enemies[1].hp=.1;g.beds=[{x:218,y:136,w:5,h:28,hp:Infinity}];
  g.damage(enemies[0],40);
  assert.equal(g.kills,2);assert.equal(enemies[2].hp,10);assert.equal(enemies[3].hp,10);
  assert.equal(g.bookQueue.length,0);assert.equal(g.player.volley,0);assert.equal(g.procReady.deathPulse,4);
});

test('combat utility is independent of tools and both ingredients enable the quoted fusion bonus',()=>{
  const g=game('utility21','utility22');g.room.clear=false;
  const e=g.spawn('mob',g.player.x+20,g.player.y,Foes.species[0]);
  const before=g.enemySpeed(e,100);assert.ok(g.dash());assert.ok(g.enemySpeed(e,100)<before);
  assert.equal(e.snaredUntil,2);assert.equal(g.broken,0);
  g.clock=3;const withPair=g.enemySpeed(e,100);delete g.inventory.utility21;
  assert.ok(g.enemySpeed(e,100)>withPair);
});
