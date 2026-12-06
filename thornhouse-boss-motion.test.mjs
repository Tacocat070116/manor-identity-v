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
const {Motion,Court,Run,Stage} = loadThornhouse(motionScripts.map(source).join('\n') +
  '\n({Motion:ThornBossMotion,Court:ThornCourt,Run:ThornGame.Run,Stage:ThornBossStage})');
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
    assert.equal(pose.scale,1,id.name);
    assert.equal(pose.cell,{mini:40,mid:42,boss:52}[id.rank]);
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

test('each named skill, native release and counter selects its own registered contact cel', () => {
  let moves=0,counters=0;
  for(const id of roster){
    const {game,enemy}=encounter(id);
    enemy.age=5;
    const frames=new Set();
    const take=(start,label)=>{
      for(const reduced of [false,true]){
        const pose=Motion.sample(enemy,game.clock,reduced);
        assert.equal(pose.frame,start+4,id.name+' '+label);
        const [x,y,w,h]=Motion.source(pose);
        assert.equal(w,pose.cell);assert.equal(h,pose.cell);
        assert.equal(x/pose.cell,(start+4)%44);
        assert.equal(y/pose.cell,pose.row+13*Math.floor((start+4)/44));
      }
      assert.ok(!frames.has(start),label);frames.add(start);
    };
    let next=44;
    for(const [index,move] of id.moves.entries()){
      enemy.cast=Court.createCast(game,enemy,move);
      enemy.cast.time=Stage.bodyBeats(enemy)[0];
      take(index<2?14+index*7:next,move[0]);
      if(index>=2)next+=7;
      moves++;
    }
    const cast=enemy.cast;enemy.cast=null;
    if(id.index<0){
      const guardian=[
        ['fan','charge','ring','scissors','furrow'],
        ['ring','bloom','fan','wheel','scissors','charge'],
        ['bloom','ring','charge','furrow','wheel','scissors','lattice']
      ];
      for(const action of id.profile?.moves||guardian[id.floor]){
        enemy.action=action;enemy.wind=0;enemy.legacyStrikeAge=enemy.age;
        take(next,action);next+=7;moves++;
      }
    }
    enemy.cast=cast;cast.replied=true;cast.time=cast.beats[0];
    take(next,'counter');counters++;
  }
  assert.equal(moves,225);assert.equal(counters,39);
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
    assert.equal(Motion.sample(centipede,abacusRoom.clock,reduced).state,'castA');
    centipede.cast.time = centipede.cast.beats[1];
    assert.equal(Motion.sample(centipede,abacusRoom.clock,reduced).state,'castB');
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

test('remote aftershocks leave a planted caster at rest while actual follow-up cuts get their own contact', () => {
  for (const [name,move] of [['금 간 종달팽이','무너지는 종탑'],['접목지기','뒤집힌 접목대']]) {
    const {game,enemy} = encounter(roster.find(id=>id.name===name));
    enemy.age = 5;
    enemy.cast = Court.createCast(game,enemy,enemy.court.moves.find(m=>m[0]===move));
    const [release,...echoes] = enemy.cast.beats;
    assert.ok(echoes.length>=2);
    for(const still of [false,true]) {
      enemy.cast.time = release;
      assert.equal(Motion.sample(enemy,4,still).frame,18);
      for(const at of echoes) {
        enemy.cast.time = at;
        assert.equal(Motion.sample(enemy,4,still).state,'idle',name+' '+at);
      }
    }
  }
  const {game,enemy} = encounter(roster.find(id=>id.name==='전정의 사마귀'));
  enemy.age = 5;
  enemy.cast = Court.createCast(game,enemy,enemy.court.design.move);
  for(const at of enemy.cast.beats.slice(0,2)) {
    enemy.cast.time=at;
    assert.equal(Motion.sample(enemy,4).frame,18);
  }
});

test('interleaved debris retains the original gesture of each launch and the damage score stays intact', () => {
  for (const [name,skill,kept,gestures] of [
    ['금 간 종달팽이','엇박 쇳소리',[0,2,4],'ABA'],
    ['주판지네','윗알과 아랫알',[0,1,3,6],'ABBB'],
    ['베틀거미','북이 오가는 길',[0,1,2,4],'ABAA'],
    ['파이프오르간 올빼미','발건반 음계',[0,1,3,5,7],'AAAAA'],
    ['거울뿔 사슴','반사 도약',[0,1,2,3],'BABA'],
    ['전정의 사마귀','낫날의 빈틈',[0,1],'AB']
  ]) {
    const {game,enemy} = encounter(roster.find(id=>id.name===name));
    enemy.age=4;
    enemy.cast=Court.createCast(game,enemy,enemy.court.moves.find(m=>m[0]===skill));
    const cast=enemy.cast, full=Array.from(cast.beats);
    const body=Stage.bodyBeats(enemy);
    assert.deepEqual(Array.from(body),kept.map(i=>full[i]),skill);
    assert.equal(Stage.bodyBeats(enemy),body);
    for(const [i,at] of body.entries()){
      for(const reduced of [false,true]){
        cast.time=at;
        assert.equal(Motion.sample(enemy,game.clock,reduced).state,'cast'+gestures[i],skill+' '+at);
      }
    }
    assert.deepEqual(Array.from(cast.beats),full);
  }
});

test('delayed splashes do not restart the body and the same cast switches to its fresh counter', () => {
  const {game,enemy}=encounter(roster.find(id=>id.name==='구슬쥐'));
  Object.assign(enemy,{x:140,y:140,age:4});
  Object.assign(game.player,{x:290,y:140,shoot:999});
  game.beds=game.room.props=[];
  Court.startCast(game,enemy,enemy.court.moves.find(m=>m[0]==='흩어지는 구슬치기'));
  const cast=enemy.cast;
  assert.equal(Stage.bodyBeats(enemy).length,1);
  for(const at of cast.beats.slice(1)){
    cast.time=at;
    assert.equal(Motion.sample(enemy,game.clock).state,'idle');
  }
  cast.time=cast.end;
  Court.step(game,enemy,1/120);
  assert.equal(cast.replied,true);
  assert.equal(cast.beats.length,2);
  assert.equal(Stage.bodyBeats(enemy),cast.beats);
  for(const [i,at] of cast.beats.entries()){
    cast.time=at;
    assert.equal(Motion.sample(enemy,game.clock).state,i===0?'castA':'castB');
  }
});

test('the enraged buttress debris and reverse sand rings keep their own hazard times', () => {
  for(const [name,skill] of [['가시 대성당의 여왕','버팀벽 행렬'],['모래시계 해룡','뒤집힌 낙사']]){
    const {game,enemy}=encounter(roster.find(id=>id.name===name));
    enemy.age=4;
    for(const enraged of [false,true]){
      enemy.hp=enemy.max*(enraged?.4:.8);
      enemy.cast=Court.createCast(game,enemy,enemy.court.moves.find(m=>m[0]===skill));
      const cast=enemy.cast;
      enemy.hp=enemy.max*.1; // crossing the threshold after scheduling cannot change the cast
      const indices=skill==='버팀벽 행렬'?(enraged?[0,2,4,6]:[0,1,2,3]):[0,1,2,3,4];
      assert.deepEqual(Array.from(Stage.bodyBeats(enemy)),indices.map(i=>cast.beats[i]));
      if(skill==='뒤집힌 낙사'){
        cast.time=cast.beats.at(-1);
        assert.equal(Motion.sample(enemy,game.clock).state,'idle');
      }
    }
  }
});

test('rank atlases decode with native cells, three banks and a transparent margin', () => {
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
    const n={mini:40,mid:42,main:52}[rank];
    assert.deepEqual([header.readUInt32BE(0),header.readUInt32BE(4)],[44*n,39*n]);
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
