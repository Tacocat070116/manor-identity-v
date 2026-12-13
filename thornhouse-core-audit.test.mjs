import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run, Grafts, Attack, Repair, Smith, Foes, Court, W} = loadThornhouse(
  '({Run: ThornGame.Run, Grafts: ThornGrafts, Attack: ThornAttacks, Repair: ThornRepair, Smith: ThornSmith, Foes: ThornFoes, Court: ThornCourt, W: ThornDungeon.W})'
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

// Measure raw damage coefficients independently of the target's default armor.
function unarmored(game, ...args) {
  return Object.assign(game.spawn(...args), {armor:0});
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
    const first = unarmored(game, 'bud', 275, 150);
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
    const target = unarmored(normal, 'bud', normal.player.x + 28, normal.player.y);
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
    const enemies = [275, 320, 360].map(x => unarmored(game, 'bud', x, 150));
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
    const enemies = [275, 320, 360].slice(0, count).map(x => unarmored(game, count === 1 ? 'boss' : 'bud', x, 150));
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
    const enemy = unarmored(game, 'bud', 275, 150);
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
  const exposed = unarmored(game, 'bud', 228, 151);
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
      game.spawn('bud',40,40);game.enemyStep=()=>{};
      game.smithRanks.brokenMask = rank;
      game.nextEmotion=kind;game.rng = () => roll;
      assert.ok(game.dash());
      assert.equal(game.roomEmotion, kind);
      near(game.emotion.until - game.clock, 10);
      near(game.player.dashCD, 0);
      assert.equal(game.dash(), false);

      // The frame crosses the zone boundary by 10 ms.
      game.clock = game.emotion.until - .02;
      game.step(.03);
      assert.equal(game.emotion, null);
      const cooldown = 25 - .5 * rank;
      near(game.player.dashCD, cooldown - .01);
      for (let i = 0; i < Math.round(cooldown * 100) - 2; i++) game.step(.01);
      near(game.player.dashCD, .01);
      assert.equal(game.dash(), false);
      game.step(.01);
      assert.ok(game.dash());
    }
  }
});

function advanceMime(g,seconds,input={}) {
  for (let t=0;t<seconds-1e-9;t+=.01) g.step(Math.min(.01,seconds-t),input);
}
function performer(roll){
  const g=runWith('mime','brokenMask');g.nextEmotion=roll<.5?'joy':'sorrow';g.rng=()=>roll;
  g.spawn('bud',40,40);
  g.player.shoot=1000;g.player.invul=0;
  return g;
}
test('an empty room ends either performance immediately, without a room-clear refund',()=>{
  for(const roll of [.2,.9]){
    const g=runWith('mime','brokenMask');
    g.nextEmotion=roll<.5?'joy':'sorrow';g.rng=()=>roll;
    const beds=g.beds;
    assert.ok(g.dash());
    assert.equal(g.emotion,null);assert.equal(g.beds,beds);
    near(g.player.dashCD,25);
    assert.equal(g.dash(),false);
    g.step(.02);
    near(g.player.dashCD,24.98);
    assert.equal(g.events.filter(e=>e.type==='emotionEndedEarly').length,0);
  }
});

test('truth or lie grants two separate plaster hearts at cast regardless of emotion or attack speed',()=>{
  for(const roll of [.2,.9])for(const weapon of ['seed','toyShotgun']){
    const g=performer(roll),p=g.player;
    g.inventory[weapon]=1;p.interval=weapon==='seed'?.9:.1;p.hp=1.5;
    const max=p.max;assert.ok(g.dash());near(g.emotion.plasterHp,2);
    near(p.hp,1.5);near(p.max,max);
    g.hurt('projectile',g.enemies[0],.5);
    near(g.emotion.plasterHp,1.5);near(p.hp,1.5);assert.equal(p.hitTone,'plaster');
    g.enemyStep=()=>{};advanceMime(g,.8);
    g.room.drops.push({kind:'heart',x:p.x,y:p.y});g.collect();
    near(p.hp,2.5);near(p.max,max);near(g.emotion.plasterHp,1.5);
  }
});

