import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse, buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';

const {Run, Books, Smith, engravings} = loadThornhouse(`({
  Run: ThornGame.Run, Books: ThornBooks, Smith: ThornSmith, engravings: ThornEngravings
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

function merc(...items){return arena('mercenary','hood',...items)}
function wound(g,amount,source,kind='projectile'){
  g.player.invul=0;g.hurt(kind,source,amount);
}
function closeTarget(g){return target(g,g.player.x+10,g.player.y)}
function brake(g){assert.ok(g.dash());assert.ok(g.dash())}
function tickFor(g,t,dt=.02,input={}){
  const until=g.clock+t;
  while(g.phase==='play'&&g.clock<until-1e-8)g.step(Math.min(dt,until-g.clock),input);
}

test('brace acquisition and all four forge quotes change only the end cooldown',()=>{
  const g=arena('mercenary');g.player.hp=.25;take(g,'hood');
  near(g.player.hp,.25);near(g.player.max,4);
  for(let rank=0;rank<=3;rank++){
    g.smithRanks.hood=rank;
    const q=Smith.options(g,'relic').find(x=>x.id==='hood');
    near(q.before,14-.5*rank);near(q.after,14-.5*Math.min(3,rank+1));
    assert.equal(q.unit,'초');near(q.cost,[36,58,84,0][rank]);
    near(g.skillCooldown,q.before);g.player.dashCD=0;brake(g);near(g.player.dashCD,q.before);
  }
  take(g,'amber');g.talents.breath=2;near(g.skillCooldown,12.5*.82/1.14);
  g.player.dashCD=0;assert.ok(g.dash());near(g.player.hp,.25);near(g.player.dashTime,0);
  assert.equal(g.wounds.length,0);assert.equal(arena('mercenary').skillCooldown,5);
});

test('steering uses current input, last direction or facing; release coasts with normalized current movement speed',()=>{
  const g=merc();g.player.face=-1;g.smithStats.movement=2;
  const speed=87*1.06*1.5;
  g.dash();advance(g,.2);near(g.player.x,240-.2*speed);near(g.player.y,150);
  const pos={...g.player};advance(g,.3,{x:1,y:1});advance(g,.2);
  near(g.player.x-pos.x,.5*speed/Math.sqrt(2));near(g.player.y-pos.y,.5*speed/Math.sqrt(2));
  g.dash();g.player.dashCD=0;g.step(.01,{y:-1});g.step(.01);g.step(.01,{dash:true});
  near(g.rush.y,-1);g.dash();g.player.dashCD=0;g.step(.01,{x:1,dash:true});near(g.rush.x,1);
});

test('attack 2 deals 2.4 on a swept pass and 3.6 on a brake, independent of repeated contact and haste',()=>{
  for(const dt of [.004,.016,.033]){
    const g=merc('bookFrost'),e=target(g,260);g.player.interval=.03;g.dash();
    tickFor(g,.1,dt);assert.equal(g.heroEffects.filter(f=>f.kind==='braceSpark').length,1);
    tickFor(g,.1,dt);near(e.hp,997.6);tickFor(g,.13,dt,{x:-1});near(e.hp,997.6);
    g.dash();near(e.hp,994);assert.equal(g.player.volley,0);assert.equal(e.bookFrostUntil,undefined);
  }
  const g=merc(),e=target(g,285);g.smithStats.movement=600;
  g.dash();g.step(.033);assert.ok(g.player.x>e.x+13);near(e.hp,997.6);
});

test('a charging body crosses the moving brace; contact is suppressed while separate projectiles and ground attacks still wound',()=>{
  const g=merc(),e=target(g,260);g.dash();g.enemyStep=enemy=>{enemy.x=g.player.x-25;g.hurt('contact',enemy)};
  g.step(.01);near(e.hp,997.6);assert.equal(g.wounds.length,0);near(g.player.invul,0);
  g.hostile.push({x:g.player.x,y:g.player.y,vx:0,vy:0,life:1,owner:e.id});g.step(.01);
  assert.equal(g.wounds.length,1);near(g.wounds[0].amount,1);assert.ok(g.player.invul>0);
  g.player.invul=0;g.hazards.push({x:g.player.x,y:g.player.y,r:15,wait:0,live:.3,owner:e.id});g.step(.01);
  assert.equal(g.wounds.length,2);g.dash();g.player.invul=0;g.hurt('contact',e);assert.equal(g.wounds.length,3);
});

test('existing weapon and book attacks continue while rushing; a held shears makes only its own extra strike',()=>{
  const g=merc('atk06','bookFrost'),e=closeTarget(g);g.player.shoot=0;g.dash();advance(g,.4,{x:1});
  assert.ok(g.player.volley>0);assert.ok(e.bookFrostUntil>g.clock);
  const k=merc('shears','bookFrost'),a=target(k,250);k.dash();advance(k,.12);k.dash();
  near(1000-a.hp,6+3);assert.equal(a.bookFrostUntil,undefined);
});

test('a face reflects once, locks input for 0.1 seconds, preserves hit IDs and brakes once at the second face',()=>{
  for(const dt of [.01,.033]){
    const g=merc(),p=g.player;p.x=428;p.y=150;const e=target(g,446);
    g.dash();tickFor(g,.27,dt,{x:1});assert.ok(g.rush.bounced);assert.ok(p.x<461);
    const x=p.x;tickFor(g,.06,dt,{x:1});assert.ok(p.x<x);near(e.hp,997.6);
    tickFor(g,.3,dt,{x:1});assert.equal(g.rush,null);near(p.x,461);
    near(e.hp,994);assert.equal(g.heroEffects.filter(f=>f.kind==='braceBrake').length,1);
    assert.ok(p.dashCD>13.5&&p.dashCD<=14);assert.equal(g.dash(),false);
  }
});

test('corners and narrow corridors stop at the last legal point, with no free exit or through-wall damage',()=>{
  const g=merc(),p=g.player;p.x=451;p.y=268;
  g.step(.01,{x:1,y:1,dash:true});tickFor(g,.12,.02);
  assert.ok(g.rush.bounced);assert.ok(g.rush.x<0&&g.rush.y<0);
  const k=merc(),q=k.player;q.x=240;q.y=150;
  k.beds=[{x:219,y:125,w:3,h:50},{x:261,y:125,w:3,h:50}];
  const blocked=target(k,270),visible=target(k,233);k.dash();tickFor(k,.5);
  assert.equal(k.rush,null);near(q.x,228);near(blocked.hp,1000);near(visible.hp,994);
  const n=merc();n.beds=[{x:254,y:130,w:1,h:45}];
  const behind=target(n,263),edge=target(n,240,193),outside=target(n,240,193.01);
  brake(n);near(behind.hp,1000);near(edge.hp,996.4);near(outside.hp,1000);
  const door=merc();const dir=Number(Object.keys(door.room.doors)[0]),room=door.room;
  const [x,y,vx,vy]=[[240,28,0,-1],[459,150,1,0],[240,276,0,1],[21,150,-1,0]][dir];
  Object.assign(door.player,{x,y});door.room.clear=true;door.step(.01,{x:vx,y:vy,dash:true});
  let activeFrames=0;
  while(door.rush&&activeFrames++<100){
    door.step(.01,{x:vx,y:vy});assert.equal(door.room,room);
  }
  assert.ok(activeFrames<100);assert.equal(door.rush,null);assert.ok(door.player.dashCD>0);
  door.step(.01,{x:vx,y:vy});assert.notEqual(door.room,room);
  assert.equal(door.heroEffects.filter(f=>f.kind==='braceBrake').length,0);
});

test('expiry, button and wall share one finish; ability hooks run once and the unmodified full cycle lasts 16 seconds',()=>{
  const g=merc('survival02');g.pendants.pendant06=1;g.player.x=90;
  target(g,450);g.dash();const anchor=g.survivalState.arena.anchor,hare=g.hareUntil;
  tickFor(g,1.99);near(g.player.dashCD,0);g.step(.01,{dash:true});
  near(g.player.dashCD,14);assert.equal(g.rush,null);assert.equal(g.hareUntil,hare);
  assert.equal(g.survivalState.arena.anchor,anchor);assert.equal(g.heroEffects.filter(f=>f.kind==='braceBrake').length,1);
  tickFor(g,13.99);assert.equal(g.dash(),false);tickFor(g,.01);assert.ok(g.dash());
  const k=merc();k.player.x=200;k.dash();k.rush.bounced=true;
  k.player.x=461-130.5*.01;k.clock=1.99;k.step(.01,{dash:true});near(k.player.dashCD,14);
  assert.equal(k.heroEffects.filter(f=>f.kind==='braceBrake').length,1);
});

test('full defense and iframes prevent reservations; settlement ignores new wards and never fires another hit reaction',()=>{
  const g=merc('survival07','survival22'),e=closeTarget(g),p=g.player;
  p.ward=1;p.wardUntil=1;g.hurt('projectile',e);assert.equal(g.wounds.length,0);
  wound(g,1,{owner:e.id});g.hurt('projectile',{owner:e.id});assert.equal(g.wounds.length,1);
  assert.ok(p.invul>0);near(p.hp,4);assert.equal(g.survivalState.petals,undefined);
  const hits=g.events.filter(e=>e.type==='hurt').length;
  advance(g,2.9);p.invul=5;p.ward=1;p.wardUntil=9;
  advance(g,.1);near(p.hp,3);near(p.ward,1);assert.equal(g.wounds.length,0);
  assert.equal(g.events.filter(e=>e.type==='hurt').length,hits);assert.ok(g.survivalState.petals.has('projectile'));
  advance(g,7);near(p.hp,3);near(e.hp,1000);
});

test('oldest first: quarter plus one leaves three quarters with its original deadline, regardless of targets',()=>{
  const g=merc();const a=closeTarget(g),b=closeTarget(g);wound(g,.25,a,'contact');advance(g,.9);
  wound(g,1,{owner:b.id});const due=g.wounds[1].due;brake(g);near(g.wounds.length,1);
  near(g.wounds[0].amount,.75);near(g.wounds[0].due,due);advance(g,2.99);near(g.player.hp,4);advance(g,.01);near(g.player.hp,3.25);
});

test('lethal overkill is reserved in full and a single brake cannot save ¼ HP from 1, or 1 HP from 2',()=>{
  for(const [hp,amounts,remaining] of [[.25,[1],.5],[1,[1,1],1.5]]){
    const g=merc(),e=closeTarget(g);g.player.hp=hp;
    for(const amount of amounts)wound(g,amount,e,'contact');
    near(g.wounds.reduce((n,w)=>n+w.amount,0),amounts.reduce((a,b)=>a+b));near(g.player.hp,hp);
    brake(g);near(g.wounds.reduce((n,w)=>n+w.amount,0),remaining);
    advance(g,2.99);assert.equal(g.phase,'play');g.step(.01);assert.equal(g.phase,'lost');near(g.player.hp,0);
    assert.equal(g.events.filter(e=>e.type==='end').length,1);
  }
});

test('only positive direct brake damage earns relief; kills count, shields and pass-only hits do not',()=>{
  const g=merc(),e=closeTarget(g);g.dash();advance(g,.02);wound(g,.25,e);
  e.shield=true;g.dash();near(g.wounds[0].amount,.25);near(g.player.hp,4);
  g.player.dashCD=0;e.shield=false;e.hp=.1;brake(g);near(e.hp,0);near(g.wounds.length,0);
  g.player.dashCD=0;closeTarget(g);brake(g);near(g.player.hp,4);near(g.player.ward,0);
  wound(g,1,e);near(g.wounds[0].amount,1);
  const k=merc();wound(k,1);brake(k);near(k.wounds[0].amount,1);
});

test('a mature wound settles before an equal-time brake, including a lethal interruption',()=>{
  for(const lethal of [false,true]){
    const g=merc(),e=closeTarget(g);g.player.hp=lethal?.25:4;
    wound(g,1,e,'contact');g.clock=2.99;g.dash();g.step(.01,{dash:true});
    near(g.player.hp,lethal?0:3);near(g.wounds.length,0);near(e.hp,lethal?997.6:994);
    assert.equal(g.heroEffects.some(f=>f.kind==='braceBrake'),!lethal);
  }
});

test('room and floor transitions cancel only the rush; pause, reward, smith and shop freeze simulation time',()=>{
  const g=merc(),e=closeTarget(g);wound(g,1,e,'contact');g.dash();advance(g,.7);
  const due=g.wounds[0].due,clock=g.clock;
  for(const phase of ['pause','reward','smith','shop','stairs']){
    g.phase=phase;for(let i=0;i<180;i++)g.step(1/60,{dash:true});
    near(g.clock,clock);near(g.rush.end,2);near(g.player.dashCD,0);
  }
  g.phase='play';const dest=g.rooms[Object.values(g.room.doors)[0]];dest.visited=dest.clear=g.room.clear=true;
  assert.ok(g.travelTo(dest));assert.equal(g.rush,null);near(g.player.dashCD,14);near(g.wounds[0].due,due);
  assert.equal(g.heroEffects.length,0);g.phase='stairs';g.descend();near(g.wounds[0].due,due);
  tickFor(g,2.3);near(g.player.hp,3);near(g.wounds.length,0);
  const fresh=merc();assert.equal(fresh.rush,null);near(fresh.wounds.length,0);near(fresh.player.dashCD,0);
});

test('ordinary healing uses real missing HP, including the existing full-health smith restriction',()=>{
  const g=merc(),p=g.player;closeTarget(g);g.room.clear=true;g.room.smith={x:p.x,y:p.y};
  g.coins=100;wound(g,1);g.phase='smith';assert.equal(Smith.buyPotion(g,p.hp),false);
  p.hp=2;assert.ok(Smith.buyPotion(g,p.hp));near(p.hp,3);near(g.wounds[0].amount,1);
  g.phase='play';advance(g,3);near(p.hp,2);
});

test('revival clears only the previous life and force-ends without braking or relief',()=>{
  const g=merc('survival15'),e=closeTarget(g);g.player.hp=.25;
  wound(g,1,e,'contact');advance(g,1.2);wound(g,2,e,'contact');g.dash();
  advance(g,1.8);near(g.player.hp,1);near(g.wounds.length,0);assert.equal(g.rush,null);
  assert.ok(g.player.invul>0);assert.ok(g.player.dashCD>13.99);assert.equal(g.heroEffects.some(f=>f.kind==='braceBrake'),false);
  advance(g,2);near(g.player.hp,1);wound(g,2,e,'contact');tickFor(g,3);assert.equal(g.phase,'lost');
});

test('actual final boss death waits for outstanding wounds, then wins only on survival including revival',()=>{
  for(const [hp,revive,result] of [[2,false,'won'],[.25,false,'lost'],[.25,true,'won']]){
    const g=merc(...(revive?['survival15']:[]));g.floor=2;g.room.type='boss';g.room.clear=false;
    const boss=g.spawn('boss',320,150);boss.summoned=2;boss.xp=0;g.player.hp=hp;
    wound(g,1,{owner:boss.id});g.damage(boss,1e6);g.step(.01);
    assert.equal(g.phase,'play');assert.ok(g.victoryAfterWounds);tickFor(g,2.98);assert.equal(g.phase,'play');
    g.step(.01);assert.equal(g.phase,result);near(g.wounds.length,0);assert.equal(g.events.filter(e=>e.type==='end').length,1);
  }
});

test('boss phase damage cap and shield apply to the pass and brake, including zero-damage phase edges',()=>{
  const g=merc();g.floor=2;const e=g.spawn('boss',250,150);e.max=150;e.hp=101;e.summoned=0;
  g.dash();g.step(.02);near(e.hp,100);assert.ok(e.shield);assert.ok(g.enemies.some(x=>x.type==='bud'));
  wound(g,1,{owner:e.id});g.dash();near(e.hp,100);near(g.wounds[0].amount,1);
  e.shield=false;e.hp=50;g.player.dashCD=0;brake(g);near(e.hp,50);near(g.wounds[0].amount,1);
});

test('engraved reflection uses the actual settled remainder and original living attacker in the same room',()=>{
  for(const branch of ['alive','dead','room','overkill']){
    const g=merc('immortalHood'),p=g.player,a=closeTarget(g),other=target(g,420);
    p.hp=branch==='overkill'?.25:4;wound(g,1,{owner:a.id});near(a.hp,1000);brake(g);near(g.wounds[0].amount,.5);
    const after=a.hp;if(branch==='dead')a.hp=0;
    if(branch==='room'){g.enter(Object.values(g.room.doors)[0]);g.enemies=[];const decoy=target(g,300);decoy.id=a.id}
    tickFor(g,3);
    if(branch==='alive')near(after-a.hp,1);
    if(branch==='overkill'){near(after-a.hp,.5);assert.equal(g.phase,'lost')}
    if(branch==='dead')near(a.hp,0);if(branch==='room'){near(a.hp,after);near(g.enemies[0].hp,1000)}
    near(other.hp,1000);
  }
});

test('eternal perfume fires for nine seconds, respects haste and applies inherited damage ranks', () => {
  for (const [rank, attackInterval] of [[0, .05], [1, .46], [3, 1]]) {
    const game = arena('perfumer', 'perfume', 'eternalPerfume');
    game.smithRanks.perfume = rank;
    game.player.interval = attackInterval;
    target(game, 440);
    assert.ok(game.dash());
    const image = game.images[0];
    near(game.perfumeUntil - game.clock, 9);
    const interval = Math.min(.85, Math.max(.35, attackInterval * 2));
    advance(game, interval - .01);
    assert.equal(image.volley, 0);
    advance(game, .01);
    assert.equal(image.volley, 1);
    const bolt = game.bolts.find(shot => shot.attack.clone);
    assert.ok(bolt);
    near(bolt.power, game.attackPower * (.95 + .075 * rank));
    advance(game, 9 - interval);
    assert.equal(image.volley, Math.floor(9 / interval));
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

test('immortal hood quotes percentage upgrades and heals from bonus attack in an empty room', () => {
  for (const rank of [0, 1, 2, 3]) {
    const game = arena('mercenary', 'hood');
    game.smithRanks.hood = rank;
    const baseQuote = Smith.options(game, 'relic').find(row => row.id === 'hood');
    assert.equal(baseQuote.unit, '초');
    near(baseQuote.before, 14 - rank * .5);
    take(game, 'immortalHood');
    const quote = Smith.options(game, 'relic').find(row => row.id === 'hood');
    near(game.skillCooldown, 14);
    assert.equal(quote.unit, '%');
    assert.match(quote.label, /추가 공격력/);
    assert.doesNotMatch(quote.label, /전투 중/);
    near(quote.before, 8 + rank);
    game.player.power = 4;
    game.player.hp = 5;
    game.room.clear = true;
    advance(game, 6.99);
    near(game.player.hp, 5);
    advance(game, .01);
    near(game.player.hp, 5 + 2 * (.08 + rank * .01));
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
  near(game.player.hp, 4.16);
});

test('immortal hood does not replace zero bonus attack with base hood fixed healing', () => {
  const game = arena('mercenary', 'hood', 'immortalHood');
  near(game.bonusAttackPower, 0);
  game.player.hp = 5;
  game.room.clear = true;
  advance(game, 14);
  near(game.player.hp, 5);
});
