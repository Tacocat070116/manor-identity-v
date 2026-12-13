import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse, buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';

const {Run, Books, Smith, engravings, Mercenary, Foes, W, H} = loadThornhouse(`({
  Run: ThornGame.Run, Books: ThornBooks, Smith: ThornSmith, engravings: ThornEngravings, Mercenary: ThornMercenary, Foes: ThornFoes, W: ThornDungeon.W, H: ThornDungeon.H
})`);

function near(actual, expected, tolerance = 1e-7) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} should equal ${expected}`);
}

function take(game, id) {
  if (engravings.catalog[id]) return assert.ok(buyTestEngraving(game, Smith, id), id);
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
  enemy.armor = 0;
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
  target(game, 230, 200);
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
    target(game, 320);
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
    target(game, 320);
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
  target(game, 320);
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
  game.player.invul=0;game.hurt('contact',enemy,.5);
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
    const cooldown = 10 * .88 / 1.14;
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
  const enemy = target(game, 320);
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
  advance(siphon, .92 + .5);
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

function merc(...items) { return arena('mercenary', 'hood', ...items); }
function impacts(game) { return game.events.filter(event => event.type === 'airImpact'); }
function recordHits(game) {
  const hits = [], damage = game.damage.bind(game);
  game.damage = (enemy, power, melee, pin, source) => {
    const dealt = damage(enemy, power, melee, pin, source);
    hits.push({enemy, source, dealt, time:game.clock});
    return dealt;
  };
  return hits;
}

test('dash-only shears never block a current or future exclusive',()=>{
  for(const hero of ['mercenary','perfumer','mime','knight']){
    const g=arena(hero),id=g.exclusiveOffer;
    assert.equal(g.canChoose('shears'),false);
    g.inventory.shears=1;
    const choices=g.drawRelics({count:20});
    assert.ok(choices.includes(id));assert.ok(!choices.includes('shears'));
    take(g,id);
  }
  assert.ok(arena('gardener','toolbox').canChoose('shears'));
});

test('green hood grants hearts once and normal forge ranks shorten only the end cooldown', () => {
  const g = arena('mercenary', 'vial'), p = g.player;
  p.hp = .25;
  const max = p.max;
  take(g, 'hood');
  near(p.max, max + 2); near(p.hp, 2.25);
  g.phase = 'reward'; g.offers = ['hood']; assert.equal(g.choose('hood'), false);
  g.phase = 'play';
  for (let rank = 0; rank <= 3; rank++) {
    g.smithRanks.hood = rank;
    const row = Smith.options(g,'relic').find(o => o.id === 'hood');
    near(row.before, 20 - rank * .5); near(row.after, 20 - Math.min(3, rank+1) * .5);
    near(row.cost, [36,58,84,0][rank]); near(g.skillCooldown, row.before);
    g.player.dashCD = 0; assert.ok(g.dash()); near(g.player.dashCD, 0);
    g.enter(Object.values(g.room.doors)[0]); near(g.player.dashCD, row.before);
    near(p.max, max+2); near(p.hp, 2.25);
  }
  take(g, 'amber'); g.talents.breath = 2;
  near(g.skillCooldown, 18.5 * .91 / 1.14);
  assert.equal(g.canChoose('immortalHood'),false);
});

test('one call lands 9 aimed and 18 random bombs on fixed simulation deadlines, even across missed render frames', () => {
  const g = merc(), nearEnemy = target(g, 310, 150), farEnemy = target(g, 430, 150);
  g.rng = () => 0;
  const hits = recordHits(g);
  g.pendants.pendant06 = 1;
  assert.ok(g.dash()); const raid = g.airRaid;
  near(g.passiveCastUntil,4);
  advance(g,.55,{x:-1});
  const fireAt = raid.bombs[0].at, clock = g.clock;
  for(const phase of ['paused','reward','shop','smith']) {
    g.phase = phase; g.step(2); near(g.clock, clock); near(raid.bombs[0].at,fireAt);
  }
  g.phase = 'play'; assert.equal(g.dash(), false); near(g.passiveCastUntil,4);
  near(g.player.dashTime,0); near(raid.x,W/2); near(g.player.x,raid.x);
  // Render stalls can cross many event deadlines in a single scheduler update.
  for (const time of [.69,.7,1.51,2.82,4.77,6,7.699,7.7]) {
    g.clock = time; Mercenary.tick(g);
    if(time<7.7)near(g.player.dashCD,0);
    if(time===7.699){assert.equal(raid.landed,26);assert.equal(g.dash(),false)}
  }
  assert.equal(raid.warned,27); assert.equal(raid.landed,27);
  assert.equal(impacts(g).length,27); assert.equal(new Set(impacts(g).map(e=>e.index)).size,27);
  near(raid.bombs[0].at,.7); near(raid.bombs[26].at,7.7);
  near(raid.end,7.7);near(raid.bombs[26].at-raid.bombs[0].at,7);
  raid.bombs.forEach((b,i)=>{
    near(b.at,.7+i*7/26); near(b.at-b.warnAt,.7);
    assert.equal(b.aimed,i<9);
    near(b.x,i<9?(i%2?430:310):19); near(b.y,i<9?150:H/2-60);
  });
  const blasts = hits.filter(h=>h.source==='airBlast');
  assert.equal(blasts.filter(h=>h.enemy===nearEnemy).length,5);
  assert.equal(blasts.filter(h=>h.enemy===farEnemy).length,4);
  assert.equal(blasts.length,9);
  blasts.forEach(h=>near(h.dealt,2.4)); near(blasts.reduce((s,h)=>s+h.dealt,0),21.6);
  assert.equal(hits.filter(h=>h.source==='airBurn' && h.time<=1.51).length,2);
  near(g.player.dashCD,20); assert.equal(g.airRaid,null);
  advance(g,19.99); assert.equal(g.dash(),false); advance(g,.01); assert.ok(g.dash());
});

test('a warned position stays fixed after a target moves or dies; clipped fallback stays in the original room',()=>{
  const g=merc(); g.player.x=20; g.player.y=27;
  const a=target(g,80,70), b=target(g,130,60); g.rng=()=>0;
  g.dash(); const raid=g.airRaid, first=raid.bombs[0];
  near(first.x,80); a.x=420; a.hp=0;
  advance(g,.27); assert.equal(raid.bombs[1].x,b.x); near(first.x,80);
  b.hp=0; target(g,420,150); g.player.x=360; advance(g,7.43);
  near(first.y,70); assert.equal(raid.landed,27);
  for(const bomb of raid.bombs.slice(2)){
    assert.equal(bomb.aimed,false); near(bomb.x,19); near(bomb.y,26);
  }
});

test('precision never reselects the previous enemy, including a lone boss, and skips shielded or out-of-lane enemies',()=>{
  const g=merc(), boss=g.spawn('boss',430,150); boss.summoned=2;
  const shielded=target(g,80);shielded.shield=true;target(g,310,H/2+85);
  g.rng=()=>0;g.dash();const raid=g.airRaid;advance(g,2.16);
  assert.equal(raid.warned,9);
  for(const b of raid.bombs.slice(0,9)){
    assert.equal(b.aimed,b.index%2===0);
    near(b.x,b.aimed?boss.x:raid.left);
  }
  // With three candidates either remaining enemy may be chosen; exclusion lasts for one selection only.
  const h=merc();target(h,32);target(h,245);target(h,451);
  h.rng=()=>.999;h.dash();advance(h,.27);h.rng=()=>0;advance(h,.27);
  assert.deepEqual(Array.from(h.airRaid.bombs,b=>b.x),[451,245,32]);
});

test('random shells span the room even from the opposite wall and clip vertically at either end',()=>{
  for(const [y,top,bottom] of [[26,26,86],[H-22,H-82,H-22]]){
    const g=merc();g.room.clear=true;g.player.x=W-19;g.player.y=y;g.rng=()=>0;
    g.dash();const raid=g.airRaid;
    near(raid.bombs[0].x,19);near(raid.bombs[0].y,top);
    g.rng=()=>.999999;advance(g,.27);
    near(raid.bombs[1].x,W-19,.001);near(raid.bombs[1].y,bottom,.001);
  }
});

test('one landing deals one hit through cover and refreshes independent fire without moving its tick clock',()=>{
  const g=merc(),e=g.spawn('mob',320,150,Foes.species.find(profile=>profile.gait==='fly'));
  e.hp=e.max=1000; e.armor=0; g.rng=()=>0;
  g.beds.push({x:265,y:100,w:12,h:100,solid:true,hp:8});
  const hits=recordHits(g); g.dash(); e.y=250; advance(g,.69);
  e.y=150; advance(g,.01); near(1000-e.hp,2.4);
  e.y=250; advance(g,5);
  const ticks=hits.filter(h=>h.source==='airBurn');
  assert.equal(ticks.length,10); ticks.forEach((h,i)=>{near(h.time,1.2+i*.5);near(h.dealt,.12)});
  near(ticks.reduce((total,h)=>total+h.dealt,0),1.2);
  near(1000-e.hp,3.6); near(g.beds[0].hp,8);
  const second=merc(), foe=target(second,320); second.rng=()=>0;
  const log=recordHits(second);second.dash();advance(second,7.7);
  const refreshed=log.filter(h=>h.source==='airBurn');
  assert.equal(refreshed.length,14);
  refreshed.forEach((h,i)=>{assert.equal(h.enemy,foe);near(h.time,1.2+i*.5)});
  // No targets in the zone: all 27 may hit a new arrival, including the last one.
  const last=merc(); last.rng=()=>0; const late=target(last,450,250);
  last.dash(); advance(last,7.69); late.x=19; late.y=H/2-60; advance(last,.01);
  near(1000-late.hp,2.4); near(last.player.dashCD,20);
  advance(last,5); near(1000-late.hp,3.6); near(last.player.dashCD,15);
});

test('a delayed update keeps the burn cadence when a shell refreshes it just before expiry', () => {
  function sample(times, lastHit) {
    const g = merc(), enemy = target(g, 320);
    const hits = recordHits(g);
    g.dash();
    const raid = g.airRaid;
    // Fix the warned positions. Shell 19 lands just before the second hit expires,
    // while shell 20 lands after expiry and must start a fresh half-second period.
    raid.warned = 27;
    raid.bombs = Array.from({length:27}, (_, index) => ({
      index, at:.7 + index * 7 / 26,
      x:[0, 1, lastHit].includes(index) ? enemy.x : 19, y:enemy.y
    }));
    for (const time of times) { g.clock = time; Mercenary.tick(g); }
    assert.equal(hits.filter(h => h.source === 'airBlast').length, 3);
    return hits.filter(h => h.source === 'airBurn').length;
  }
  const frames = Array.from({length:373}, (_, i) => (i + 1) / 60);
  for (const [lastHit, ticks] of [[19, 11], [20, 10]]) {
    assert.equal(sample(frames, lastHit), ticks);
    assert.equal(sample([373 / 60], lastHit), ticks);
  }
});

test('shield, existing invulnerability and self-hit interval are independent of enemy hits and no-hit healing',()=>{
  const g=merc('survival07'), p=g.player, enemy=target(g,420,250);
  p.hp=3;p.power=90;p.max=120;g.rng=()=>.5;g.dash();
  advance(g,.68); const healAt=g.combatHealAt;
  p.ward=.5;p.wardUntil=10;advance(g,.02);
  near(p.ward,0);near(p.hp,3);near(p.invul,0);
  near(g.combatHealAt,healAt);
  advance(g,.80);near(p.hp,3);advance(g,.01);
  near(p.hp,2.5);near(p.invul,0);near(enemy.hp,1000);assert.equal(g.passiveHitUntil,0);
  near(g.combatHealAt-g.clock,4.5,.011);
  g.hurt('contact',enemy);near(p.hp,1.5);near(enemy.hp,1000);assert.ok(p.invul>0);near(g.passiveHitUntil,g.clock+4);
  const until=p.invul;advance(g,.62);near(p.invul,until-.62);near(p.hp,1.5);
});

test('a blast blocked by existing invulnerability consumes only the shared blast interval',()=>{
  const g=merc(),p=g.player;target(g,445,250);g.rng=()=>.5;g.dash();
  p.invul=.8;advance(g,.7);near(p.invul,.1);near(g.selfBlastReady,1.3);
  advance(g,.6);near(p.hp,p.max);near(p.invul,0);
  advance(g,.21);near(p.hp,p.max-.5);near(p.invul,0);
});

test('the base hood never reflects an enemy hit or acquires removed engraving bonuses',()=>{
  const g=merc(),e=target(g);g.player.power=50;g.hurt('projectile',{owner:e.id},.25);
  near(e.hp,1000);near(g.player.hp,g.player.max-.25);assert.equal(g.engraving,null);
});

test('all bombs share a fixed half-heart hit every 0.6 seconds; standing outside avoids it',()=>{
  for(const power of [2,40]){
    const g=merc(), p=g.player;target(g,445,250);p.max=20;p.hp=12;p.power=power;g.rng=()=>.5;
    g.dash();advance(g,7.7);near(p.hp,12-9*.5);near(p.invul,0);
    assert.equal(g.airBurns.size,0);assert.equal(impacts(g).length,27);
  }
  const g=merc();target(g,445,250);g.rng=()=>.5;g.dash();g.player.x=340;advance(g,7.7);
  near(g.player.hp,g.player.max);
});

test('the flare locks walking and firing on the activation frame, then resumes the held direction at 0.7s',()=>{
  const g=merc(),p=g.player;target(g,310);p.shoot=0;
  g.step(.01,{dash:true,x:-1,ax:1});
  const {x,y,face}=g.airRaid,volley=p.volley;
  near(x,W/2);near(y,H/2);near(p.x,x);assert.equal(volley,0);assert.equal(p.moving,false);
  advance(g,.68,{x:1,ax:-1});near(p.x,x);near(p.y,y);assert.equal(p.face,face);
  assert.equal(p.volley,0);assert.equal(g.attackTarget,null);
  g.phase='paused';g.step(1,{x:1});g.phase='play';
  g.step(.013,{y:1});near(p.y,y);assert.equal(p.volley,0);
  g.step(.027,{y:1});near(p.x,x);near(p.y,y+g.movementSpeed*.020);
  assert.equal(p.volley,1);assert.equal(p.moving,true);assert.equal(impacts(g).length,1);
  advance(g,.04);near(p.y,y+g.movementSpeed*.020);
});

test('a held exit direction cannot change rooms during the flare pose',()=>{
  const g=merc(),room=g.room,p=g.player;
  const dir=Object.keys(room.doors)[0];
  const [x,y,dx,dy]=[[W/2,26,0,-1],[W-19,H/2,1,0],[W/2,H-22,0,1],[19,H/2,-1,0]][dir];
  p.x=x;p.y=y;room.clear=true;g.dash();
  advance(g,.69,{x:dx,y:dy});
  assert.equal(g.room,room);near(p.x,x);near(p.y,y);
  advance(g,.04,{x:dx,y:dy});assert.notEqual(g.room,room);assert.equal(g.airRaid,null);
});

test('a running water stream or glass straw stops during signaling and reacquires after release',()=>{
  for(const weapon of ['field01','atk06']){
    const g=merc(weapon),p=g.player,e=target(g,288);p.shoot=0;
    advance(g,.03);assert.ok(p.volley>0);
    const hp=e.hp,volley=p.volley;assert.ok(g.dash());
    advance(g,.69);near(e.hp,hp);assert.equal(p.volley,volley);assert.equal(g.waterStream,null);
    assert.ok(!g.patternStrokes.some(s=>s.weapon===weapon));near(p.x,W/2);
    advance(g,1.1);assert.ok(p.volley>volley);
  }
});

test('normal attacks and spellbook resume on their original cadence after the flare, without banking volleys',()=>{
  const normal=merc('bookEcho'),bombing=merc('bookEcho');
  for(const g of [normal,bombing]){
    target(g,318);g.rng=()=>0;g.player.shoot=0;
  }
  bombing.dash();advance(bombing,.69);
  assert.equal(bombing.player.volley,0);assert.equal(bombing.bookQueue.length,0);
  // Start both attack clocks with a ready weapon on the first unlocked frame.
  advance(bombing,.01);advance(normal,.01);
  assert.equal(bombing.player.volley,1);near(bombing.player.shoot,normal.player.shoot);
  advance(normal,4.3);advance(bombing,4.3);
  assert.ok(normal.player.volley>1);assert.equal(bombing.player.volley,normal.player.volley);
  assert.equal(bombing.bolts.length,normal.bolts.length);
  assert.equal(bombing.bookQueue.length,normal.bookQueue.length);
});

test('combat healing grants a quarter only for each uninterrupted combat interval, with no stored full-health heals',()=>{
  const g=merc(), p=g.player, e=target(g);
  g.hurt('contact',e);near(p.hp,5);near(e.hp,1000);
  advance(g,4.49);near(p.hp,5);advance(g,.01);near(p.hp,5.25);
  advance(g,4.5);near(p.hp,5.5);p.hp=6;advance(g,4.5);near(p.hp,6);
  g.hurt('contact',e);advance(g,4.49);near(p.hp,5);
  g.enter(Object.values(g.room.doors)[0]);g.beds=[];g.enemies=[];g.room.clear=true;g.room.drops=[];
  advance(g,8);near(p.hp,5);target(g,405);
  advance(g,4.49);near(p.hp,5);advance(g,.01);near(p.hp,5.25);
});

test('changing rooms cancels remaining attacks and burn targets and starts the ranked cooldown on departure',()=>{
  const g=merc();g.smithRanks.hood=2;target(g,320);g.rng=()=>0;g.dash();advance(g,.8);
  assert.equal(g.airBurns.size,1);const n=impacts(g).length;
  g.enter(Object.values(g.room.doors)[0]);assert.equal(g.airRaid,null);near(g.player.dashCD,19);
  assert.equal(g.airBurns.size,0);assert.equal(g.airFlashes.length,0);
  g.enemies=[];g.beds=[];g.room.clear=true;g.room.drops=[];const fresh=target(g,320);
  advance(g,8);near(fresh.hp,1000);assert.equal(impacts(g).length,n);
});

test('air strikes and fire obey boss phase thresholds and shields, including for targets under an existing burn',()=>{
  const g=merc();g.floor=2;const boss=g.spawn('boss',320,150);
  boss.max=30;boss.hp=20.25;boss.summoned=0;g.rng=()=>0;g.dash();advance(g,.7);
  near(boss.hp,20);assert.ok(boss.shield);assert.equal(g.airBurns.size,1);
  advance(g,.5);near(boss.hp,20);
  assert.equal(g.airRaid.bombs.slice(4).some(b=>b.x===boss.x&&b.y===boss.y),false);
  const h=merc(), protectedEnemy=target(h,320);protectedEnemy.shield=true;h.rng=()=>0;h.dash();
  protectedEnemy.x=19;protectedEnemy.y=H/2-60;advance(h,.7);
  near(protectedEnemy.hp,1000);assert.equal(h.airBurns.size,0);
});

test('a lethal friendly hit ends the raid or revives once without replaying the schedule',()=>{
  for(const revive of [false,true]){
    const g=merc(...(revive?['survival15']:[]));target(g,450,250);g.rng=()=>.5;
    g.player.hp=.5;g.dash();const raid=g.airRaid;advance(g,.7);
    assert.equal(impacts(g).length,1);
    if(revive){
      near(g.player.hp,1);assert.ok(g.player.invul>0);assert.equal(g.airRaid,raid);
      g.player.x=400;advance(g,7);assert.equal(impacts(g).length,27);near(g.player.dashCD,20);
    }else{
      assert.equal(g.phase,'lost');assert.equal(g.airRaid,null);g.step(1);assert.equal(impacts(g).length,1);
    }
  }
});

test('the final boss and player both take the same explosion before the victory or defeat screen',()=>{
  for(const revive of [false,true]){
    const g=merc(...(revive?['survival15']:[]));g.floor=2;g.room.type='boss';
    const boss=g.spawn('boss',g.player.x,g.player.y);
    boss.summoned=2;boss.hp=.25;g.player.hp=.25;g.dash();advance(g,.7);
    near(boss.hp,0);assert.equal(g.phase,revive?'won':'lost');near(g.player.hp,revive?1:0);
    assert.equal(g.airRaid,null);assert.equal(g.airFlashes.length,0);assert.equal(g.airBurns.size,0);
    g.step(.033);assert.equal(impacts(g).length,1);
  }
});

test('engraved hood warns for 0.7 seconds and lands 21 aimed and 13 random blasts over ten seconds',()=>{
  const g=merc('immortalHood'),a=target(g,315),b=target(g,420);
  g.rng=()=>0;assert.ok(g.dash());const raid=g.airRaid;
  advance(g,.69,{x:-1});near(g.player.x,raid.x);
  const first=raid.bombs[0].x;a.x+=4;
  advance(g,.02,{x:-1});assert.ok(g.player.x<raid.x);near(raid.bombs[0].x,first);
  advance(g,9.98);assert.equal(raid.landed,33);near(g.player.dashCD,0);
  advance(g,.01);assert.equal(g.airRaid,null);near(g.player.dashCD,20);
  assert.equal(raid.landed,34);near(raid.bombs.at(-1).at-raid.bombs[0].at,10);
  for(const bomb of raid.bombs){
    near(bomb.at-bomb.warnAt,.7);near(bomb.at,.7+bomb.index*10/33);
    assert.equal(bomb.aimed,bomb.index<21);
    near(bomb.x,bomb.index>=21?raid.left:bomb.index%2?b.x:bomb.warnAt<.69?first:a.x);
  }
});
test('engraved hood maintains the half-second burn clock and pays ten 7% ticks after the final hit',()=>{
  const g=merc('immortalHood'),enemy=target(g,315),hits=recordHits(g);
  g.rng=()=>0;g.dash();advance(g,1.32);enemy.y=270;advance(g,5.2);
  const blasts=hits.filter(h=>h.source==='airBlast'),burns=hits.filter(h=>h.source==='airBurn');
  assert.equal(blasts.length,2);blasts.forEach(h=>near(h.dealt,g.attackPower*1.2));
  assert.equal(burns.length,11);burns.forEach((h,i)=>{near(h.time,1.2+.5*i,.011);near(h.dealt,g.attackPower*.07)});
  assert.equal(g.airBurns.size,0);
});
test('engraved combat healing resets on actual or friendly damage, on room exit and at full health',()=>{
  const g=merc('immortalHood'),p=g.player,e=target(g);
  p.hp=p.max-1;advance(g,2);p.ward=.5;p.wardUntil=g.clock+1;
  g.hurt('contact',e,.5);advance(g,1.99);near(p.hp,p.max-1);
  advance(g,.01);near(p.hp,p.max-.75);advance(g,4);near(p.hp,p.max-.5);
  g.hurt('selfBlast',{at:g.clock,x:p.x,y:p.y},.5);near(p.invul,0);
  advance(g,3.99);near(p.hp,p.max-1);advance(g,.01);near(p.hp,p.max-.75);
  p.hp=p.max;advance(g,5);assert.equal(g.combatHealAt,null);
  g.hurt('contact',e,.5);advance(g,2);g.enter(Object.values(g.room.doors)[0]);assert.equal(g.combatHealAt,null);
});

test('the lighter adds two burn ticks to each mercenary profile and leaves the bombardment impact untouched',()=>{
  for(const engraved of [false,true]){
    const g=merc('utility48');
    if(engraved)take(g,'immortalHood');
    const e=target(g,320);g.rng=()=>0;
    const hits=recordHits(g);g.dash();e.y=250;advance(g,.69);
    e.y=150;advance(g,.01);near(1000-e.hp,g.attackPower*1.2);
    e.y=250;advance(g,6.1);
    const ticks=hits.filter(h=>h.source==='airBurn');
    assert.equal(ticks.length,12);
    ticks.forEach((h,i)=>{near(h.time,1.2+i*.5);near(h.dealt,g.attackPower*(engraved?.07:.06)*1.3)});
  }
});