test('damage passes through other defenses, then plaster hearts, then base health',()=>{
  const g=performer(.9),p=g.player;
  assert.ok(g.dash());const hp=p.hp,enemy=g.enemies[0];
  p.invul=.1;g.hurt('projectile',enemy);near(g.emotion.plasterHp,2);
  p.invul=0;g.castWard=.25;g.castWardUntil=g.clock+1;
  g.hurt('hazard',enemy,1);near(g.castWard,0);near(g.emotion.plasterHp,1.25);near(p.hp,hp);
  near(g.lastHealthLoss,g.clock);
  p.invul=0;g.hurt('contact',enemy,2);near(g.emotion.plasterHp,0);near(p.hp,hp-.75);
  assert.equal(p.hitTone,'health');
  p.invul=0;g.hurt('projectile',enemy,.5);near(p.hp,hp-1.25);
});

test('unused plaster health vanishes on every performance exit and the next cast starts full',()=>{
  for(const roll of [.2,.9])for(const end of ['cancel','clear','leave','timeout']){
    if(roll<.5&&end==='cancel')continue;
    const g=performer(roll),p=g.player;g.enemyStep=()=>{};
    p.hp=1.5;assert.ok(g.dash());g.hurt('projectile',g.enemies[0],.75);near(g.emotion.plasterHp,1.25);
    if(end==='cancel'){advanceMime(g,2);assert.ok(g.dash())}
    if(end==='clear')g.damage(g.enemies[0],10000);
    if(end==='leave')g.enter(g.rooms.find(r=>r!==g.room).id);
    if(end==='timeout')advanceMime(g,10);
    assert.equal(g.emotion,null);near(p.hp,1.5);
    p.invul=0;g.hurt('hazard',p);near(p.hp,.5);
    if(end==='cancel'){
      p.dashCD=0;g.nextEmotion='joy';
      assert.ok(g.dash());near(g.emotion.plasterHp,2);near(p.hp,.5);
    }
  }
});

test('the last living enemy ends the performance even during preparation or between waves',()=>{
  for(const roll of [.2,.9])for(const elapsed of [.4,4,9.8]){
    const g=runWith('mime','brokenMask','amber'),p=g.player;
    g.smithRanks.brokenMask=3;
    const first=g.spawn('bud',30,40),last=g.spawn('bud',420,230);
    const beds=g.beds;
    g.enemyStep=()=>{};g.nextEmotion=roll<.5?'joy':'sorrow';g.rng=()=>roll;g.room.clear=false;g.nextWave=1;
    assert.ok(g.dash());
    advanceMime(g,elapsed);
    g.phase='pause';g.step(.03);g.phase='play';
    last.shield=true;
    g.damage(first,100);
    assert.ok(g.emotion);
    last.shield=false;g.damage(last,100);
    assert.equal(g.emotion,null);assert.equal(g.beds,beds);
    const expected=g.skillCooldown-(10-elapsed)/2;
    near(p.dashCD,expected);
    g.step(.02);assert.ok(g.waveDelay>0);near(p.dashCD,expected-.02);
    assert.equal(g.events.filter(e=>e.type==='emotionEndedEarly').length,1);
  }
});

test('both finales lock manual and automatic basic fire until the performance ends',()=>{
  for(const roll of [.2,.9])for(const weapon of ['seed','toyShotgun','field01','atk06']){
    const g=runWith('mime','brokenMask',...(weapon==='seed'?[]:[weapon]));
    const p=g.player,e=g.spawn('bud',p.x+24,p.y);
    e.hp=e.max=1000;g.nextEmotion=roll<.5?'joy':'sorrow';g.rng=()=>roll;g.enemyStep=()=>{};
    assert.ok(g.dash());
    const volley=p.volley;
    advanceMime(g,3,{ax:1});advanceMime(g,6.99);
    Grafts.fire(g,{x:1,y:0});
    assert.equal(p.volley,volley);assert.equal(g.waterStream,null);
    assert.equal(e.hp<1000,roll<.5);
    advanceMime(g,.02,{ax:1});
    assert.equal(g.emotion,null);
    assert.ok(p.volley>volley||g.waterStream);
  }
});

test('the umbrella can end its own performance on the first strike',()=>{
  const g=runWith('mime','brokenMask'),e=g.spawn('bud',g.player.x+12,g.player.y);
  g.nextEmotion='joy';g.rng=()=>.2;g.enemyStep=()=>{};e.hp=1;
  g.dash();advanceMime(g,.75);
  near(e.hp,0);assert.equal(g.emotion,null);
  near(g.player.dashCD,25-9.25/2);
});

