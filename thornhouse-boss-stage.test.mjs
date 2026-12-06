import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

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
  const normal=draws({complete:true,naturalWidth:480,width:480,height:300});
  assert.ok(normal.length>0);
  assert.deepEqual(draws({width:480,height:300}),normal);
  assert.deepEqual(draws({complete:false,width:480,naturalWidth:0}),[]);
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
      assert.equal(Court.choose(g,e,e.court.moves),design.move);
      for(let i=0;i<6;i++)assert.notEqual(Court.choose(g,e,e.court.moves),design.second);
      e.hp=e.max*.5;
      assert.equal(Court.choose(g,e,e.court.moves),design.second);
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
