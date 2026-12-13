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
  return Object.assign(target, {hp:100, max:100, r:radius, armor:0});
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
  advance(game, 1);
  assert.equal(center.hp, 100);
  assert.equal(rim.hp, 98);
  advance(game, 53);
  assert.equal(center.hp, 98);
  const late = enemy(game, game.patternStrokes[0].center.x, 154, 1);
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

test('fork execution records real post-defense damage by boss class and grants 30% haste only on execution',()=>{
  for(const type of ['mob','bud','mini','mid','boss']){
    for(const rank of [0,3]){
      const game=encounter('field41'),e=enemy(game,140);
      e.type=type;game.smithRanks.field41=rank;
      e.shield=true;
      assert.equal(game.damage(e,10,false,1,'fork'),0);
      assert.equal(e.forkDamage,undefined);
      e.shield=false;
      const landed=game.damage(e,10,false,1,'fork');
      const expected=landed*(['mob','bud'].includes(type)?.70:.40)*(1+.1*rank);
      assert.ok(Math.abs(e.forkDamage-expected)<1e-8);
      e.hp=expected+1.1;
      game.damage(e,1); // fork vulnerability makes this exactly equal to the stored damage.
      assert.ok(e.hp>0);assert.equal(game.forkHaste,0);
      game.damage(e,.01);
      assert.equal(e.hp,0);assert.equal(game.forkHaste,.30);assert.equal(game.forkHasteUntil,game.clock+2);
    }
  }
});

test('water harpoon pierces at 75% base and records each recipient separately',()=>{
  const g=encounter('field41','field01'),front=enemy(g,130),back=enemy(g,160);
  back.type='mini';
  fire(g);advance(g,1);
  assert.ok(Math.abs(100-front.hp-1.5)<1e-8);
  assert.ok(Math.abs(100-back.hp-1.275)<1e-8);
  assert.ok(Math.abs(front.forkDamage-1.5*.7)<1e-8);
  assert.ok(Math.abs(back.forkDamage-1.275*.4)<1e-8);
});

test('honeycomb starts at an off-axis target and drifts 0.4m/s toward the caster for one second',()=>{
  for(const fps of [30,120])for(const partner of [[],['atk03']]){
    const g=encounter('atk08',...partner),target=enemy(g,170,153);
    fire(g);const frame=g.patternStrokes[0],start={...frame.center};
    assert.ok(Math.hypot(start.x-target.x,start.y-target.y)<1e-8);
    target.x+=40;
    function update(frames){
      for(let i=0;i<frames;i++){g.clock+=1/fps;combat.update(g,1/fps,overlaps)}
    }
    update(fps/2);
    assert.ok(Math.abs(Math.hypot(start.x-frame.center.x,start.y-frame.center.y)-6.8)<1e-7);
    const half={...frame.center};
    g.player.x=half.x;g.player.y=half.y+50;
    update(fps/2+1);
    assert.ok(Math.abs(frame.center.x-half.x)<1e-7);
    assert.ok(Math.abs(frame.center.y-half.y-6.8)<1e-7);
    assert.equal(g.patternStrokes.includes(frame),false);
  }
});