test('the mask previews the first 50/50 roll and keeps each forecast until a successful cast',()=>{
  for(const [first,initial,nextRoll,expected] of [
    [.499,'joy',.299,'joy'],[.499,'joy',.3,'sorrow'],[.5,'sorrow',.699,'joy'],[.5,'sorrow',.7,'sorrow']
  ]){
    const g=runWith('mime');g.rng=()=>first;
    g.phase='reward';g.offers=['brokenMask'];assert.ok(g.choose('brokenMask'));
    assert.equal(g.nextEmotion,initial);
    const other=g.rooms.find(r=>r.id!==g.roomId);g.enter(other.id);
    assert.equal(g.nextEmotion,initial);g.spawn('bud',40,40);
    g.rng=()=>nextRoll;g.player.dashCD=1;assert.equal(g.dash(),false);g.player.dashCD=0;
    assert.ok(g.dash());assert.equal(g.roomEmotion,initial);assert.equal(g.nextEmotion,expected);
    g.rng=()=>1-nextRoll;assert.equal(g.dash(),false);g.enter(g.rooms[0].id);
    assert.equal(g.nextEmotion,expected);near(g.player.dashCD,25);
    g.player.dashCD=0;g.spawn('bud',40,40);assert.ok(g.dash());assert.equal(g.roomEmotion,expected);
  }
});
test('sorrow can be dismissed at two seconds for the full cooldown and restores terrain',()=>{
  const g=performer(.9),beds=g.beds;g.enemyStep=()=>{};
  assert.ok(g.dash());const next=g.nextEmotion;
  advanceMime(g,1.99);assert.equal(g.dash(),false);
  advanceMime(g,.01);assert.ok(g.dash());assert.equal(g.emotion,null);
  near(g.player.dashCD,25);assert.equal(g.nextEmotion,next);assert.equal(g.beds,beds);
  assert.equal(g.events.filter(e=>e.type==='emotionEndedEarly').length,0);
  const joy=performer(.2);joy.enemyStep=()=>{};joy.dash();advanceMime(joy,2);
  assert.equal(joy.dash(),false);assert.equal(joy.roomEmotion,'joy');
});
test('each umbrella strike checks the entire room for a sole champion before dealing damage',()=>{
  for(const type of ['mini','mid','boss','mob']){
    const g=performer(.2);g.room.type=type;g.enemyStep=()=>{};
    const add=g.enemies[0],champ=unarmored(g, 'bud',g.player.x+10,g.player.y);
    champ.type=type==='mob'?'boss':type;champ.hp=champ.max=1000;
    g.dash();advanceMime(g,.75);near(1000-champ.hp,1.4*g.attackPower);
    g.damage(add,999);
    const hp=champ.hp;advanceMime(g,9.25/15);
    near(hp-champ.hp,(type==='mob'?1.4:2.8)*g.attackPower);
    g.spawn('bud',440,240);const again=champ.hp;
    advanceMime(g,9.25/15);near(again-champ.hp,1.4*g.attackPower);
  }
});
test('nine extra statues cover push routes to the left and right without overlapping actors',()=>{
  const g=performer(.9);Object.assign(g.player,{x:240,y:150});g.enemies=[];
  const enemies=[[145,88],[356,212]].map(([x,y])=>g.spawn('bud',x,y));
  g.dash();assert.equal(g.beds.length,9);
  for(const e of enemies){
    const dir=Math.sign(e.x-254);
    const matches=g.beds.filter(b=>(b.x+9-e.x)*dir>0&&Math.abs(b.y+8-e.y)<=8+e.r);
    assert.ok(matches.some(b=>Math.abs(b.x+9-e.x)<55));
    assert.ok(g.beds.every(b=>Math.abs(b.x+9-e.x)>e.r+9||Math.abs(b.y+8-e.y)>e.r+8));
  }
  assert.ok(g.beds.every((b,i)=>g.beds.slice(i+1).every(s=>Math.abs(b.x-s.x)>=22||Math.abs(b.y-s.y)>=20)));
});
test('visible ground spike warnings and hitboxes share three slots across attackers and delayed waves',()=>{
  const g=runWith('gardener'),e=g.spawn('bud',40,40);
  g.phase='play';g.player.shoot=1000;g.enemyStep=()=>{};g.player.invul=100;
  const visible=()=>g.hazards.filter(h=>h.groundSpike&&!(h.delay>0)&&h.live>0);
  const other={x:40,y:40,r:3,wait:4,live:.1};g.hazards.push(other);
  for(let i=0;i<6;i++)Foes.warning(g,e,'flare');
  assert.equal(visible().length,3);
  g.warnGuardian(e,'furrow');g.warnGuardian(e,'lattice');
  for(let i=0;i<250;i++){g.step(.01);assert.ok(visible().length<=3)}
  assert.ok(g.hazards.includes(other));assert.equal(visible().length,0);
  Foes.warning(g,e,'mine');assert.equal(visible().length,1);
});
test('the umbrella has separate wind and strike radii, timed contact protection and capped attack speed scaling',()=>{
  for(const [factor,count] of [[.7,15],[1,15],[2,30],[8,45]]){
    const g=performer(.2);g.player.interval=g.baseAttackInterval/factor;
    const e=unarmored(g, 'bud',g.player.x+28,g.player.y);e.hp=e.max=1000;
    const far=g.spawn('bud',g.player.x+68,g.player.y);far.hp=far.max=1000;
    const distant=g.spawn('bud',g.player.x+80,g.player.y);distant.hp=distant.max=1000;
    const originalX=far.x;g.enemyStep=()=>{};
    const speed=g.movementSpeed;
    assert.ok(g.dash());advanceMime(g,.74);near(g.movementSpeed,speed);near(e.hp,1000);
    advanceMime(g,.01);near(g.movementSpeed,speed*1.09);near(1000-e.hp,g.attackPower*1.4);near(far.hp,1000);
    const hp=g.player.hp;g.hurt('contact',e);near(g.player.hp,hp);near(g.player.invul,0);
    const plaster=g.emotion.plasterHp;g.hurt('projectile',e);near(g.player.hp,hp);near(g.emotion.plasterHp,plaster-1);
    advanceMime(g,.20);near(originalX-far.x,6.8);near(far.hp,1000);
    advanceMime(g,9.05);near(1000-e.hp,count*g.attackPower*1.4);near(distant.hp,1000);near(g.movementSpeed,speed);near(g.player.dashCD,25);
  }
});
test('joy measures its 1.5m hit and 2m pull to the target edge',()=>{
  const g=performer(.2),p=g.player;g.enemyStep=()=>{};
  function targetAt(edge){
    const e=unarmored(g, 'bud',p.x,p.y);e.x=p.x+edge+e.r;e.hp=e.max=100;return e;
  }
  const hit=targetAt(51),miss=targetAt(51.1),wind=targetAt(68),outside=targetAt(68.1);
  const x=wind.x,outerX=outside.x;
  assert.ok(g.dash());advanceMime(g,.75);
  near(hit.hp,100-1.4*g.attackPower);near(miss.hp,100);near(wind.hp,100);
  advanceMime(g,.02);near(wind.x,x-.68);near(outside.x,outerX);
});

