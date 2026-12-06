import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {inflateSync} from 'node:zlib';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const base = new URL('./dist/arcade/thornhouse/', import.meta.url);
const source = name => readFileSync(new URL(name, base), 'utf8');
const scripts = [...source('index.html').matchAll(/<script\s+src="([^"?]+)/g)].map(m=>m[1]);
const motionScripts = scripts.slice(scripts.indexOf('engine.js')+1,scripts.indexOf('scene.js'))
  .filter(name=>name.includes('motion')||name==='boss-stage.js'||name==='boss-move-phrasing.js');
const {Motion,Court,Run} = loadThornhouse(motionScripts.map(source).join('\n') +
  '\n({Motion:ThornBossMotion,Court:ThornCourt,Run:ThornGame.Run})');
const roster = ['mini','mid','boss'].flatMap(rank => [
  ...Array.from({length:10}, (_, i) => Court.identity(rank,i,i%3)),
  ...[0,1,2].map(floor => Court.identity(rank,-1,floor)),
]);

function encounter(id) {
  const game = new Run(37);
  game.start();
  game.floor = id.floor;
  game.makeFloor();
  const room = game.rooms.find(r => r.type === id.rank);
  room.bossIdentity = id;
  game.enter(room.id);
  game.phase = 'play';
  const enemy = game.enemies.find(e => e.court?.name === id.name);
  return {game, enemy};
}

test('each boss has a painted row with a named physical support and an independent pose timeline', () => {
  const rows = new Set();
  for (const id of roster) {
    const {enemy} = encounter(id);
    enemy.age = 5;
    const profile = Motion.profile(id);
    assert.equal(profile.name,id.name);
    assert.ok(['ground','air'].includes(profile.support),id.name);
    assert.ok(profile.stride > 0 && profile.idle > 0,id.name);
    assert.ok(profile.shadow[0] > 0 && profile.shadow[1] > 0,id.name);
    const pose = Motion.sample(enemy,2);
    assert.equal(pose.state,'idle',id.name);
    assert.ok(Number.isInteger(pose.row) && pose.row >= 0 && pose.row < 13,id.name);
    rows.add(pose.rank + '/' + pose.row);
    assert.equal(pose.footX,Math.round(enemy.x),id.name);
    assert.equal(pose.footY,Math.round(enemy.y + enemy.r * .75),id.name);
    assert.ok(pose.scale > 0,id.name);
  }
  assert.equal(rows.size,39);
  assert.equal(Motion.profile(roster.find(b=>b.name==='주판지네')).support,'ground');
  assert.equal(Motion.profile(roster.find(b=>b.name==='우산해파리')).support,'air');
});

test('walking uses distance, standing uses its own animation, and reduced motion holds a readable pose', () => {
  for (const id of roster) {
    const {enemy} = encounter(id);
    enemy.age = 4;
    enemy.stepping = true;
    const frames = new Set(), profile = Motion.profile(id);
    for (let i=0; i<32; i++) {
      enemy.strideTravel = profile.stride * i / 32;
      const moving = Motion.sample(enemy,3);
      assert.equal(moving.state,'walk',id.name);
      assert.equal(Motion.sample(enemy,8).frame,moving.frame,id.name+' advances gait without displacement');
      frames.add(moving.frame);
    }
    assert.equal(frames.size,8,id.name);
    enemy.stepping = false;
    const still = Motion.sample(enemy,4,true);
    assert.equal(still.state,'idle',id.name);
    assert.equal(Motion.sample(enemy,7,true).frame,still.frame,id.name);
    const idle = new Set();
    for (let i=0; i<24; i++) idle.add(Motion.sample(enemy,i*profile.idle/24).frame);
    assert.ok(idle.size>=2,id.name+' resting animation never advances');
  }
});

test('both signature moves resolve to different whole-body contact frames on the first real damage beat', () => {
  for (const id of roster) {
    const {enemy,game} = encounter(id);
    enemy.age = 4;
    for (const [index,move] of id.moves.slice(0,2).entries()) {
      enemy.cast = Court.createCast(game,enemy,move);
      const beat = enemy.cast.beats[0], first = index ? 21 : 14;
      for (const reduced of [false,true]) {
        enemy.cast.time = beat-.16;
        const ready = Motion.sample(enemy,8,reduced);
        enemy.cast.time = beat;
        const impact = Motion.sample(enemy,8,reduced);
        assert.equal(impact.state,index?'castB':'castA',id.name+' '+move[0]);
        assert.ok(ready.frame>=first && ready.frame<first+4,id.name+' '+move[0]);
        assert.equal(impact.frame,first+4,id.name+' '+move[0]);
        assert.equal(ready.footY,impact.footY,id.name);
      }
    }
  }
});

