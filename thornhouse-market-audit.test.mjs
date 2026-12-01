import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, Grafts, overlaps} = loadThornhouse('({Run:ThornGame.Run, Grafts:ThornGrafts, overlaps:ThornGame.overlaps})');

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
    Object.assign(enemy, {hp:50, max:50, r:4});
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
