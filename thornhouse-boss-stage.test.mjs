import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCombatHarness as loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Court,Run}=loadThornhouse('({Court:ThornCourt,Run:ThornGame.Run})');
function arena(rank='mini',i=0,f=0){
  const g=new Run(47);g.start();g.phase='play';g.floor=f;g.makeFloor();
  const room=g.rooms.find(r=>r.type===rank);room.bossIdentity=Court.identity(rank,i,f);
  g.enter(room.id);g.player.x=65;g.player.y=195;
  return {g,e:g.enemies[0]};
}

test('the boss hit mask uses the same atlas coordinates and pose as the normal sprite',()=>{
  const stage=readFileSync(new URL('./dist/arcade/thornhouse/boss-stage.js',import.meta.url),'utf8');
  const drawBody=loadThornhouse(stage+'\nThornBossStage.body');
  const {e}=arena('boss',8);
  function draws(sheet){
    const calls=[];
    const ctx={globalAlpha:1,save(){},restore(){},translate(){},rotate(){},scale(){},
      drawImage(source,...coords){assert.equal(source,sheet);calls.push(coords)}};
    drawBody(ctx,e,2,false,sheet);
    return calls;
  }
  const normal=draws({complete:true,naturalWidth:416,width:416,height:260});
  assert.ok(normal.length>0);
  assert.deepEqual(draws({width:416,height:260}),normal);
  assert.deepEqual(normal[0].slice(0,4),[e.court.slot%8*52,Math.floor(e.court.slot/8)*52,52,52]);
  assert.deepEqual(draws({width:480,height:300}),[]);
  assert.deepEqual(draws({complete:false,width:480,naturalWidth:0}),[]);
});

test('the loading sprite and an isolated native cel have the same world bounds for every boss',()=>{
  const render=loadThornhouse(readFileSync(new URL('./dist/arcade/thornhouse/boss-stage.js',import.meta.url),'utf8')+'\nThornBossStage.body');
  const neutral={width:416,height:260},single={width:52,height:52};
  for(const rank of ['mini','mid','boss']){
    for(const [index,floor] of [...Array.from({length:10},(_,i)=>[i,0]),[-1,0],[-1,1],[-1,2]]){
      const id=Court.identity(rank,index,floor),e={court:id,x:207.4,y:131.6,r:19};
      for(const flip of [true,false]){
        const calls=[];
        const ctx={save(){},restore(){},translate(...v){calls.push(v)},scale(...v){calls.push(v)},
          drawImage(_sheet,...v){calls.push(v.slice(4))}};
        render(ctx,e,0,false,neutral,null,-1,flip);
        const idle=calls.splice(0);
        render(ctx,e,0,false,neutral,single,0,flip);
        assert.deepEqual(calls,idle,id.name);
      }
    }
  }
});

test('39 distinct introductions and 78 scored skills have warnings, legal phases and individual portraits',()=>{
  const slots=new Set(),moves=new Set(),calls=new Set();
  for(const rank of ['mini','mid','boss']){
    for(const [index,f] of [...Array.from({length:10},(_,i)=>[i,i%3]),[-1,0],[-1,1],[-1,2]]){
      const {g,e}=arena(rank,index,f),{design,slot}=e.court;
      calls.add(Court.skillName(e));slots.add(slot);assert.ok(e.r<design.size*.3);
      const hp=g.player.hp;
      for(let k=0;k<30;k++)g.enemyStep(e,1/24);
      assert.equal(e.cast,undefined);assert.equal(g.hazards.length,0);assert.equal(g.player.hp,hp);
      for(const fraction of [1,.5]){
        e.hp=e.max*fraction;
        const eligible=e.court.moves.filter(move=>fraction<=.5||move!==design.second);
        for(const [k,move] of eligible.entries()){
          g.rng=()=>(k+.5)/eligible.length;
          assert.equal(Court.choose(g,e,e.court.moves),move);
          assert.equal(Court.choose(g,e,e.court.moves),move);
        }
      }
      for(const move of [design.move,design.second]){
        g.hazards=[];const cast=Court.createCast(g,e,move);moves.add(cast.name);
        assert.ok(cast.end>1.5&&g.hazards.length>0);
        for(const h of g.hazards){
          assert.ok(h.wait>=.70&&Number.isFinite(h.delay+h.wait+h.live),cast.name);
          assert.equal(h.owner,e.id);
        }
      }
    }
  }
  assert.deepEqual([slots.size,calls.size,moves.size],[39,39,78]);
});

