import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const {Run, Grafts, overlaps} = loadCombatHarness('({Run:ThornGame.Run, Grafts:ThornGrafts, overlaps:ThornGame.overlaps})');

function equip(game, id, confirmation) {
  game.phase = 'reward';
  game.offers = [id];
  assert.ok(game.choose(id, confirmation));
}

function arena(book, positions, weapon) {
  const game = new Run(8);
  game.start();
  game.resetArena();
  Object.assign(game.player, {x:110, y:145});
  if (weapon) equip(game, weapon);
  equip(game, book);
  game.rng = () => 0;
  for (const x of positions) {
    const enemy = game.spawn('bud', x, 145);
    Object.assign(enemy, {hp:50, max:50, r:4, armor:0});
  }
  return game;
}

function advance(game, steps) {
  for (let i = 0; i < steps; i++) {
    game.clock += .01;
    Grafts.update(game, .01, overlaps);
  }
}

const fire = game => Grafts.fire(game, {x:1, y:0});
const health = game => Array.from(game.enemies, e => e.hp);

test('replacing the return book cannot grant an extra outbound piercing hit', () => {
  for (const weapon of [undefined, 'bloom']) {
    const game = arena('bookReturn', [130, 165, 200], weapon);
    fire(game);
    advance(game, 10);
    assert.deepEqual(health(game), [48, 50, 50]);
    equip(game, 'bookFrost', {replace:['bookReturn'], heldRank:1});
    advance(game, 45);
    assert.deepEqual(health(game), [48, weapon ? 48 : 50, 50]);
  }
});

test('changing the attack relic preserves an equipped book’s scheduled or airborne shot', () => {
  for (const elapsed of [5, 13]) {
    const game = arena('bookEcho', [175]);
    fire(game);
    advance(game, elapsed);
    equip(game, 'mirror');
    advance(game, 60);
    assert.ok(Math.abs(game.enemies[0].hp - 48.6) < 1e-8);
  }
});

test('changing the attack relic preserves planted ink and same-target underlines', () => {
  const ink = arena('bookFuse', [135]);
  fire(ink);
  advance(ink, 18);
  equip(ink, 'mirror');
  advance(ink, 70);
  assert.ok(Math.abs(ink.enemies[0].hp - 47.1) < 1e-8);

  const mark = arena('bookMark', [135]);
  for (let i = 0; i < 2; i++) {
    fire(mark);
    advance(mark, 18);
  }
  equip(mark, 'mirror');
  fire(mark);
  advance(mark, 18);
  assert.ok(Math.abs(mark.enemies[0].hp - 42.8) < 1e-8);
});

test('food and pendant swaps validate the old item and price, charge once, and can be bought again',()=>{
  const {Run,Market}=loadCombatHarness('({Run:ThornGame.Run,Market:ThornMarket})');
  const g=new Run(22);g.start();g.coins=200;g.room.clear=true;
  const ids=['food01','food04','food06','food07','pendant05','pendant07'];
  g.room.jar={x:g.player.x,y:g.player.y,stock:[...ids]};
  function buy(id,old){g.phase='shop';return Market.purchase(g,id,old)}
  g.player.max=7;g.player.hp=3;for(const id of ids.slice(0,3))assert.ok(buy(id));
  assert.equal(g.player.max,7.5);assert.equal(g.player.hp,3);const balance=g.coins;
  assert.equal(buy('food07'),false);assert.equal(buy('food07','pendant05'),false);assert.equal(g.coins,balance);
  assert.ok(buy('food07','food01'));assert.equal(g.player.max,7);assert.equal(g.player.hp,3);
  assert.equal(Market.purchase(g,'food07','food04'),false);assert.equal(g.coins,balance-5);
  assert.ok(buy('food01','food07'));assert.equal(g.player.max,7.5);assert.equal(g.player.hp,3);
  assert.ok(buy('pendant05'));assert.ok(buy('pendant07','pendant05'));
  assert.equal(g.pendants.pendant05,undefined);assert.equal(Market.count(g,'pendant'),1);
  g.coins=0;assert.equal(buy('pendant05','pendant07'),false);assert.equal(g.pendants.pendant07,1);
  assert.ok(g.room.jar.stock.includes('pendant05'));
});