test('the mime controls the wall from a fixed point; its opening passes small enemies and a shattered statue fires once',()=>{
  const g=performer(.9),p=g.player;
  p.x=180;p.y=150;
  const original=g.beds=[{x:214,y:71,w:20,h:18,kind:'crate',hp:3,max:3,content:'coin',seed:3}];
  const make=(x,y)=>{const e=unarmored(g, 'bud',x,y);e.hp=e.max=100;e.r=5;return e};
  const pushed=make(193,80),second=make(193,81),through=make(191,150);g.enemyStep=()=>{};
  assert.ok(g.dash());assert.equal(g.beds.length,10);
  assert.ok(g.beds.every(b=>b.kind==='statue'));assert.equal(original[0].kind,'crate');
  g.beds=g.beds.filter(b=>b.seed===3); // Isolate the original statue's collision and fragments.
  advanceMime(g,.74);assert.equal(g.emotion.wall,undefined);
  advanceMime(g,.01);near(g.emotion.wall.x,p.x-14);near(g.emotion.wall.gap,p.y);
  const start=p.x,startY=p.y,damage=g.attackPower*1.1+5/g.attackInterval;
  advanceMime(g,.74,{x:1,y:1});
  near(g.emotion.wall.x,start-14+68*.74);
  near(p.x,start);near(p.y,startY);assert.ok(pushed.x>210);near(through.x,191);near(through.hp,100);
  near(100-pushed.hp,damage);near(100-second.hp,damage);assert.ok(pushed.mimeStunUntil>g.clock+1);
  const breaks=()=>g.heroEffects.filter(fx=>fx.kind==='plasterBreak');
  const fragments=()=>breaks().filter(fx=>fx.x===224&&fx.y===89);
  assert.equal(fragments().length,1);
  const [crash]=fragments();near(crash.x,224);near(crash.y,89);near(crash.width,20);near(crash.direction,1);
  assert.equal(g.beds.length,1-breaks().length);assert.equal(g.room.drops.filter(d=>d.kind==='coin').length,0);
  advanceMime(g,.32,{x:-1});advanceMime(g,.32,{x:1});near(100-pushed.hp,damage);
  assert.equal(fragments().length,1);assert.equal(fragments()[0],crash);
  advanceMime(g,7.87);assert.equal(fragments().length,0);assert.equal(g.emotion,null);assert.equal(g.beds,original);assert.equal(original[0].hp,3);
});
test('a bare wall breaks statues from either direction and each burst hits up to the 0.75m enemy edge',()=>{
  for(const dir of [-1,1]){
    const g=performer(.9);g.player.x=180;g.player.y=154;g.enemyStep=()=>{};
    const x=166+dir*33,y=86;
    const prop={x:x-5,y:y-6,w:10,h:12,kind:'crate',hp:3,max:3};
    g.beds=[prop];assert.ok(g.dash());
    g.beds=g.beds.filter(b=>b.x===prop.x&&b.y===prop.y);
    const make=dy=>{const e=unarmored(g, 'bud',x,y+dy);e.r=3;e.hp=e.max=100;return e};
    const edge=make(25.5+3),outside=make(25.5+3+.01);
    const damage=g.attackPower*1.1+5/g.attackInterval;
    advanceMime(g,.75);advanceMime(g,.36,{x:dir});
    assert.equal(g.beds.length,1);near(edge.hp,100);
    advanceMime(g,.02,{x:dir});assert.equal(g.beds.length,0);
    const [fx]=g.heroEffects.filter(f=>f.kind==='plasterBreak');
    assert.ok(fx);near(fx.direction,dir);near(edge.x,x);
    near(edge.hp,100-damage);near(edge.mimeStunUntil,fx.start+1.25);
    near(outside.hp,100);assert.ok(!outside.mimeStunUntil);
    advanceMime(g,.2,{x:-dir});near(edge.hp,100-damage);
  }
});
test('wall formation shatters overlapping statues independently and the opening admits a whole statue',()=>{
  const g=performer(.9);g.player.x=180;g.player.y=150;g.enemyStep=()=>{};
  const crate=(y,h)=>({x:162,y,w:8,h,kind:'crate',hp:3,max:3});
  g.beds=[crate(128,6),crate(166,6),crate(142,8)];
  const e=unarmored(g, 'bud',174,150);e.r=3;e.hp=e.max=100;
  assert.ok(g.dash());g.beds=g.beds.filter(b=>b.x===162);
  advanceMime(g,.74);assert.equal(g.beds.length,3);near(e.hp,100);
  advanceMime(g,.01);assert.equal(g.beds.length,1);near(g.beds[0].y,142);
  assert.equal(g.heroEffects.filter(f=>f.kind==='plasterBreak').length,2);
  const remaining=100-2*(g.attackPower*1.1+5/g.attackInterval);
  near(e.hp,remaining);near(e.mimeStunUntil,g.clock+1.25);
  advanceMime(g,.12,{x:1});near(e.hp,remaining);assert.equal(g.beds.length,1);
});
test('plaster stun suspends enemy actions for 1.25 seconds and the wall stops crossing outside its hole',()=>{
  const g=performer(.9);g.dash();advanceMime(g,.75);
  const w=g.emotion.wall,e=g.spawn('bud',w.x+50,w.gap-40);
  e.age=2;e.fire=5;e.mimeStunUntil=g.clock+1.25;
  const before=e.fire;
  for(let i=1;i<125;i++){g.clock+=.01;g.enemyStep(e,.01)}
  near(e.fire,before);g.clock+=.011;g.enemyStep(e,.01);assert.ok(e.fire<before);
  const old=w.x-20;const Mime=loadThornhouse('ThornMime');
  e.r=4;e.x=w.x+4;Mime.blockCrossing(g,e,old);near(e.x,w.x-7);
  e.y=w.gap;e.x=w.x+4;Mime.blockCrossing(g,e,old);near(e.x,w.x+4);
});