test('ground fracture breaks crossed cover exactly once and preserves the contents and fixed masonry',()=>{
  const {g,e}=arena();
  g.beds=g.room.props=[];const make=(x,hp)=>({x,y:117,w:18,h:18,kind:Number.isFinite(hp)?'crate':'stone',hp,max:hp,content:'shard',seed:12});
  const box=make(150,3),stone=make(190,Infinity),away=make(320,4);g.beds.push(box,stone,away);
  const h={owner:e.id,design:e.court,terrain:'fault',shape:'stroke',x:109,y:126,x2:225,y2:126,width:12};
  Court.impactTerrain(g,h);Court.impactTerrain(g,h);
  assert.equal(g.broken,1);assert.equal(g.room.drops.filter(d=>d.kind==='shard').length,1);
  assert.ok(g.beds.includes(stone)&&g.beds.includes(away));assert.equal(g.faults.length,1);
});

test('raised terrain blocks movement and shots, leaves escape space and retires on expiry, death, or room exit',()=>{
  const {g,e}=arena();g.beds=g.room.props=[];
  const lift=(x,y)=>Court.impactTerrain(g,{terrain:'lift',x,y,owner:e.id});
  lift(g.player.x,g.player.y);lift(e.x,e.y);assert.equal(g.beds.length,0);
  const a={x:94,y:80},b={x:161,y:80};
  lift(126,80);lift(150,80);assert.equal(g.beds.length,1);
  assert.equal(g.clearPath(a,b,6),false);assert.equal(g.clearPath(a,b,1),false);
  g.clock+=4.21;Court.retireShelves(g);assert.equal(g.clearPath(a,b,6),true);
  const loot=g.room.drops.length,broken=g.broken;
  lift(126,80);lift(190,80);lift(320,80);assert.equal(g.beds.length,2);
  Court.interrupt(g,e);assert.equal(g.beds.length,0);assert.equal(g.room.drops.length,loot);assert.equal(g.broken,broken);
  lift(126,80);const original=g.room;
  g.enter(g.rooms.find(r=>r.type==='start').id);assert.ok(!original.props.some(b=>b.courtShelf));assert.equal(g.faults.length,0);
});

test('a marked fault is harmless until impact and interrupting the windup cancels terrain changes',()=>{
  const {g,e}=arena();g.beds=g.room.props=[];const box={x:120,y:120,w:20,h:20,hp:1,max:1,kind:'crate',seed:1};g.beds.push(box);
  const move=['단층 검증',a=>a.rupture(70,130,180,130,13,.9)];e.age=2;
  Court.startCast(g,e,move);const remaining=g.hazards[0].wait+g.hazards[0].delay;
  for(let t=0;t<remaining-.07;t+=.02)g.step(.02,{});
  assert.ok(g.beds.includes(box));Court.interrupt(g,e);
  for(let i=0;i<4;i++)g.step(.02,{});
  assert.ok(g.beds.includes(box));assert.equal(g.broken,0);
});

