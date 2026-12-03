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

test('chalk checks the actual doorway even when the next room was visited by another path', () => {
  const g = game('utility34');
  const [side, id] = Object.entries(g.room.doors)[0];
  g.rooms[id].visited = true;
  g.room.crossed[side] = true;
  assert.equal(Utility.act(g, 'extra/chalk:' + side), false);
  delete g.room.crossed[side];
  assert.ok(Utility.act(g, 'extra/chalk:' + side));
  assert.equal(Utility.act(g, 'extra/chalk:' + side), false);
});

test('the signal flag can select a mob after its charge expires but not during its attack', () => {
  const g = game('utility47');
  const first = g.spawn('mob', 285, 150, Foes.species[0]);
  const last = g.spawn('mob', 350, 150, Foes.species[0]);
  Object.assign(first, {age:1, action:'dash', charge:.01, chargeAge:0, dashAngle:0});
  assert.equal(Utility.act(g, 'extra/signal'), false);
  g.enemyStep(first, .03);
  assert.ok(first.charge <= 0);
  const before = first.x;
  last.slide = .2;
  assert.equal(Utility.act(g, 'extra/signal'), false);
  last.slide = 0;
  assert.ok(Utility.act(g, 'extra/signal'));
  assert.equal(first.x, 350);
  assert.equal(last.x, before);
});

test('the reroll bell can draw a new spellbook when all ordinary rewards are exhausted', () => {
  const g = game('utility14');
  g.phase = 'reward';
  g.offers = Object.keys(Trinkets.catalog);
  g.canChoose = id => id === 'bookEcho' || Object.hasOwn(Trinkets.catalog, id);
  g.rng = () => .01;
  assert.ok(Utility.act(g, 'reroll'));
  assert.ok(g.offers.includes('bookEcho'));
  assert.equal(new Set(g.offers).size, g.offers.length);
});

test('rewinding a short step uses the recorded position and spends one room charge', () => {
  const g = game('utility23');
  const origin = g.player.x;
  Utility.tick(g, 0);
  g.clock = 1.51;
  g.player.x += 5;
  Utility.tick(g, 0);
  assert.ok(Utility.act(g, 'rewind'));
  assert.equal(g.player.x, origin);
  assert.equal(Utility.act(g, 'rewind'), false);
});

test('retreating from a rushed fight cancels the payout until both waves are fought together again', () => {
  const g = game('utility13', 'utility32');
  const home = g.room;
  const [side, fightId] = Object.entries(home.doors)[0];
  const fight = g.rooms[fightId];
  const back = (Number(side) + 2) % 4;
  home.crossed[side] = fight.crossed[back] = true;
  g.enter(fightId, back);
  g.nextWave = 1;
  assert.ok(Utility.act(g, 'rush'));
  assert.ok(Utility.act(g, 'extra/back'));
  assert.equal(g.room, home);
  g.enter(fightId, back);
  g.complete();
  assert.equal(g.coins, 0);
});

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
  assert.equal(g.toolContext().kind, 'chime');
  assert.equal(shard.x, 285);
  g.player.toolCD = 0;
  assert.ok(g.tool());
  assert.equal(shard.x, g.player.x);
  assert.equal(g.toolContext(), null);
});