test('both mime preparations stop player actions for exactly 0.75 seconds while the room stays live',()=>{
  for(const roll of [.2,.9]){
    const g=performer(roll),p=g.player,x=p.x,y=p.y;
    g.enemyStep=()=>{};g.points=1;p.face=-1;p.shoot=0;
    const enemy=g.spawn('bud',x+24,y);
    enemy.hp=enemy.max=1000;
    const other=g.rooms.find(r=>r!==g.room);other.visited=other.clear=g.room.clear=true;
    const before=p.volley,coins=g.coins;
    g.room.drops.push({kind:'coin',x,y});
    g.step(.01,{dash:true,tool:true,x:1,ax:1});
    assert.ok(g.preparingMime);assert.equal(p.face,-1);near(p.toolTime,0);
    assert.equal(g.dash(),false);assert.equal(g.learn('aim'),false);assert.equal(g.travelTo(other),false);
    Grafts.fire(g,{x:1,y:0});near(p.volley,before);g.collect();near(g.coins,coins);
    advanceMime(g,.35,{x:1});advanceMime(g,.39,{x:1,ax:1,tool:true});
    near(p.x,x);near(p.y,y);near(p.volley,before);near(p.shoot,-.75);near(p.toolTime,0);near(g.coins,coins);
    const hp=p.hp,plaster=g.emotion.plasterHp;
    g.hurt('contact',enemy);
    near(p.hp,hp);near(g.emotion.plasterHp,plaster-1);
    advanceMime(g,.01,{x:1,ax:1});
    assert.equal(g.preparingMime,false);near(p.x,x);near(p.volley,before);assert.ok(g.coins>coins);
    advanceMime(g,.02,{x:1,ax:1});assert.ok(roll<.5?p.x>x:p.x===x);
  }
});
test('wall motion and scrape feedback follow actual clamped travel including rest and room boundaries',()=>{
  const g=performer(.9);g.dash();advanceMime(g,.75);
  const w=g.emotion.wall,x=w.x;
  advanceMime(g,1,{x:4});near(w.x,x+68);near(w.velocity,68);near(w.travel,68);
  advanceMime(g,.5,{x:-.5});near(w.x,x+51);near(w.velocity,-34);near(w.travel,85);
  advanceMime(g,.2);near(w.velocity,0);near(w.travel,85);
  w.x=W-16;advanceMime(g,.1,{x:1});near(w.velocity,0);near(w.travel,85);
});
function wallArena(playerX=180){
  const game=performer(.9);
  game.player.x=playerX;
  assert.ok(game.dash());
  advanceMime(game,.75);
  game.beds=[];
  return game;
}

