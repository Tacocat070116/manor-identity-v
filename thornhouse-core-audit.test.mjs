import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, Grafts, Attack, Repair, Smith, Foes} = loadThornhouse(
  '({Run: ThornGame.Run, Grafts: ThornGrafts, Attack: ThornAttacks, Repair: ThornRepair, Smith: ThornSmith, Foes: ThornFoes})'
);

function runWith(character, ...items) {
  const run = new Run(73);
  run.start(character);
  run.beds = [];
  for (const item of items) {
    run.phase = 'reward';
    run.offers = [item];
    assert.ok(run.choose(item));
  }
  return run;
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-7, `${actual} should equal ${expected}`);
}

test('forged shears use the advertised bonus in both dash and emergency repair forms', () => {
  for (const rank of [0, 1, 2, 3]) {
    const game = runWith('gardener', 'toolbox', 'shears');
    game.smithRanks.shears = rank;
    const offer = Smith.options(game, 'relic').find(row => row.id === 'shears');
    near(offer.before, .25 * rank);
    assert.match(offer.label, /긴급 수리/);
    const first = game.spawn('bud', 275, 150);
    game.spawn('bud', 320, 150);
    game.spawn('bud', 360, 150);
    const initial = first.hp;
    assert.ok(game.dash());
    Repair.step(game, .08);
    near(initial - first.hp, game.attackPower * 1.14 + offer.before);

    const normal = runWith('gardener', 'shears');
    normal.smithRanks.shears = rank;
    const dash = Smith.options(normal, 'relic').find(row => row.id === 'shears');
    near(dash.before, 1 + .25 * rank);
    normal.player.dx = 1;
    normal.player.dy = 0;
    normal.player.shoot = 1000;
    normal.enemyStep = () => {};
    const target = normal.spawn('bud', normal.player.x + 28, normal.player.y);
    const hp = target.hp;
    assert.ok(normal.dash());
    for (let i = 0; i < 12; i++) normal.step(1 / 60);
    near(hp - target.hp, normal.attackPower + dash.before);
  }
});

test('emergency repair lands eight to sixteen hits based on attack speed at activation', () => {
  for (const [speed, expectedHits] of [[1, 8], [1.12, 8], [1.125, 9], [1.25, 10], [1.5, 12], [2, 16], [2.5, 16]]) {
    const game = runWith('gardener', 'toolbox');
    // The fork's temporary bonus expires before the first strike.
    game.forkHaste = speed - 1;
    game.forkHasteUntil = game.clock + .04;
    const enemies = [275, 320, 360].map(x => game.spawn('bud', x, 150));
    for (const enemy of enemies) enemy.hp = enemy.max = 100;
    game.enemyStep = () => {};

    assert.ok(game.dash());
    assert.equal(game.repair.strikeLimit, expectedHits);
    const hits = [];
    for (let frame = 0; game.repair && frame < 240; frame++) {
      near(game.player.dashCD, 0);
      const before = enemies.map(enemy => enemy.hp);
      game.step(1 / 60);
      enemies.forEach((enemy, index) => {
        if (enemy.hp === before[index]) return;
        assert.ok(!hits.slice(-2).includes(enemy.id));
        near(before[index] - enemy.hp, game.attackPower * 1.14);
        hits.push(enemy.id);
      });
    }
    assert.equal(game.repair, null);
    assert.equal(hits.length, expectedHits);
    near(game.player.dashCD, 20);
    assert.equal(game.dash(), false);
  }
});

test('emergency repair handles one boss or two enemies at seventy percent repeat damage and keeps three-target hits full', () => {
  for (const count of [1, 2, 3]) for (const rank of [0, 3]) for (const speed of [1, 2]) {
    const game = runWith('gardener', 'toolbox', 'shears');
    game.smithRanks.toolbox = rank;
    game.smithRanks.shears = rank;
    game.forkHaste = speed - 1;
    game.forkHasteUntil = game.clock + .04;
    const enemies = [275, 320, 360].slice(0, count).map(x => game.spawn(count === 1 ? 'boss' : 'bud', x, 150));
    for (const enemy of enemies) enemy.hp = enemy.max = 1000;
    game.enemyStep = () => {};
    const expectedHits = 8 * speed;
    const power = game.attackPower * (1.14 + .054 * rank) + .25 * rank;
    const hp = game.player.hp;
    const hits = [];

    assert.ok(game.dash());
    assert.equal(game.repair.strikeLimit, expectedHits);
    for (let frame = 0; game.repair && frame < 240; frame++) {
      game.hurt('contact', enemies[0]);
      near(game.player.hp, hp);
      const before = enemies.map(enemy => enemy.hp);
      game.step(1 / 60);
      enemies.forEach((enemy, index) => {
        if (enemy.hp === before[index]) return;
        const repeated = count < 3 && hits.length >= count;
        near(before[index] - enemy.hp, power * (repeated ? .7 : 1));
        if (count === 3) assert.ok(!hits.slice(-2).includes(enemy.id));
        else assert.equal(enemy.id, enemies[hits.length % count].id);
        hits.push(enemy.id);
      });
    }
    assert.equal(game.repair, null);
    assert.equal(hits.length, expectedHits);
    near(game.player.dashCD, 20);
    assert.equal(game.dash(), false);

    // The ability's immunity ends immediately, independently of its hit ward.
    game.player.ward = 0;
    game.player.wardUntil = 0;
    game.hurt('contact', enemies[0]);
    near(game.player.hp, hp - 1);
  }
});