test('the chimney toad locks the warning where it appears and leaves walking time before the volley',()=>{
  for(const floor of [0,1,2])for(const run of [true,false]){
    const {g,e}=arena('mini',8,floor),p=g.player,dt=1/60;
    g.beds=g.room.props=[];
    Object.assign(p,{x:178,y:150,shoot:999,invul:0});
    Object.assign(e,{x:101,y:74,age:3,cast:{time:0,end:0,events:[],name:e.court.design.skill}});
    // It triggers mid-stride. Stop or keep holding right after the marker appears.
    g.step(dt,{x:1});
    const h=g.hazards[0],locked=h.x,full=p.hp;
    assert.equal(locked,p.x);assert.equal(h.y,p.y);
    assert.ok(h.lead>=.30+(h.r+4)/g.movementSpeed);
    assert.equal(e.cast.events.length,0);
    assert.ok(e.cast.volleyLock.when>=e.cast.time+h.lead+h.duration-1e-8);
    while(g.hazards.includes(h)){
      g.step(dt,run?{x:1}:{});
      assert.equal(h.x,locked);assert.equal(g.hostile.length,0);
    }
    assert.equal(p.hp,run?full:full-1);
    for(let i=0;i<3&&e.cast.volleyLock;i++)g.step(dt,run?{x:1}:{});
    assert.equal(e.cast.events[0].kind,'shot');
    assert.ok(e.cast.events[0].when-e.cast.time>.58);
    const aim=e.cast.aim;
    for(let i=0;i<40;i++)g.step(dt,run?{x:1}:{});
    assert.equal(e.cast.aim,aim);
    assert.ok(g.hostile.length>0);
  }
});

test('a counter inside a sealed pocket keeps the warned volley and drops the inescapable floor hit',()=>{
  const {g,e}=arena('mini',8),p=g.player;Object.assign(p,{x:100,y:100,shoot:999});
  const wall=(x,y,w,h)=>({x,y,w,h,kind:'stone',hp:Infinity,max:Infinity});
  g.beds=g.room.props=[wall(80,80,40,10),wall(80,110,40,10),wall(80,90,10,20),wall(110,90,10,20)];
  Object.assign(e,{x:200,y:150,age:3,cast:{time:0,end:0,events:[],name:e.court.design.skill}});
  g.step(1/60,{});
  assert.equal(g.hazards.length,0);assert.ok(e.cast.events.length>=3);
  assert.ok(e.cast.events.every(v=>v.kind==='shot'&&v.when-e.cast.time>=.8));
});

test('the moon and conductor leave a visible opening through both outer rings',()=>{
  for(const [index,name] of [[7,'차고 기우는 달'],[9,'쉼표 뒤의 속주']]){
    const {g,e}=arena('boss',index);
    Object.assign(g.player,{x:240,y:155});Object.assign(e,{x:156,y:155,hp:e.max*.45});
    const move=e.court.moves.find(([label])=>label===name);
    const cast=Court.createCast(g,e,move);
    const gates=index===7?g.hazards.slice(0,2):[g.hazards[0],g.hazards.at(-1)];
    for(const h of gates){
      assert.equal(h.shape,'arc');
      assert.equal(Court.touches(h,{x:h.x+h.orbit,y:h.y},6),false);
      assert.equal(Court.touches(h,{x:h.x-h.orbit,y:h.y},6),true);
      assert.ok(cast.beats.some(t=>Math.abs(t-h.wait-h.delay)<1e-8));
    }
  }
});

test('both illustrated attacks of every boss prepare before the scored hit and contact on the hit frame',()=>{
  const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
  const atlas=readFileSync(new URL('art/court-strikes.png',base));
  assert.deepEqual([atlas.readUInt32BE(16),atlas.readUInt32BE(20)],[14*52,39*52]);
  const frame=loadThornhouse(readFileSync(new URL('boss-stage.js',base),'utf8')+'\nThornBossStage.strikeFrame');
  for(const rank of ['mini','mid','boss']){
    for(const [index,floor] of [...Array.from({length:10},(_,i)=>[i,i%3]),[-1,0],[-1,1],[-1,2]]){
      const {g,e}=arena(rank,index,floor);e.age=3;
      for(const [variant,move] of e.court.moves.slice(0,2).entries()){
        e.cast=Court.createCast(g,e,move);
        const hit=e.cast.beats[0],offset=variant*7;
        e.cast.time=hit-.16;
        assert.equal(frame(e,true),offset+2);
        assert.ok(frame(e,false)>=offset&&frame(e,false)<offset+4,e.court.name+' '+move[0]);
        e.cast.time=hit;
        assert.equal(frame(e,false),offset+4);
        assert.equal(frame(e,true),offset+4);
      }
    }
  }
});