test('the full wall intercepts fast hostile shots before damage, bounce or splitting',()=>{
  for(const direction of [-1,1])for(const input of [-1,0,1]){
    const game=wallArena(direction===1?180:300);
    const p=game.player,w=game.emotion.wall,hp=p.hp,plaster=game.emotion.plasterHp;
    const options=[{}, {rail:true}, {curve:.9}, {bounces:2}, {forkAfter:.005}, {radius:8}];
    for(const [i,opts] of options.entries()){
      game.hostile.push({x:p.x-direction*30,y:p.y+(i%2?0:40),vx:direction*1000,vy:0,life:3,...opts});
    }
    game.step(.03,{x:input});
    assert.equal(game.hostile.length,0);near(p.hp,hp);near(p.invul,0);near(game.emotion.plasterHp,plaster);
    // Shots already on the artist's side can still hit.
    game.hostile.push({x:p.x+direction*10,y:p.y,vx:-direction*300,vy:0,life:3});
    game.step(.03);
    near(p.hp,hp);near(game.emotion.plasterHp,plaster-1);
    assert.ok(Math.abs(w.x-p.x)>6);
  }
});

test('wall travel intercepts a stationary shot without catching a shot moving alongside it',()=>{
  const g=wallArena(),w=g.emotion.wall;
  const stationary={x:w.x+6,y:w.gap-60,vx:0,vy:0,life:3};
  const moving={...stationary,vx:68};
  g.hostile.push(stationary,moving);
  g.step(.03,{x:1});
  assert.equal(g.hostile.length,1);assert.equal(g.hostile[0],moving);
  near(moving.x-w.x,6);
});