test('emergency repair continues after a kill and stops with its cooldown when the last target falls', () => {
  const game = runWith('gardener', 'toolbox', 'feather');
  const first = game.spawn('bud', 275, 150);
  const second = game.spawn('bud', 320, 150);
  first.hp = 1;
  assert.ok(game.dash());
  assert.equal(game.repair.strikeLimit, 9);
  Repair.step(game, .08);
  assert.equal(first.hp, 0);
  assert.ok(game.repair);
  near(game.player.dashCD, 0);
  assert.equal(game.repairAllies.length, 1);
  near(game.repairAllies[0].until - game.clock, 4);

  second.hp = 1;
  Repair.step(game, .12);
  assert.equal(second.hp, 0);
  assert.equal(game.repair, null);
  assert.equal(game.repairAllies.length, 2);
  near(game.player.dashCD, 20);
});

test('emergency repair rejects missing, shielded and unreachable targets without spending its cooldown', () => {
  const game = runWith('gardener', 'toolbox');
  assert.equal(game.dash(), false);
  near(game.player.dashCD, 0);
  const enemy = game.spawn('bud', 275, 150);
  enemy.shield = true;
  assert.equal(game.dash(), false);
  near(game.player.dashCD, 0);
  enemy.shield = false;
  game.beds = [{kind:'stone', x:240, y:115, w:70, h:70, hp:Infinity}];
  assert.equal(game.dash(), false);
  near(game.player.dashCD, 0);
});

test('emergency repair safely ends an interrupted flight when its target dies, shields or loses a landing', () => {
  for (const reason of ['death', 'shield', 'landing']) {
    const game = runWith('gardener', 'toolbox');
    const enemy = game.spawn('bud', 275, 150);
    if (reason === 'landing') game.spawn('bud', 360, 150);
    const from = {x:game.player.x, y:game.player.y};
    game.player.invul = 0;
    assert.ok(game.dash());
    Repair.step(game, .04);
    const destination = game.repair.flight.to;
    const before = enemy.hp;
    if (reason === 'death') enemy.hp = 0;
    if (reason === 'shield') enemy.shield = true;
    if (reason === 'landing') {
      game.beds = [{kind:'stone', x:destination.x-7, y:destination.y-7, w:14, h:14, hp:Infinity}];
      // Keep the second target available so the current landing itself is revalidated.
      game.clearPath = origin => origin !== enemy;
    } else {
      game.beds = [{kind:'stone', x:game.player.x-7, y:game.player.y-7, w:14, h:14, hp:Infinity}];
    }
    Repair.step(game, .04);
    assert.equal(game.repair, null);
    near(game.player.dashCD, 20);
    near(game.player.x, from.x);
    near(game.player.y, from.y);
    near(enemy.hp, reason === 'death' ? 0 : before);
    const hp = game.player.hp;
    game.hurt('contact', enemy);
    near(game.player.hp, hp - 1);
  }
});

test('a perfume double applies half of its current ember damage; a player burn stays full', () => {
  for (const rank of [0, 1, 2, 3]) {
    const game = runWith('perfumer', 'perfume', 'ember');
    game.smithRanks.perfume = rank;
    const enemy = game.spawn('bud', 275, 150);
    const double = {x: 240, y: 150, volley: 0};
    Grafts.cloneFire(game, double);
    const bolt = game.bolts[0];
    near(bolt.power, game.attackPower * (.75 + rank * .06));
    Attack.hit(game, enemy, bolt.power, bolt.attack);
    const hp = enemy.hp;
    Attack.updateBurns(game, .5);
    near(hp - enemy.hp, bolt.power * .5 * .20);

    Attack.hit(game, enemy, game.attackPower, Attack.volley());
    const afterPlayerHit = enemy.hp;
    Grafts.cloneFire(game, double);
    Attack.hit(game, enemy, bolt.power, game.bolts.at(-1).attack);
    Attack.updateBurns(game, .5);
    near(afterPlayerHit - enemy.hp, bolt.power + game.attackPower * .20);
  }
});

