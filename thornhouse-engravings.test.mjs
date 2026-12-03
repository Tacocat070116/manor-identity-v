import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, engravings, roster, smith, repair, survivors, grafts, relics} = loadThornhouse(`({
  Run:ThornGame.Run, engravings:ThornEngravings, roster:ThornSurvivors.roster,
  smith:ThornSmith, repair:ThornRepair, survivors:ThornSurvivors, grafts:ThornGrafts, relics:ThornGame.RELICS
})`);

function take(game, id) {
  game.phase = 'reward';
  game.offers = [id];
  assert.ok(game.choose(id), id);
}

function begin(character) {
  const game = new Run(73);
  game.start(character);
  game.beds = [];
  take(game, roster[character].exclusive);
  return game;
}

function target(game, x = 290) {
  const enemy = game.spawn('bud', x, 150);
  enemy.hp = enemy.max = 1000;
  return enemy;
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < .00001, `${actual} should equal ${expected}`);
}

test('rare upgrades require the matching held relic, take one slot and inherit smith ranks', () => {
  for (const [character, hero] of Object.entries(roster)) {
    const game = begin(character), base = hero.exclusive, id = engravings.byBase[base];
    if (character === 'knight') {
      assert.equal(id, undefined);
      assert.ok(!Object.keys(engravings.catalog).some(key => game.canChoose(key)));
      continue;
    }
    assert.deepEqual(Object.keys(engravings.catalog).filter(key => game.canChoose(key)), [id]);
    game.smithRanks[base] = 2;
    const size = Object.keys(game.inventory).length;
    take(game, id);
    assert.equal(game.engraving, id);
    assert.equal(Object.keys(game.inventory).length, size);
    assert.equal(game.inventory[base], 1);
    assert.equal(game.canChoose(base), false);
    assert.ok(Object.keys(engravings.catalog).every(key => !game.canChoose(key)));
    const entry = engravings.catalog[id], quote = smith.options(game, 'relic').find(row => row.id === base);
    assert.equal(quote.name, entry.name);
    assert.equal(quote.rank, 2);
    near(quote.before, entry.temperBase + 2 * entry.temperStep);
    game.phase = 'reward';
    game.offers = [id];
    assert.equal(game.choose(id), false);
  }
});

test('three-slot drafts reserve 0.03% for the eligible engraving, with no ordinary-pool or reroll shortcut', () => {
  const game = begin('mime'), id = 'oracleMask';
  assert.equal(game.exclusivePercent, .01);
  // A normal draft contains at least one relic with probability 1 - .73³.
  const gate = .0003 / (1 - .73 ** 3);
  function draw(roll, exclude = []) {
    const sequence = [.92, .15, .68, roll];
    game.rng = () => sequence.shift() ?? .4;
    return game.drawRewards({exclude});
  }
  assert.equal(draw(gate - 1e-9).filter(key => key === id).length, 1);
  assert.ok(!draw(gate + 1e-9).includes(id));
  assert.ok(!draw(0, [id]).includes(id));
  game.rng = () => .12;
  assert.ok(!game.drawRewards().includes(id));
  for (const key of Object.keys(relics)) {
    if (key !== 'brokenMask') game.inventory[key] = 999;
  }
  assert.equal(game.drawRelics({count:3, exclusiveChance:0}).length, 0);
  take(game, id);
  assert.ok(!draw(0).includes(id));
});

test('engraved emergency repair lands eight full-strength strikes on a lone target', () => {
  const normal = begin('gardener'), normalEnemy = target(normal);
  assert.equal(repair.minimumTargets(normal), 1);
  assert.ok(normal.dash());
  for (let i = 0; normal.repair && i < 180; i++) repair.step(normal, 1/60);
  assert.equal(normal.repair, null);
  near(1000 - normalEnemy.hp, (1 + 7 * .7) * 1.14 * normal.attackPower);
  near(normal.player.dashCD, 20);

  const game = begin('gardener'), enemy = target(game);
  take(game, 'paradiseToolbox');
  assert.equal(repair.minimumTargets(game), 1);
  assert.ok(game.dash());
  for (let i = 0; game.repair && i < 180; i++) repair.step(game, 1/60);
  assert.equal(game.repair, null);
  near(1000 - enemy.hp, 8 * 6.84 * game.attackPower);
  near(game.player.dashCD, 20);
});

test('engraved perfume fires thirteen times in ten seconds at the engraved damage coefficient', () => {
  const game = begin('perfumer');
  target(game);
  take(game, 'eternalPerfume');
  assert.ok(game.dash());
  for (let frame = 1; frame <= 600; frame++) {
    game.clock = frame / 60;
    survivors.tick(game, 1/60, grafts.cloneFire);
  }
  assert.equal(game.bolts.length, 13);
  for (const bolt of game.bolts) near(bolt.power, game.attackPower * 4.5);
  near(game.player.dashCD, 10);
});

test('engraved hood grants six maximum hearts and four current hearts, then reflects settled loss', () => {
  const game = begin('mercenary'), enemy = target(game);
  const max = game.player.max;
  take(game, 'immortalHood');
  assert.equal(game.player.max, max+6);
  assert.equal(game.player.hp, max+4);
  game.player.invul = 0;
  game.hurt('contact', enemy);
  near(1000-enemy.hp, 0);
  game.clock=2.99;game.step(.01);
  near(1000-enemy.hp, 12);
  take(game, 'thorn');
  const before = game.player.hp;
  game.clock = game.willRecoveryAt;
  survivors.healWillIfDue(game);
  near(game.player.hp-before, game.bonusAttackPower * .4);
});

test('oracle mask quadruples shared joy damage and adds 240% in sorrow only inside the zone', () => {
  for (const [roll, expectedPrimary, expectedOther] of [[.25,20,20],[.75,34,0]]) {
    const game = begin('mime'), a = target(game, 280), b = target(game, 330);
    take(game, 'oracleMask');
    game.rng = () => roll;
    assert.ok(game.dash());
    game.damage(a, 10);
    near(1000-a.hp, expectedPrimary);
    near(1000-b.hp, expectedOther);
    game.clock = game.emotion.until;
    survivors.expireEmotion(game);
    near(game.player.dashCD, 6);
    near(game.damage(a, 10), 10);
  }
});
