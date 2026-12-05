import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, combat, foes, overlaps, court} = loadThornhouse(
  '({Run:ThornGame.Run,combat:ThornGrafts,foes:ThornFoes,overlaps:ThornGame.overlaps,court:ThornCourt})'
);

function encounter(...relics) {
  const game = new Run(15);
  game.beds = [];
  Object.assign(game.player, {x:100, y:145});
  for (const id of relics) {
    game.phase = 'reward';
    game.offers = [id];
    assert.ok(game.choose(id));
  }
  return game;
}

function enemy(game, x, y = 145, radius = 7) {
  const target = game.spawn('mob', x, y, foes.species[0]);
  return Object.assign(target, {hp:100, max:100, r:radius});
}

function fire(game) {
  combat.fire(game, {x:1, y:0});
}

function advance(game, frames) {
  for (let i = 0; i < frames; i++) {
    game.clock += 1 / 60;
    combat.update(game, 1 / 60, overlaps);
  }
}

test('toolbox abacus deals full, 45%, and 45% damage to three successive targets', () => {
  const game = encounter('toolbox', 'atk04');
  const targets = [110, 116, 125, 132].map(x => enemy(game, x));
  fire(game);
  advance(game, 2);
  assert.deepEqual(targets.map(e => e.hp), [98, 100, 100, 100]);
  advance(game, 10);
  assert.deepEqual(targets.map(e => e.hp), [98, 99.1, 100, 100]);
  advance(game, 20);
  assert.deepEqual(targets.map(e => e.hp), [98, 99.1, 99.1, 100]);
});

test('melee tape hits on retraction; a planted pomegranate can burst behind the swing only after detonation', () => {
  for (const id of ['atk07','field28']) {
    const game = encounter('toolbox', id);
    const front = enemy(game, 121);
    const rear = enemy(game, 81);
    fire(game);
    advance(game, 6);
    assert.equal(front.hp, 100, id);
    advance(game, 55);
    assert.ok(front.hp < 100, id);
    assert.equal(rear.hp, id==='field28' ? 97.64 : 100, id);
  }
});

test('a toolbox honeycomb leaves its center hollow and lasts a full second', () => {
  const game = encounter('toolbox', 'atk08');
  const center = enemy(game, 125, 145, 1);
  const rim = enemy(game, 125, 154, 1);
  fire(game);
  advance(game, 54);
  assert.equal(center.hp, 100);
  assert.equal(rim.hp, 98);
  center.y = 154;
  advance(game, 3);
  assert.equal(center.hp, 98);
  const late = enemy(game, 125, 154, 1);
  advance(game, 13);
  assert.equal(late.hp, 98);
  const after = enemy(game, 125, 154, 1);
  advance(game, 2);
  assert.equal(after.hp, 100);
});

test('a glass pomegranate expires after two seconds even if an enemy arrives immediately afterwards', () => {
  const game = encounter('field28');
  fire(game);
  advance(game, 122);
  const late = enemy(game, 196);
  advance(game, 18);
  assert.equal(late.hp, 100);
});

test('the nearer body blocks the lighthouse beam even when the two hitboxes overlap', () => {
  const game = encounter('atk12');
  const front = enemy(game, 160), back = enemy(game, 165);
  fire(game); advance(game, 55);
  assert.ok(front.hp < 100);
  assert.equal(back.hp, 100);
});

test('a horseshoe stopped by cover cannot capture bullets beyond the wall', () => {
  const game = encounter('atk09');
  game.beds.push({kind:'stone', x:132, y:120, w:8, h:50, hp:Infinity});
  const bullet = {x:165, y:151, life:3};
  game.hostile.push(bullet);
  fire(game); advance(game, 40);
  assert.ok(game.hostile.includes(bullet));
});

test('the firefly waits for a boss projectile or floor telegraph before countering', () => {
  for (const type of ['shot','disc']) {
    const game = encounter('field66');
    const idle = enemy(game, 121), boss = enemy(game, 155);
    boss.court = {rank:'mini', index:0};
    court.startCast(game, boss, ['test', api => {
      if (type === 'shot') api.shot(155,145,0,80,.5);
      else api.disc(120,145,12,.5);
    }]);
    fire(game);
    advance(game, 15);
    assert.equal(idle.hp, 100);
    assert.equal(boss.hp, 100);
    boss.cast.time = .45;
    advance(game, 1);
    assert.ok(Math.abs(100 - boss.hp - 3.36) < 1e-8);
  }
});