test('rushes stop at either face, including the passage, before contact or a new trail hit',()=>{
  for(const action of ['dash','hook','trail','charge','drift','recoil'])for(const dir of [-1,1])for(const input of [0,dir,-dir]){
    const g=wallArena(dir===1?180:300),w=g.emotion.wall,hp=g.player.hp;
    const e=action==='charge'?g.spawn('boss',w.x,w.gap):g.spawn('mob',w.x,w.gap,Foes.species[6]);
    const angle=dir===1?0:Math.PI;
    Object.assign(e,{age:2,action,angle,fire:10,side:1,chargeAge:0,trailTick:0,x:w.x-dir*(e.r+3+.1)});
    if(action==='drift'||action==='recoil'){e.slide=.6;e.slideAngle=angle}
    else{e.charge=.6;e.dashAngle=angle}
    g.step(.033,{x:input});
    assert.ok(dir*(w.x-e.x)>=e.r+3-1e-8,action);
    near(e.charge,0);near(e.slide||0,0);near(hp,g.player.hp);
    assert.equal(g.hazards.length,0);
  }
});

test('a wall next to the artist prevents attack hitboxes reaching through before impact',()=>{
  const g=wallArena(),w=g.emotion.wall,p=g.player;
  w.x=p.x-.5;
  const e=g.spawn('mob',w.x-12,w.gap,Foes.species[1]);
  Object.assign(e,{action:'dash',charge:.6,dashAngle:0,chargeAge:0,age:2,fire:10});
  const shot={x:w.x-6.2,y:p.y,vx:1,vy:0,life:2};
  g.hostile.push(shot);
  g.step(.001);
  assert.ok(e.charge>0);assert.equal(g.hostile.length,1);
  near(p.hp,p.max);near(p.invul,0);
});

test('blocked hops and boss charges cannot leave their landing or lane damage behind the wall',()=>{
  const hopGame=wallArena(),w=hopGame.emotion.wall,p=hopGame.player;
  const hopper=hopGame.spawn('mob',w.x-35,w.gap,Foes.species[0]);
  hopper.age=2;Foes.warning(hopGame,hopper,'hop');
  advanceMime(hopGame,hopper.wind+.03);
  assert.ok(hopper.x<=w.x-hopper.r-3);
  assert.equal(hopGame.hazards.length,0);near(p.hp,p.max);

  for(const name of ['분기 선로','반사 도약']){
    const g=wallArena(),wall=g.emotion.wall;
    const boss=g.spawn('mid',wall.x-42,wall.gap,Foes.champions[3]);
    const identity=Array.from({length:10},(_,i)=>Court.identity('mid',i,0)).find(c=>c.moves.some(([n])=>n===name));
    assert.ok(identity);
    boss.court=identity;boss.profile=identity.profile;boss.age=2;
    Court.startCast(g,boss,identity.moves.find(([n])=>n===name));
    const tied=g.hazards.find(h=>h.glide);
    assert.ok(tied);
    advanceMime(g,1.42);
    assert.ok(tied.glide.blocked,name);assert.ok(boss.x<=wall.x-boss.r-3);
    near(g.player.hp,g.player.max);
    // Independent floor attacks still resolve behind the wall.
    const plaster=g.emotion.plasterHp;
    g.hazards.push({x:g.player.x,y:g.player.y,r:8,wait:0,live:.1});
    g.step(.01);near(g.player.hp,g.player.max);near(g.emotion.plasterHp,plaster-1);
  }
});

test('hostile shots can hit during preparation and after the wall expires',()=>{
  const g=performer(.9),p=g.player;
  g.dash();
  function fireThrough(){
    g.hostile.push({x:p.x+29,y:p.y,vx:-900,vy:0,life:2});
    g.step(.032);
  }
  const plaster=g.emotion.plasterHp;
  fireThrough();near(p.hp,p.max);near(g.emotion.plasterHp,plaster-1);
  advanceMime(g,10);
  assert.equal(g.emotion,null);
  fireThrough();near(p.hp,p.max-1);
});

