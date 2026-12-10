import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,points,smith}=loadThornhouse('({ Run:ThornGame.Run, points:ThornHealth.points, smith:ThornSmith })');

test('numeric HP keeps actual damage, medicine, maximum health and overheal ratios',()=>{
  const game=new Run(914);
  game.start('gardener');
  assert.ok(game.choose('toolbox'));
  const p=game.player;
  assert.equal(points(p.hp),400);
  assert.equal(points(p.max),400);
  p.invul=0;
  game.hurt('hazard',{x:p.x,y:p.y},.75);
  assert.equal(points(p.hp),325);
  assert.equal(points(p.hp)/points(p.max),p.hp/p.max);
  const potion=smith.potion(game);
  assert.equal(points(potion.after-potion.before),75);
  game.room.clear=true;
  game.room.smith={x:p.x,y:p.y};
  game.phase='smith';
  game.coins=100;
  assert.ok(smith.buyPotion(game,potion.before));
  assert.equal(points(p.hp),400);
  assert.equal(points(0),0);
  assert.equal(points(.1+.2),30);
});
