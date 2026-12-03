import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse, buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';

const {Run, engravings, roster, smith, repair, survivors, grafts, relics} = loadThornhouse(`({
  Run:ThornGame.Run, engravings:ThornEngravings, roster:ThornSurvivors.roster,
  smith:ThornSmith, repair:ThornRepair, survivors:ThornSurvivors, grafts:ThornGrafts, relics:ThornGame.RELICS
})`);

function take(game, id) {
  if (engravings.catalog[id]) return assert.ok(buyTestEngraving(game, smith, id), id);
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

test('each forge engraving keeps the held relic and inherits its smith ranks', () => {
  for (const [character, hero] of Object.entries(roster)) {
    const game = begin(character), base = hero.exclusive, id = engravings.byBase[base];
    if (character === 'knight') {
      assert.equal(id, undefined);
      assert.ok(!Object.keys(engravings.catalog).some(key => game.canChoose(key)));
      continue;
    }
    assert.equal(smith.engravingOffer(game).id, id);
    assert.ok(Object.keys(engravings.catalog).every(key => !game.canChoose(key)));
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

test('engravings cannot enter a reward, a reroll or a forced exclusive slot', () => {
  for (const [character, hero] of Object.entries(roster)) {
    const game = new Run(73);
    game.start(character);
    assert.equal(game.exclusiveOffer, hero.exclusive);
    for (const held of [false, true]) {
      if (held) take(game, hero.exclusive);
      const forced = game.drawRelics({count:3, exclusiveChance:1});
      assert.equal(forced.includes(hero.exclusive), !held);
      for (let n=0; n<120; n++) {
        const first=game.drawRewards(), reroll=game.drawRewards({exclude:first, reuseItems:true});
        assert.ok([...forced, ...first, ...reroll].every(id => !engravings.catalog[id]));
      }
      for (const id of Object.keys(engravings.catalog)) {
        game.phase='reward'; game.offers=[id];
        assert.equal(game.choose(id), false);
      }
    }
  }
});

test('forge rechecks station, phase, ownership, balance and duplicate purchases before charging', () => {
  const g=new Run(33);g.start('mercenary');g.beds=[];g.room.smith={x:g.player.x,y:g.player.y};
  g.room.clear=true;g.coins=100;g.phase='smith';
  assert.equal(smith.engrave(g,'immortalHood'),false);
  take(g,'hood');
  assert.equal(smith.engrave(g,'immortalHood'),false); // Outside the smith menu.
  g.phase='smith';g.room.clear=false;
  assert.equal(smith.engrave(g,'immortalHood'),false);
  g.room.clear=true;g.room.smith.x+=50;
  assert.equal(smith.engrave(g,'immortalHood'),false);
  g.room.smith.x-=50;
  assert.equal(smith.engrave(g,'oracleMask'),false);assert.equal(g.coins,100);
  g.coins=99;assert.equal(smith.engrave(g,'immortalHood'),false);assert.equal(g.coins,99);
  g.coins=100;g.smithRanks.hood=2;
  assert.match(smith.engravingOffer(g).description,/추가 공격력의 10%/);
  assert.ok(smith.engrave(g,'immortalHood'));assert.equal(g.coins,0);
  g.coins=100;const max=g.player.max;
  assert.equal(smith.engrave(g,'immortalHood'),false);assert.equal(g.coins,100);assert.equal(g.player.max,max);
  const next=new Run(33);next.start('knight');assert.equal(next.engraving,null);assert.equal(smith.engravingOffer(next),null);
});

test('engraved emergency repair lands eight strikes with reduced repeat damage on a lone target', () => {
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
  near(1000 - enemy.hp, (1 + 7 * .85) * 1.35 * game.attackPower);
  near(game.player.dashCD, 20);
});

test('engraved perfume fires ten times in nine seconds at the engraved damage coefficient', () => {
  const game = begin('perfumer');
  target(game);
  take(game, 'eternalPerfume');
  assert.ok(game.dash());
  for (let frame = 1; frame <= 540; frame++) {
    game.clock = frame / 60;
    survivors.tick(game, 1/60, grafts.cloneFire);
  }
  assert.equal(game.bolts.length, 10);
  for (const bolt of game.bolts) near(bolt.power, game.attackPower * .95);
  near(game.player.dashCD, 10);
});

test('engraved hood grants two maximum hearts and one current heart, then reflects settled loss', () => {
  const game = begin('mercenary'), enemy = target(game);
  const max = game.player.max;
  take(game, 'immortalHood');
  assert.equal(game.player.max, max+2);
  assert.equal(game.player.hp, max+1);
  game.player.invul = 0;
  game.hurt('contact', enemy);
  near(1000-enemy.hp, 0);
  game.clock=2.99;game.step(.01);
  near(1000-enemy.hp, 2);
  take(game, 'thorn');
  const before = game.player.hp;
  game.clock = game.willRecoveryAt;
  survivors.healWillIfDue(game);
  near(game.player.hp-before, game.bonusAttackPower * .08);
});

test('oracle mask shares 140% joy damage and adds 35% in sorrow only inside the zone', () => {
  for (const [roll, expectedPrimary, expectedOther] of [[.25,7,7],[.75,13.5,0]]) {
    const game = begin('mime'), a = target(game, 280), b = target(game, 330);
    take(game, 'oracleMask');
    game.rng = () => roll;
    assert.ok(game.dash());
    game.damage(a, 10);
    near(1000-a.hp, expectedPrimary);
    near(1000-b.hp, expectedOther);
    game.clock = game.emotion.until;
    survivors.expireEmotion(game);
    near(game.player.dashCD, 13);
    near(game.damage(a, 10), 10);
  }
});