test('emotion preparation disengages a held water stream or straw even when aim stays held',()=>{
  for(const weapon of ['field01','atk06']){
    const g=runWith('mime','brokenMask',weapon),p=g.player;
    g.enemyStep=()=>{};g.rng=()=>.2;
    const enemy=g.spawn('bud',p.x+29,p.y);enemy.hp=enemy.max=1000;
    advanceMime(g,.24,{ax:1});
    assert.ok(weapon==='field01'?g.waterStream:g.patternStrokes.some(s=>s.latched===enemy));
    assert.ok(g.dash());const hp=enemy.hp,volley=p.volley;
    advanceMime(g,.74,{ax:1});
    near(enemy.hp,hp);near(p.volley,volley);assert.equal(g.waterStream,null);
    assert.ok(!g.patternStrokes.some(s=>s.latched===enemy));
  }
});
test('holding a door direction during the mime windup cannot leave the room',()=>{
  for(const roll of [.2,.9]){
    const g=performer(roll),d=Number(Object.keys(g.room.doors)[0]);
    const [x,y,dx,dy]=[[240,26,0,-1],[461,150,1,0],[240,278,0,1],[19,150,-1,0]][d];
    Object.assign(g.player,{x,y});g.room.clear=true;
    const room=g.room;g.dash();
    advanceMime(g,.74,{x:dx,y:dy});
    assert.equal(g.room,room);near(g.player.x,x);near(g.player.y,y);
    advanceMime(g,.02,{x:dx,y:dy});assert.equal(g.room===room,roll>.5);
  }
});

test('the mime turns in proportion to actual hit count and leaves pivot dust on the floor',()=>{
  const Mime=loadThornhouse('ThornMime');
  for(const [factor,hits] of [[1,15],[2,30],[5,45]]){
    const g=performer(.2);g.player.interval=g.baseAttackInterval/factor;
    g.dash();const z=g.emotion;
    advanceMime(g,.74);near(Mime.spinTurns(z,g.clock),0);assert.equal(z.scuffs.length,0);
    advanceMime(g,.01);assert.equal(z.count,hits);
    for(let i=0;i<hits;i++)near(Mime.spinTurns(z,z.ready+i*(z.until-z.ready)/hits),i);
    assert.ok(Mime.spinTurns(z,z.until)<hits);
    const x=g.player.x,y=g.player.y;
    advanceMime(g,.20*(z.until-z.ready)/hits);
    const mark=z.scuffs.at(-1);
    assert.ok(mark&&Math.abs(mark.x-x)<=2.2&&Math.abs(mark.y-y-6)<=.95);
    const stamp=[mark.x,mark.y,mark.at];
    advanceMime(g,.08,{x:1});assert.ok(g.player.x>x);
    assert.deepEqual([mark.x,mark.y,mark.at],stamp);
    advanceMime(g,.28,{x:1});assert.ok(!z.scuffs.includes(mark));
    assert.ok(z.scuffs.length<=4);
  }
});

test('every joy strike crosses its displayed beat once at 30, 60 and 120 fps',()=>{
  const Mime=loadThornhouse('ThornMime');
  for(const fps of [30,60,120])for(let count=15;count<=45;count++){
    const g=performer(.2);g.enemyStep=()=>{};
    g.player.interval=g.baseAttackInterval*15/count;
    const target=unarmored(g, 'bud',g.player.x+8,g.player.y);target.hp=target.max=10000;
    g.dash();const z=g.emotion;
    while(g.emotion){
      const prev=g.clock,hits=z.hits,hp=target.hp;
      g.step(1/fps);
      if(z.hits===hits){near(target.hp,hp);continue}
      assert.equal(z.hits,hits+1);near(hp-target.hp,g.attackPower*1.4);
      const beatAt=z.ready+hits*(z.until-z.ready)/count;
      assert.ok(prev<beatAt+1e-8&&g.clock>=beatAt-1e-8);
      near(Mime.spinTurns(z,beatAt),hits);
    }
    assert.equal(z.hits,count);
  }
});

test('old lighter extends ember to eight half-second hits and scales only burn damage, including perfume echoes',()=>{
  for(const clone of [false,true]){
    const g=runWith('perfumer','perfume','ember','utility48');
    const e=unarmored(g, 'bud',275,150);e.hp=e.max=100;
    const a=Attack.volley();a.clone=clone;
    Attack.hit(g,e,g.attackPower,a);
    near(100-e.hp,g.attackPower);near(e.burn.left,4);
    const after=e.hp;
    for(let i=0;i<8;i++)Attack.updateBurns(g,.5);
    const multiplier=clone?.75*.5:1;
    near(after-e.hp,g.attackPower*.20*(3+3*1.2+2*1.4)*1.3*multiplier);
    assert.equal(e.burn,null);
  }
});
