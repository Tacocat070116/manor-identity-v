import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, catalog, Field, Repair, Toolbox, TILE_WIDTH} = loadThornhouse(
  '({Run:ThornGame.Run,catalog:ThornGame.RELICS,Field:ThornFieldRelics,Repair:ThornRepair,Toolbox:ThornToolbox,TILE_WIDTH:ThornDungeon.TILE_WIDTH})'
);

function encounter() {
  const g = new Run(417);
  g.start('gardener');
  g.beds = [];
  g.enemies = [];
  Object.assign(g.player, {x:130, y:150});
  return g;
}

test('permanent cover drops a lock immediately and a visible enemy can replace it on the same frame', () => {
  const g = encounter();
  const p = g.player, range = g.attackRange('seed');
  const first = g.spawn('bud', 220, 150), alternate = g.spawn('bud', 220, 105);
  assert.equal(g.autoCandidates(p, range)[0], first);
  const cover = {x:180, y:142, w:8, h:15, hp:Infinity};
  g.beds.push(cover);
  assert.equal(g.autoCandidates(p, range, first)[0], alternate);
  alternate.shield = true;
  assert.equal(g.autoCandidates(p, range, first).length, 0);
  // Thin cover between two sampling points still has to hide the target.
  Object.assign(cover, {x:163.1, y:149.5, w:.2, h:1});
  assert.equal(g.autoCandidates(p, range).length, 0);
  cover.hp = 3;
  assert.equal(g.autoCandidates(p, range)[0], first);
  first.hp = 0;
  assert.equal(g.autoCandidates(p, range).length, 0);
});

test('every attack relic has a reachable acquisition band and a finite outer band, including fusion and melee previews', () => {
  const g = encounter(), seed = g.attackRange('seed');
  const ids = Object.keys(catalog).filter(id => catalog[id].category === 'attack');
  assert.equal(ids.length, 51);
  for (const id of ids) {
    const bag = {[id]:1}, sequence = id === 'lens' ? 3 : 1;
    const key = g.basicRangeKey(sequence, bag), profile = g.attackRange(key);
    assert.equal(key, id);
    assert.notEqual(profile, seed, id + ' has an explicit range policy');
    assert.ok(profile.ideal > 0 && (id==='toyShotgun'?profile.ideal===profile.max:profile.ideal<profile.max) && Number.isFinite(profile.max), id);
    const edge = g.spawn('bud', g.player.x, g.player.y);
    edge.x += edge.r + profile.ideal;
    assert.equal(g.autoCandidates(g.player, profile)[0], edge, id);
    edge.x += .001;
    assert.equal(g.autoCandidates(g.player, profile).length, 0, id);
    edge.x = g.player.x + edge.r + profile.max;
    assert.equal(g.autoCandidates(g.player, profile, edge)[0], edge, id);
    edge.x += .001;
    assert.equal(g.autoCandidates(g.player, profile, edge).length, 0, id);
    g.enemies.length = 0;
  }
  assert.equal(g.basicRangeKey(1, {lens:1}), 'seed');
  for (const {a,b,lead} of Field.recipes) {
    assert.equal(g.basicRangeKey(1,{[a]:1,[b]:1}), lead, a + ' + ' + b);
  }
  const reach = Toolbox.reachFor({toolbox:1}, {}, 1);
  assert.equal(g.attackRange('seed',reach).max, reach);
  assert.equal(g.attackRange('seed',reach).ideal, reach - .25 * TILE_WIDTH);
});

test('a converted ally selects in its own sight and range and gives up its target beyond the outer band', () => {
  const g = encounter(), ally = {x:330, y:150, until:10, next:0};
  g.repairAllies = [ally];
  const hidden = g.spawn('bud', 373, 150), visible = g.spawn('bud', 330, 205);
  visible.armor = 0;
  const before = visible.hp, protectedHP = hidden.hp;
  g.beds = [{x:350, y:140, w:12, h:20, hp:Infinity}];
  Repair.allies(g, 0);
  assert.equal(ally.target, visible);
  assert.equal(visible.hp, before - 1);
  assert.equal(hidden.hp, protectedHP);
  visible.y = ally.y + visible.r + g.attackRange('repairAlly').max;
  Repair.allies(g, 0);
  assert.equal(ally.target, visible);
  visible.y += .01;
  Repair.allies(g, 0);
  assert.equal(ally.target, undefined);
});