test('dash shears only mark enemies the character actually grazes around stone corners', () => {
  const game = runWith('gardener', 'shears');
  game.beds = [{kind:'stone', x:240, y:150, w:24, h:25, hp:Infinity}];
  Object.assign(game.player, {x:234, y:158, dx:1, dy:0, shoot:1000});
  game.enemyStep = () => {};
  const behindStone = game.spawn('bud', 247, 143);
  const exposed = game.spawn('bud', 228, 151);
  const hp = behindStone.hp;
  assert.equal(game.reaches(behindStone), false);
  assert.equal(game.reaches(exposed), true);
  assert.ok(game.dash());
  for (let i = 0; i < 12; i++) game.step(1 / 60);
  near(behindStone.hp, hp);
  near(exposed.hp, hp - game.attackPower - 1);
});

test('emotion release starts its cooldown when either ten-second zone ends', () => {
  for (const [roll, kind] of [[.25, 'joy'], [.75, 'sorrow']]) {
    for (const rank of [0, 3]) {
      const game = runWith('mime', 'brokenMask');
      game.smithRanks.brokenMask = rank;
      game.rng = () => roll;
      assert.ok(game.dash());
      assert.equal(game.roomEmotion, kind);
      near(game.emotion.until - game.clock, 10);
      near(game.player.dashCD, 0);
      assert.equal(game.dash(), false);

      // The frame crosses the zone boundary by 10 ms.
      game.clock = game.emotion.until - .02;
      game.step(.03);
      assert.equal(game.emotion, null);
      const cooldown = 15 - .5 * rank;
      near(game.player.dashCD, cooldown - .01);
      for (let i = 0; i < Math.round(cooldown * 100) - 2; i++) game.step(.01);
      near(game.player.dashCD, .01);
      assert.equal(game.dash(), false);
      game.step(.01);
      assert.ok(game.dash());
    }
  }
});

test('joy immediately splits each hit among living targets and permits kills before expiry', () => {
  const game = runWith('mime', 'brokenMask');
  const [first, second, shielded] = [275, 310, 350].map(x => game.spawn('bud', x, 150));
  first.hp = 2;
  second.hp = 12;
  shielded.shield = true;
  const shieldHP = shielded.hp;
  game.rng = () => .25;
  assert.ok(game.dash());

  Attack.hit(game, second, 6, Attack.volley());
  near(first.hp, 0);
  near(second.hp, 9);
  near(shielded.hp, shieldHP);
  assert.equal(game.kills, 1);
  assert.equal(game.roomEmotion, 'joy');
  Attack.hit(game, second, 4, Attack.volley());
  near(second.hp, 5);
  near(shielded.hp, shieldHP);

  game.clock = game.emotion.until;
  game.player.shoot = 100;
  game.step(.01);
  assert.equal(game.emotion, null);
  near(second.hp, 5);
  near(shielded.hp, shieldHP);
});

test('joy locks the recipients of a hit across boss shield changes and applies target bonuses only once', () => {
  const game = runWith('mime', 'brokenMask');
  game.floor = 2;
  const boss = game.spawn('boss', 240, 130);
  const minion = game.spawn('mob', 330, 150, Foes.species[0]);
  boss.max = boss.hp = 30;
  minion.hp = minion.max = 30;
  minion.forkScale = 1;
  game.rng = () => .25;
  assert.ok(game.dash());

  game.damage(minion, 20);
  near(minion.hp, 19);
  near(boss.hp, 20);
  assert.ok(boss.shield);
  const buds = game.enemies.filter(enemy => enemy.type === 'bud');
  assert.equal(buds.length, 2);
  for (const bud of buds) {
    near(bud.hp, bud.max);
    bud.hp = 1;
    bud.xp = 0;
  }
  game.damage(buds[0], 3);
  near(minion.hp, 18);
  near(boss.hp, 20);
  assert.equal(boss.shield, false);
  assert.equal(game.kills, 2);
});

test('sorrow raises incoming damage by eighteen percent only in the affected room', () => {
  const game = runWith('mime', 'brokenMask');
  const enemy = game.spawn('bud', 275, 150);
  enemy.hp = 50;
  game.rng = () => .75;
  assert.ok(game.dash());
  near(game.moveRate(enemy), .94);
  near(Attack.hit(game, enemy, 10, Attack.volley()), 11.8);

  const otherRoom = Object.values(game.room.doors)[0];
  game.enter(otherRoom);
  const outside = game.spawn('bud', 275, 150);
  outside.hp = 50;
  assert.equal(game.roomEmotion, null);
  near(game.moveRate(outside), 1);
  near(Attack.hit(game, outside, 10, Attack.volley()), 10);
});