test('cropped contact art and red hit masks register to the same feet and use the matching strike pose',()=>{
  const stage=loadThornhouse(readFileSync(new URL('./dist/arcade/thornhouse/boss-stage.js',import.meta.url),'utf8')+'\nThornBossStage');
  const {e}=arena('boss',-1);e.age=3;
  const still={width:480,height:300},strikes={width:728,height:2028},mask={width:728,height:52},lit={width:52,height:52};
  function draw(sheet,frame){
    const ops=[];
    const ctx={save(){},restore(){},translate(...args){ops.push(args)},scale(...args){ops.push(args)},
      drawImage(source,...coords){assert.equal(source,sheet);ops.push(coords)}};
    stage.body(ctx,e,0,false,still,sheet,frame,true);
    return ops;
  }
  for(const frame of [2,4,10,11]){
    const [pos,flip,full]=draw(strikes,frame),[maskPos,maskFlip,cropped]=draw(mask,frame);
    assert.deepEqual(pos,maskPos);assert.deepEqual(flip,maskFlip);
    assert.deepEqual(full.slice(0,4),[52*frame,52*e.court.slot,52,52]);
    assert.deepEqual(cropped.slice(0,4),[52*frame,0,52,52]);
    assert.deepEqual(full.slice(4),cropped.slice(4));
    if(frame%7===4){
      const illuminated=draw(lit,frame)[2];assert.deepEqual(illuminated.slice(0,4),[0,0,52,52]);
      assert.deepEqual(illuminated.slice(4),full.slice(4));
    }
  }
});

test('a native guardian release keeps its contact and recovery drawings after the windup expires',()=>{
  const {g,e}=arena('boss',-1),frame=loadThornhouse(readFileSync(
    new URL('./dist/arcade/thornhouse/boss-stage.js',import.meta.url),'utf8')+'\nThornBossStage.strikeFrame');
  e.age=3;e.fire=99;g.beds=[];g.player.shoot=999;
  g.warnGuardian(e,'charge');e.wind=.07;
  assert.ok(frame(e,false)>=0&&frame(e,false)<4);
  for(let i=0;i<5;i++)g.step(1/60,{});
  assert.equal(e.legacyStrikeAge,e.age);assert.equal(frame(e,false),4);
  for(let i=0;i<8;i++)g.step(1/60,{});
  assert.equal(frame(e,false),5);
});

test('only a completed floor hit leaves cosmetic debris, which cannot damage the player or occupy a spike slot',()=>{
  const {g,e}=arena('mini',8);
  Object.assign(g.player,{x:165,y:150,shoot:999,invul:0});e.age=3;e.fire=99;
  const floor=(x,wait,live)=>({x,y:150,r:13,shape:'disc',owner:e.id,design:e.court,delay:0,wait,live});
  const hit=floor(165,.01,.06),cancel=floor(210,1,.1);
  g.hazards=[cancel];Court.interrupt(g,e);
  assert.equal(g.courtResidue.length,0);
  g.hazards.push(hit);
  const hp=g.player.hp;for(let i=0;i<5;i++)g.step(.02,{});
  assert.equal(g.player.hp,hp-1);assert.equal(g.hazards.length,0);
  assert.equal(g.courtResidue.length,1);assert.equal(g.courtResidue[0].shape,hit);
  g.player.invul=0;for(let i=0;i<18;i++)g.step(.02,{});
  assert.equal(g.player.hp,hp-1);assert.equal(g.courtResidue.length,0);
});
