import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, Books, Smith} = loadThornhouse(`({
  Run: ThornGame.Run, Books: ThornBooks, Smith: ThornSmith
})`);

function near(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should equal ${expected}`);
}

function take(game, id) {
  game.phase = 'reward';
  game.offers = [id];
  assert.ok(game.choose(id), `could not equip ${id}`);
}

function arena(character, ...items) {
  const game = new Run(241);
  game.start(character);
  for (const id of items) take(game, id);
  game.phase = 'play';
  game.beds = [];
  game.enemies = [];
  game.room.clear = false;
  game.room.drops = [];
  game.nextWave = 0;
  game.player.invul = 0;
  // Isolate the character effect while retaining the actual frame and collision pipeline.
  game.player.shoot = 10000;
  game.enemyStep = () => {};
  return game;
}

function target(game, x = 350, y = 150) {
  const enemy = game.spawn('bud', x, y);
  enemy.hp = enemy.max = 1000;
  enemy.xp = 0;
  return enemy;
}

function advance(game, seconds, input = {}) {
  let left = seconds;
  while (left > 1e-9) {
    const dt = Math.min(.01, left);
    assert.equal(game.phase, 'play', 'the isolated encounter must stay active');
    game.step(dt, input);
    left -= dt;
  }
}

function damagePlayer(game, kind, source) {
  game.player.invul = 0;
  game.hurt(kind, source);
}

test('perfume replays each position two seconds later, lasts eight seconds and cannot be stacked', () => {
  const game = arena('perfumer', 'perfume');
  target(game, 430);
  assert.ok(game.dash());
  assert.equal(game.images.length, 1);
  const image = game.images[0], initialX = image.x;
  near(game.perfumeUntil - game.clock, 8);
  assert.equal(game.dash(), false);
  advance(game, .7, {x: 1});
  const turnX = game.player.x, turnY = game.player.y;
  advance(game, .7, {y: 1});
  const stopY = game.player.y;
  advance(game, .6);
  near(image.x, initialX);
  near(image.y, turnY);
  advance(game, .7);
  near(image.x, turnX);
  near(image.y, turnY);
  advance(game, .7);
  near(image.x, turnX);
  near(image.y, stopY);
  near(game.player.dashCD, 0);
  advance(game, 4.6);
  assert.equal(game.images.length, 0);
  near(game.perfumeUntil, 0);
  near(game.player.dashCD, 10);
});

test('a newly equipped perfume casts and fires from the pre-cast trail on variable frames', () => {
  const game = arena('perfumer');
  target(game, 440);
  const startX = game.player.x, startY = game.player.y;
  // The two-second lookback falls between 31 ms simulation frames.
  for (let i = 0; i < 77; i++) game.step(.031, {x: i < 34 ? -1 : 0});
  take(game, 'perfume');
  const castAt = game.clock;
  assert.ok(game.dash());
  const image = game.images[0];
  near(image.x, startX - 87 * (castAt - 2));
  near(image.y, startY);
  game.phase = 'paused';
  game.step(.033, {y: 1});
  near(game.clock, castAt);
  game.phase = 'play';
  advance(game, .92);
  const bolt = game.bolts.find(shot => shot.attack.clone);
  assert.ok(bolt);
  near(image.x, startX - 87 * (34 * .031));
  near(bolt.attack.origin.x, image.x);
  near(bolt.attack.origin.y, image.y);
});

test('a perfume double replays an instant relocation without crossing the intervening tiles', () => {
  const game = arena('perfumer', 'perfume');
  target(game, 430);
  assert.ok(game.dash());
  const image = game.images[0], before = game.player.x;
  advance(game, .5);
  game.player.x = before - 100;
  advance(game, 1.99);
  near(image.x, before);
  advance(game, .01);
  near(image.x, game.player.x);
});

test('perfume waits for its scaled attack interval and caps its fastest cadence at 0.35 seconds', () => {
  for (const [interval, expected] of [[.46, .92], [.30, .60], [.05, .35]]) {
    const game = arena('perfumer', 'perfume');
    game.player.interval = interval;
    target(game, 440);
    assert.ok(game.dash());
    const image = game.images[0];
    advance(game, expected - .01);
    assert.equal(image.volley, 0);
    advance(game, .01);
    assert.equal(image.volley, 1);
    advance(game, expected - .01);
    assert.equal(image.volley, 1);
    advance(game, .01);
    assert.equal(image.volley, 2);
  }
});

test('perfume preserves the forged damage coefficient and halves split bonus damage', () => {
  for (const rank of [0, 1, 2, 3]) {
    const game = arena('perfumer', 'perfume', 'split');
    game.smithRanks.perfume = rank;
    target(game, 440);
    assert.ok(game.dash());
    advance(game, .92);
    const bolts = game.bolts.filter(bolt => bolt.attack.clone);
    assert.equal(bolts.length, 2);
    near(bolts.reduce((sum, bolt) => sum + bolt.power, 0),
      game.attackPower * (.75 + .06 * rank) * (1 + .34 * .5));
  }
});

test('an active perfume double uses current attack speed when scheduling its next attack', () => {
  const game = arena('perfumer', 'perfume');
  target(game, 440);
  assert.ok(game.dash());
  const image = game.images[0];
  advance(game, .90);
  game.player.interval = .20;
  advance(game, .02);
  assert.equal(image.volley, 1);
  advance(game, .39);
  assert.equal(image.volley, 1);
  advance(game, .01);
  assert.equal(image.volley, 2);
});

test('perfume attacks do not create any of the seven spellbook effects', () => {
  for (const id of Object.keys(Books.catalog)) {
    const game = arena('perfumer', 'perfume', id);
    const enemy = target(game, 315);
    target(game, 345);
    assert.ok(game.dash());
    advance(game, 3.1);
    assert.ok(enemy.hp < 1000, `${id}: the double must actually hit`);
    assert.equal(game.bookQueue.length, 0, id);
    assert.ok(game.bolts.every(bolt => !bolt.book && !bolt.bookReturn), id);
    assert.equal(game.bookMarkTarget, null, id);
    assert.ok(!enemy.bookFrostUntil, id);
  }
});

test('perfume consumes its double only when an attack would remove health', () => {
  const game = arena('perfumer', 'perfume');
  const enemy = target(game);
  const hp = game.player.hp;
  assert.ok(game.dash());

  game.player.invul = .5;
  game.hurt('contact', enemy);
  near(game.player.hp, hp);
  assert.equal(game.images.length, 1, 'ordinary invulnerability must preserve the double');

  game.pendants.pendant05 = 1;
  damagePlayer(game, 'contact', enemy);
  near(game.player.hp, hp);
  assert.equal(game.images.length, 1, 'the first-hit buckler must resolve before the double');

  damagePlayer(game, 'contact', enemy);
  near(game.player.hp, hp);
  assert.equal(game.images.length, 0);
  near(game.perfumeUntil, 0);
  near(game.player.dashCD, 10);
  damagePlayer(game, 'contact', enemy);
  near(game.player.hp, hp - 1);
});

test('perfume starts its reduced cooldown after both early defense and natural expiry', () => {
  for (const early of [false, true]) {
    const game = arena('perfumer', 'perfume', 'amber');
    game.smithRanks.amber = 3;
    game.talents.breath = 2;
    const enemy = target(game);
    const cooldown = 10 * .775 / 1.14;
    near(game.skillCooldown, cooldown);
    assert.ok(game.dash());
    advance(game, early ? .5 : 8);
    if (early) damagePlayer(game, 'projectile', {owner: enemy.id, x: enemy.x, y: enemy.y, vx: -100, vy: 0});
    near(game.player.dashCD, cooldown);
    assert.equal(game.dash(), false);
    advance(game, cooldown - .01);
    assert.equal(game.dash(), false);
    advance(game, .01);
    assert.ok(game.dash());
    assert.equal(game.images.length, 1);
  }
});

test('a defended hit keeps fired perfume projectiles alive but interrupts its continuous siphon', () => {
  const game = arena('perfumer', 'perfume');
  const enemy = target(game, 400);
  assert.ok(game.dash());
  advance(game, .92);
  const bolt = game.bolts.find(b => b.attack.clone);
  assert.ok(bolt);
  damagePlayer(game, 'contact', enemy);
  assert.ok(game.bolts.includes(bolt));
  advance(game, 1);
  assert.ok(enemy.hp < 1000, 'a shot already in flight must still hit after the double disappears');

  const siphon = arena('perfumer', 'perfume', 'atk06');
  const victim = target(siphon, 300);
  assert.ok(siphon.dash());
  advance(siphon, .92 + .22);
  assert.ok(victim.hp < 1000, 'the double must begin a real siphon');
  assert.ok(siphon.patternStrokes.some(stroke => stroke.cast.attack.clone));
  damagePlayer(siphon, 'contact', victim);
  const remaining = victim.hp;
  advance(siphon, .7);
  near(victim.hp, remaining);
  assert.ok(!siphon.patternStrokes.some(stroke => stroke.cast.attack.clone));
});

test('the same perfume double travels across rooms and floors without extending its lifetime', () => {
  const game = arena('perfumer', 'perfume');
  target(game);
  assert.ok(game.dash());
  const image = game.images[0], until = game.perfumeUntil;
  advance(game, 1);
  const next = Object.values(game.room.doors)[0];
  game.enter(next);
  assert.equal(game.images.length, 1);
  assert.equal(game.images[0], image);
  assert.equal(image.room, game.roomId);
  assert.equal(image.floor, game.floor);
  near(game.perfumeUntil, until);
  const entryX = game.player.x, entryY = game.player.y;
  near(image.x, entryX);
  near(image.y, entryY);
  game.beds = []; game.enemies = []; target(game, 430);
  advance(game, 1.99, {y: 1});
  near(image.x, entryX);
  near(image.y, entryY);

  game.phase = 'stairs';
  assert.ok(game.descend());
  assert.equal(game.images.length, 1);
  assert.equal(game.images[0], image);
  assert.equal(image.room, game.roomId);
  assert.equal(image.floor, game.floor);
  near(image.x, game.player.x);
  near(image.y, game.player.y);
  near(game.perfumeUntil, until);
  assert.equal(game.dash(), false);
});

test('hood retains two extra hearts and the ordinary five-second dash', () => {
  const game = arena('mercenary', 'hood');
  target(game);
  near(game.player.max, 6);
  near(game.player.hp, 6);
  near(game.skillCooldown, 5);
  const before = game.player.x;
  game.player.dx = 1;
  game.player.dy = 0;
  assert.ok(game.dash());
  advance(game, .2);
  assert.ok(game.player.x > before);
  near(game.player.dashCD, 4.8);
  assert.equal(game.images.length, 0);
  assert.equal(game.repair, null);
});

test('hood counters actual contact, projectile and hazard damage with full attack power', () => {
  for (const kind of ['contact', 'projectile', 'hazard']) {
    const game = arena('mercenary', 'hood');
    const enemy = target(game);
    game.player.power = 6;
    game.player.ward = .5;
    game.player.wardUntil = 10;
    const source = kind === 'contact' ? enemy : {owner: enemy.id, x: 300, y: 150};
    damagePlayer(game, kind, source);
    near(game.player.hp, 5.5);
    near(enemy.hp, 1000 - game.attackPower);
  }
});

test('hood counter has a three-second cooldown that is not restarted by blocked counters', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  damagePlayer(game, 'contact', enemy);
  const once = 1000 - game.attackPower;
  near(enemy.hp, once);
  advance(game, 2.9);
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, once);
  advance(game, .1);
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, once - game.attackPower);
});

test('fully absorbed or invulnerable hits do not spend the hood counter', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  game.player.ward = 1;
  game.player.wardUntil = 10;
  damagePlayer(game, 'contact', enemy);
  near(game.player.hp, 6);
  near(enemy.hp, 1000);
  game.hurt('contact', enemy);
  near(enemy.hp, 1000);
  damagePlayer(game, 'contact', enemy);
  near(game.player.hp, 5);
  near(enemy.hp, 1000 - game.attackPower);
});

test('hood counter neither triggers a spellbook nor executes accumulated fork damage', () => {
  const game = arena('mercenary', 'hood', 'bookFuse');
  const enemy = target(game);
  enemy.hp = 10;
  enemy.forkDamage = 9;
  enemy.forkScale = 1;
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, 8);
  near(enemy.forkDamage, 9);
  near(game.forkHaste, 0);
  assert.equal(game.bookQueue.length, 0);
  assert.equal(game.kills, 0);
});

test('a lethal hood hit still counters once with full attack power and then resolves defeat', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  game.player.hp = .25;
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, 1000 - game.attackPower);
  near(game.player.hp, 0);
  assert.equal(game.phase, 'lost');
});

test('hood combat recovery is fixed, forged up to 0.4 hearts and capped at missing health', () => {
  for (const rank of [0, 1, 2, 3]) {
    const game = arena('mercenary', 'hood');
    const enemy = target(game);
    game.smithRanks.hood = rank;
    game.player.power = 40;
    damagePlayer(game, 'contact', enemy);
    advance(game, 6.99);
    near(game.player.hp, 5);
    advance(game, .01);
    near(game.player.hp, 5.25 + .05 * rank);
    game.player.hp = game.player.max - .1;
    advance(game, 7);
    near(game.player.hp, game.player.max);
  }
});

test('every damaging hood hit restarts seven seconds, including counter cooldown and missing owner', () => {
  for (const sourceKind of ['cooldown', 'ownerless']) {
    const game = arena('mercenary', 'hood');
    const enemy = target(game);
    damagePlayer(game, 'contact', enemy);
    advance(game, 2);
    damagePlayer(game, sourceKind === 'cooldown' ? 'contact' : 'hazard', sourceKind === 'cooldown' ? enemy : {x: 240, y: 150});
    const hp = game.player.hp;
    advance(game, 6.99);
    near(game.player.hp, hp);
    advance(game, .01);
    near(game.player.hp, hp + .25);
  }
});

test('empty rooms cannot bank hood recovery time for the next encounter', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  damagePlayer(game, 'contact', enemy);
  advance(game, 3);
  game.enemies = [];
  game.room.clear = true;
  advance(game, 20);
  near(game.player.hp, 5);
  game.room.clear = false;
  target(game);
  advance(game, 6.99);
  near(game.player.hp, 5);
  advance(game, .02);
  near(game.player.hp, 5.25);
});

test('changing rooms resets hood recovery progress', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  damagePlayer(game, 'contact', enemy);
  advance(game, 6);
  const next = Object.values(game.room.doors)[0];
  game.enter(next);
  game.beds = [];
  game.enemies = [];
  game.room.clear = false;
  game.room.drops = [];
  game.nextWave = 0;
  target(game);
  advance(game, 6.99);
  near(game.player.hp, 5);
  advance(game, .02);
  near(game.player.hp, 5.25);
});

test('enemy damage wins over hood recovery when a projectile lands on the seven-second boundary', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  damagePlayer(game, 'contact', enemy);
  advance(game, 6.99);
  game.hostile.push({owner: enemy.id, x: game.player.x, y: game.player.y, vx: 0, vy: 0, life: 1});
  game.step(.01);
  near(game.player.hp, 4);
  advance(game, 6.99);
  near(game.player.hp, 4);
  advance(game, .01);
  near(game.player.hp, 4.25);
});

test('eternal perfume preserves ten seconds, fixed 0.75-second attacks and its forged damage', () => {
  for (const [rank, attackInterval] of [[0, .05], [1, .46], [3, 1]]) {
    const game = arena('perfumer', 'perfume', 'eternalPerfume');
    game.smithRanks.perfume = rank;
    game.player.interval = attackInterval;
    target(game, 440);
    assert.ok(game.dash());
    const image = game.images[0];
    near(game.perfumeUntil - game.clock, 10);
    advance(game, .74);
    assert.equal(image.volley, 0);
    advance(game, .01);
    assert.equal(image.volley, 1);
    const bolt = game.bolts.find(shot => shot.attack.clone);
    assert.ok(bolt);
    near(bolt.power, game.attackPower * (4.5 + .36 * rank));
    advance(game, 9);
    assert.equal(image.volley, 13);
    advance(game, .25);
    assert.equal(game.images.length, 0);
    near(game.player.dashCD, 10);
  }
});

test('eternal perfume shares the two-second trail and the cooldown after one-hit defense', () => {
  const game = arena('perfumer', 'perfume', 'eternalPerfume', 'amber');
  const enemy = target(game, 430);
  assert.ok(game.dash());
  const image = game.images[0], start = image.x, hp = game.player.hp;
  advance(game, .6, {x: 1});
  near(image.x, start);
  const end = game.player.x;
  advance(game, 2);
  near(image.x, end);
  const until = game.perfumeUntil;
  game.enter(Object.values(game.room.doors)[0]);
  assert.equal(game.images.length, 1);
  assert.equal(game.images[0], image);
  assert.equal(image.room, game.roomId);
  near(game.perfumeUntil, until);
  damagePlayer(game, 'contact', enemy);
  near(game.player.hp, hp);
  assert.equal(game.images.length, 0);
  near(game.player.dashCD, 8.2);
});

test('immortal hood reflects actual lost hearts at 1200% without inheriting the base counter cooldown', () => {
  const game = arena('mercenary', 'hood');
  const enemy = target(game);
  damagePlayer(game, 'contact', enemy);
  const afterBaseCounter = enemy.hp;
  take(game, 'immortalHood');
  near(game.player.max, 10);
  near(game.player.hp, 9);
  game.player.power = 30;
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, afterBaseCounter - 12);
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, afterBaseCounter - 24);
  game.player.ward = .5;
  game.player.wardUntil = 10;
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, afterBaseCounter - 30);
  game.player.hp = .25;
  damagePlayer(game, 'contact', enemy);
  near(enemy.hp, afterBaseCounter - 33);
  assert.equal(game.phase, 'lost');
});

test('immortal hood quotes percentage upgrades and heals from bonus attack in an empty room', () => {
  for (const rank of [0, 1, 2, 3]) {
    const game = arena('mercenary', 'hood');
    game.smithRanks.hood = rank;
    const baseQuote = Smith.options(game, 'relic').find(row => row.id === 'hood');
    assert.equal(baseQuote.unit, '칸');
    near(baseQuote.before, .25 + rank * .05);
    take(game, 'immortalHood');
    const quote = Smith.options(game, 'relic').find(row => row.id === 'hood');
    assert.equal(quote.unit, '%');
    assert.match(quote.label, /추가 공격력/);
    assert.doesNotMatch(quote.label, /전투 중/);
    near(quote.before, 40 + rank * 4);
    game.player.power = 4;
    game.player.hp = 5;
    game.room.clear = true;
    advance(game, 6.99);
    near(game.player.hp, 5);
    advance(game, .01);
    near(game.player.hp, 5 + 2 * (.4 + rank * .04));
  }
});

test('immortal hood keeps its recovery streak across rooms', () => {
  const game = arena('mercenary', 'hood', 'immortalHood');
  const enemy = target(game);
  game.player.power = 4;
  game.player.hp = 5;
  damagePlayer(game, 'contact', enemy);
  advance(game, 6);
  game.enter(Object.values(game.room.doors)[0]);
  game.beds = [];
  game.enemies = [];
  game.room.clear = true;
  game.room.drops = [];
  advance(game, .99);
  near(game.player.hp, 4);
  advance(game, .01);
  near(game.player.hp, 4.8);
});

test('immortal hood does not replace zero bonus attack with base hood fixed healing', () => {
  const game = arena('mercenary', 'hood', 'immortalHood');
  near(game.bonusAttackPower, 0);
  game.player.hp = 5;
  game.room.clear = true;
  advance(game, 14);
  near(game.player.hp, 5);
});
