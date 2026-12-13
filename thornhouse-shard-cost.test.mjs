import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness as loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const Run = loadThornhouse('ThornGame.Run');

test('collected shards open consecutive drafts at 7, 10, 13 and later costs on every floor', () => {
  const run = new Run(51);
  run.start();
  assert.ok(run.choose(run.offers[0]));
  for (let reward = 0; reward < 9; reward++) {
    run.floor = Math.floor(reward / 3);
    const cost = 7 + reward * 3;
    assert.equal(run.shardCost, cost);
    for (let n = 1; n <= cost; n++) {
      run.room.drops.push({kind:'shard', x:run.player.x, y:run.player.y});
      run.collect();
      assert.equal(run.shards, n === cost ? 0 : n);
      assert.equal(run.phase, n === cost ? 'reward' : 'play');
    }
    assert.equal(run.crafted, reward + 1);
    assert.ok(run.offers.length > 0);
    run.phase = 'play';
  }
});