test('entrance, real damage, stun, defeat and repaired allies preserve the boss floor anchor', () => {
  for (const id of roster) {
    const {game,enemy} = encounter(id);
    const floor = () => Math.round(enemy.y + enemy.r * .75);
    const entry = Motion.sample(enemy,game.clock);
    assert.equal(entry.state,'entrance',id.name);
    assert.equal(entry.footY,floor(),id.name);
    enemy.age = 4;
    enemy.courtFacing = -1;
    game.damage(enemy,1);
    assert.equal(Motion.sample(enemy,game.clock).state,'hurt',id.name);
    enemy.mimeStunUntil = game.clock + .5;
    assert.equal(Motion.sample(enemy,game.clock,true).state,'stun',id.name);
    enemy.stepping = true;
    const ally = {body:enemy, x:enemy.x+10, y:enemy.y+5, stepping:true, strideTravel:3};
    assert.equal(Motion.repaired(ally,game.clock).state,'walk',id.name);
    ally.courtHitAt = game.clock;
    assert.equal(Motion.repaired(ally,game.clock).state,'castA',id.name);
    assert.equal(Motion.repaired(ally,game.clock).footY,floor()+5,id.name);
    // Floor 3 guardians have two health-gated summoning phases before they can die.
    enemy.summoned = 2;
    game.damage(enemy,enemy.max*3);
    const mark = game.defeatMarks.find(m=>m.design?.name === id.name);
    assert.ok(mark,id.name);
    const frames = new Set();
    for(const life of [.6,.46,.32,.18,.04]) {
      mark.life=life;
      const down = Motion.defeated(mark,game.clock);
      assert.equal(down.state,'death',id.name);
      assert.equal(down.footY,floor(),id.name);
      frames.add(down.frame);
    }
    assert.equal(frames.size,5,id.name);
  }
});

test('supplementary skills follow their actual beats and let a moving boss use its gait between contacts', () => {
  const {enemy:centipede,game:abacusRoom} = encounter(roster.find(e=>e.name==='주판지네'));
  centipede.age = 4;
  centipede.cast = Court.createCast(abacusRoom,centipede,centipede.court.moves.find(m=>m[0]==='윗알과 아랫알'));
  for(const reduced of [false,true]) {
    centipede.cast.time = centipede.cast.beats[0];
    assert.equal(Motion.sample(centipede,abacusRoom.clock,reduced).frame,18);
    centipede.cast.time = centipede.cast.beats[1];
    assert.equal(Motion.sample(centipede,abacusRoom.clock,reduced).frame,25);
  }
  const {game,enemy} = encounter(roster.find(e=>e.name==='거울뿔 사슴'));
  Object.assign(enemy,{x:140,y:140,age:4});
  Object.assign(game.player,{x:290,y:140,shoot:999});
  game.beds = game.room.props = [];
  Court.startCast(game,enemy,enemy.court.moves.find(m=>m[0]==='반사 도약'));
  const glide = enemy.cast.events.find(event=>event.kind==='glide');
  const halfway = glide.when+glide.duration/2;
  while (enemy.cast.time<halfway) game.step(1/120,{});
  assert.ok(enemy.stepping&&enemy.cast.motion);
  assert.equal(Motion.sample(enemy,game.clock).state,'walk');
});

test('motion atlas cells decode with a transparent margin and 44 frames for all 13 rows', () => {
  for(const rank of ['mini','mid','main']) {
    const png = readFileSync(new URL('art/court-motion-'+rank+'.png',base));
    const chunks = new Map(), data=[];
    for(let at=8; at<png.length; ) {
      const length=png.readUInt32BE(at), name=png.toString('ascii',at+4,at+8);
      const bytes=png.subarray(at+8,at+8+length);
      if(name==='IDAT') data.push(bytes);
      else chunks.set(name,bytes);
      at+=length+12;
    }
    const header=chunks.get('IHDR');
    assert.deepEqual([header.readUInt32BE(0),header.readUInt32BE(4)],[84*44,84*13]);
    // Left and upper predictors both equal zero at the first pixel, for every PNG filter.
    const first=inflateSync(Buffer.concat(data)), depth=header[8], format=header[9];
    if(format===3) {
      const index=first[1]>>(8-depth);
      assert.ok(index*3<chunks.get('PLTE').length,rank+' uses an absent palette entry for empty space');
      assert.equal(chunks.get('tRNS')?.[index],0,rank+' decodes an opaque plate behind the body');
    } else {
      assert.equal(format,6,rank+' requires a transparent background');
      assert.equal(depth,8);
      assert.equal(first[4],0,rank+' decodes an opaque plate behind the body');
    }
  }
});
