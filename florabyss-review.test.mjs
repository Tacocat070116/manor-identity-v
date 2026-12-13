import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
// Keep the private scripts after the core engine, just as in the review entry point.
const source=['boss-effects.js','boss-stage.js','motion-mini.js','motion-mid.js','motion-main.js','boss-motion.js',
  'boss-codex.js','florabyss-art.js','florabyss-review.js']
  .map(file=>readFileSync(new URL(file,base),'utf8')).join('\n');
const {env,game,court,motion,codex,art,review,bloom}=loadThornhouse(source+`
  ({env:globalThis,game:ThornGame,court:ThornCourt,motion:ThornBossMotion,
    codex:ThornBossCodex,art:FlorabyssArt,review:FlorabyssReview,bloom:ThornBossEffects.bloom})
`);
const sizes={mini:40,mid:42,boss:52};
const slots=Object.keys(sizes).flatMap(rank=>Array.from({length:13},(_,row)=>({rank,row})));

// Capture the real sprite decoder's RGBA output without a browser dependency.
env.atob=atob;
env.document={createElement(tag){
  assert.equal(tag,'canvas');
  const surface={getContext:()=>({
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:({data},x,y)=>{assert.equal(x,0);assert.equal(y,0);surface.data=data}
  })};
  return surface;
}};

test('39 models each use one 32-ink palette across three distinct native-size poses',()=>{
  for(const rank of Object.keys(sizes))assert.equal(art[rank].length,13);
  const images=new Set();
  for(const {rank,row} of slots){
    const label=review.at(rank,row).name;
    const {size,inks,poses}=art[rank][row];
    assert.equal(size,sizes[rank],label);
    assert.equal(inks.length,32,label);
    assert.equal(new Set(inks.map(rgba=>rgba.join(','))).size,32,label);
    for(const rgba of inks){
      assert.equal(rgba.length,4,label);
      assert.ok(rgba.every(v=>Number.isInteger(v)&&v>=0&&v<=255),label);
      assert.equal(rgba[3],255,label);
    }
    assert.equal(poses.length,3,label);
    for(const [frame,encoded] of poses.entries()){
      const indices=Buffer.from(encoded,'base64');
      assert.equal(indices.length,size*size,label);
      // Index 0 denotes transparent space and does not count as a 33rd ink.
      assert.ok(indices.every(index=>index<=32),label);
      assert.equal(new Set(indices).size,33,label);
      const sprite=review.sprite(rank,row,frame);
      assert.equal(sprite.width,size,label);
      assert.equal(sprite.height,size,label);
      const expected=new Uint8ClampedArray(size*size*4);
      indices.forEach((index,i)=>{if(index)expected.set(inks[index-1],4*i)});
      assert.deepEqual(sprite.data,expected,label);
      images.add(Buffer.from(sprite.data).toString('base64'));
    }
  }
  assert.equal(images.size,117);
});

function encounter({rank,row}){
  const floor=row>=10?row-10:row%3;
  const g=new game.Run(51);
  g.start();g.floor=floor;g.makeFloor();
  const room=g.rooms.find(room=>room.type===rank);
  room.bossIdentity=court.identity(rank,row>=10?-1:row,floor);
  g.enter(room.id);g.phase='play';
  const e=g.enemies.find(e=>e.court);
  e.age=2;
  return {g,e};
}

test('all 117 moves agree with the codex, show the correct pose and give 0.82 s of warning',()=>{
  const entries=codex.entries(),skills=new Set();
  assert.equal(entries.length,39);
  assert.equal(new Set(entries.map(entry=>entry.name)).size,39);
  for(const slot of slots){
    const {rank,row}=slot,{g,e}=encounter(slot);
    const model=review.at(rank,row);
    assert.equal(e.court.review,model);
    const entry=entries.find(item=>item.id===codex.current(g));
    assert.equal(entry.name,model.name);
    assert.equal(entry.portrait.rank,rank);
    assert.equal(entry.portrait.row,row);
    assert.equal(model.moves.length,3);
    function checkPose(frame){
      const pose=motion.sample(e,g.clock);
      assert.equal(pose.frame,frame,model.name);
      const calls=[];
      motion.draw({drawImage:(...args)=>calls.push(args)},pose);
      assert.equal(calls.length,1);
      assert.equal(calls[0].length,3); // drawImage(image, x, y) without resampling
      assert.equal(calls[0][0],review.sprite(rank,row,frame));
      assert.ok(calls[0].slice(1).every(Number.isInteger));
      const [canvas,,top]=calls[0];
      const last=canvas.data.findLastIndex((v,i)=>i%4===3&&v>0);
      assert.ok(last>=0,model.name);
      assert.equal(top+Math.floor(last/(4*canvas.width)),motion.footY(e),model.name);
      assert.equal(motion.profile(e.court).support,'ground',model.name);
      assert.equal(pose.profile.support,'ground',model.name);
    }
    checkPose(0);
    for(const [i,move] of model.moves.entries()){
      assert.ok(move.name.trim()&&move.description.trim()&&move.dodge.trim());
      assert.equal(entry.sections[i][0],move.name);
      assert.ok(entry.sections[i][1].includes(move.description));
      assert.ok(entry.sections[i][1].includes(move.dodge));
      // Exercise every effect deliberately. The independent draws are tested below.
      court.startCast(g,e,e.court.moves[i]);
      const cast=e.cast;
      assert.equal(cast.name,move.name);
      skills.add(cast.name);
      assert.equal(cast.events.length,0,move.name);
      assert.ok(g.hazards.length>0,move.name);
      assert.ok(cast.beats[0]>=.9,move.name);
      for(const h of g.hazards){
        assert.equal(h.design,e.court);
        assert.equal(h.fxSlot,i,move.name);
        assert.equal(h.lead,.82,move.name);
        assert.equal(h.wait,h.lead);
        assert.ok(h.delay>=0&&h.live>0);
        assert.ok(cast.beats.some(at=>Math.abs(at-h.wait-h.delay)<1e-8));
      }
      cast.time=cast.beats[0]-.4;checkPose(1);
      cast.time=cast.beats[0];checkPose(2);
      cast.time=cast.end;g.enemyStep(e,1/60);
      assert.equal(e.cast,null,'Unexpected follow-up after '+move.name);
      g.hazards.length=0;
    }
    assert.match(entry.effect,/같은 기술이 연속/);
  }
  assert.equal(skills.size,117);
});

// Use actual obstacle collision and base walking speed, with no dash. Allow a
// 300 ms reaction after the first visible warning and a frame of safety on both
// edges of every hit. Try standing, eight directions and up to two turns.
const directions=[[0,0],...Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4),Math.sin(i*Math.PI/4)])];
function canDodge(g,e,cast){
  const step=g.movementSpeed/60;
  const start=Math.ceil((Math.max(0,Math.min(...g.hazards.map(h=>h.delay),...cast.zones.map(z=>z.on-.95)))+.3)*60);
  const initial=g.player;
  const solids=cast.zones.filter(review.hard);
  const move=(...args)=>g.move(...args);
  const end=Math.ceil(cast.end*60)+1;
  const active=Array.from({length:end},(_,i)=>g.hazards.filter(h=>{
    const hit=h.wait+h.delay;
    return i/60>=hit-1/60&&i/60<=hit+h.live+1/60;
  }).map(h=>h.travel?review.motion(h,(i/60-h.hit)/h.duration):h));
  assert.ok(active.slice(0,start).every(hits=>hits.length===0));
  function search(from,first,segments){
    const stop=first+Math.ceil((end-first)/segments);
    return directions.some(([dx,dy])=>{
      const p={x:from.x,y:from.y,unlocked:from.unlocked||0};
      const stage={time:0,zones:cast.zones,unlocked:p.unlocked};
      g.player=p;
      g.bossStage=stage.zones.length?stage:null;
      for(let i=first;i<stop;i++){
        if(g.bossStage){
          stage.time=i/60;
          review.walk(stage,p,dx*step,dy*step,1/60,move);
          if(solids.length&&review.blocks(stage,{x:-500,y:-500},p.x,p.y,5.999))return false;
          p.unlocked=stage.unlocked;
        }else g.move(p,dx*step,dy*step,6);
        if(Math.hypot(p.x-e.x,p.y-e.y)<e.r+6||active[i].some(h=>g.hazardTouches(h,p,5)))return false;
      }
      return segments===1||search(p,stop,segments-1);
    });
  }
  try{return [1,2,3].some(n=>search(initial,start,n))}
  finally{g.player=initial;g.bossStage=null}
}

// FLORABYSS_SWEEP=1 adds the four entrances and both attack directions.
const full=process.env.FLORABYSS_SWEEP==='1';
const points=full?[[256,48],[471,180],[256,312],[41,180],[287,200]]:[[287,200]];
const sides=full?[-1,1]:[1];
test('walking escape exists for all 117 skills at '+points.length+' start(s) and '+sides.length+' direction(s)',()=>{
  let tested=0;const misses=[];
  for(const slot of slots){
    const {g,e}=encounter(slot);
    for(const side of sides)for(const move of e.court.moves)for(const [x,y] of points){
      assert.ok(!g.beds.some(b=>game.overlaps(x,y,6,b))&&Math.hypot(x-e.x,y-e.y)>=e.r+6);
      Object.assign(g.player,{x,y});
      e.side=side;g.hazards.length=0;
      const cast=court.createCast(g,e,move);
      if(!canDodge(g,e,cast))misses.push([e.court.name,move[0],x,y,side].join(' '));
      tested++;
    }
  }
  assert.deepEqual(misses,[]);
  assert.equal(tested,117*points.length*sides.length);
});

test('39 effect palettes, 117 distinct native animations and bounded debris',()=>{
  const names=new Set(),animations=new Set();
  for(const {rank,row} of slots){
    const model=review.at(rank,row);
    const fx=bloom.profile({review:model});
    assert.ok(fx?.label,model.name);
    names.add(fx.label);
    assert.equal(fx.ink.length,7);
    assert.ok(fx.ink.every(ink=>/^#[0-9a-f]{6}$/i.test(ink)));
    const modelVariants=new Set();
    for(let slot=0;slot<3;slot++){
      const frames=[];
      for(let n=0;n<9;n++){
        const pixels=bloom.rasterize(fx,n,slot);
        assert.equal(pixels.length,35*35);
        assert.ok(pixels.every(i=>i<=7));
        assert.deepEqual(pixels,bloom.rasterize(fx,n,slot),'Animation must support scrubbing');
        if(n===2)assert.ok(pixels.some(Boolean),model.name);
        frames.push(Buffer.from(pixels).toString('base64'));
      }
      assert.ok(new Set(frames).size>=6,model.name);
      const signature=frames.join('/');
      animations.add(signature);modelVariants.add(signature);
    }
    assert.equal(modelVariants.size,3,model.name);
  }
  assert.equal(names.size,39);
  assert.equal(animations.size,117);
});


test('13 terrain casts change movement and release the arena without editing props',()=>{
  const kinds=new Set(),variants=new Set();
  for(let row=0;row<13;row++){
    const {g,e}=encounter({rank:'boss',row});
    const saved=JSON.stringify(g.beds);
    court.startCast(g,e,e.court.moves[2]);
    const a=g.bossStage;
    assert.equal(a,e.cast);
    assert.ok(a.zones.length>0);
    variants.add(JSON.stringify(a.zones));
    for(const z of a.zones){
      kinds.add(z.kind);
      assert.ok(z.on>=0&&z.off>z.on&&z.off<=a.end&&z.w>0&&z.h>0);
      const p={x:z.x+z.w/2,y:z.y+z.h/2};
      a.unlocked=0;a.time=z.on;
      assert.ok(review.exists(a,z));
      if(review.hard(z)){
        assert.ok(review.blocks(a,{x:-500,y:-500},p.x,p.y,6));
        assert.ok(!review.blocks(a,p,-500,-500,6));
      }else if(z.kind==='plate'){
        review.press(a,p);
        const linked=a.zones.filter(q=>q.link===z.key);
        assert.ok(linked.length);
        for(const t of linked){a.time=t.on;assert.equal(review.exists(a,t),false)}
      }else{
        const [dx,dy]=review.ground(a,p,1,1,1/60);
        assert.ok(dx!==1||dy!==1);
      }
      a.time=z.off;assert.equal(review.exists(a,z),false);
    }
    court.interrupt(g,e);
    assert.equal(g.bossStage,null);
    assert.equal(g.hazards.length,0);
    assert.equal(JSON.stringify(g.beds),saved);
    court.startCast(g,e,e.court.moves[2]);g.resetArena();
    assert.equal(g.bossStage,null);
  }
  assert.equal(kinds.size,11);
  assert.equal(variants.size,13);
});

test('moving hazards use their current geometry for damage, including curved paths',()=>{
  const modes=new Set();
  for(const slot of slots){
    const {g,e}=encounter(slot);
    Object.assign(g.player,{x:291,y:221});
    for(const move of e.court.moves){
      g.hazards.length=0;
      court.createCast(g,e,move);
      for(const h of g.hazards)if(h.travel){
        modes.add(h.travel.mode);
        const base=JSON.stringify(h.travel);
        for(const t of [0,.25,.5,.75,1]){
          h.wait=-t*h.duration;
          const at=review.motion(h,t);
          for(let j=0;j<8;j++){
            const p={x:at.x+(at.orbit||0)+j*2,y:at.y};
            assert.equal(g.hazardTouches(h,p,5),court.touches(at,p,5));
          }
        }
        assert.equal(JSON.stringify(h.travel),base);
      }
    }
  }
  assert.equal(modes.size,4);
});

test('39 bosses draw from the full set with replacement from the opener and use one roll per later cast',()=>{
  const rolls=[0,1/3,2/3];
  for(const slot of slots){
    const {g,e:initial}=encounter(slot);
    const room=g.room;
    for(let first=0;first<3;first++){
      // This walk covers all nine ordered pairs, including repeats of each skill.
      const expected=[0,0,1,1,2,2,0,2,1,0].map(i=>(first+i)%3);
      g.rng=()=>rolls[first];
      g.enter(room.id);const e=g.enemies.find(foe=>foe.court);
      assert.notEqual(e,initial);
      const listed=e.court.moves.slice(),header='첫 기술 · '+listed[first][0];
      let draws=0;
      g.rng=()=>{draws++;return rolls[expected[draws]]};
      assert.equal(court.skillName(e),header);
      e.age=court.entranceTime;
      assert.equal(court.skillName(e),header);
      assert.equal(draws,0);
      for(const [n,i] of expected.entries()){
        e.fire=0;
        if(n===4)e.hp=e.max*.49;
        g.enemyStep(e,1/60);
        assert.equal(draws,n,e.court.name);
        assert.equal(court.skillName(e),listed[i][0]);
        assert.equal(e.cast.name,listed[i][0]);
        assert.equal(e.openingMove,null);
        assert.equal(e.court.moves[i],listed[i]);
        assert.ok(g.hazards.length&&g.hazards.every(h=>h.fxSlot===i&&h.lead===.82));
        e.cast.time=e.cast.end;g.enemyStep(e,1/60);
        assert.equal(g.bossStage,null);
        g.hazards.length=0;
      }
    }
  }
});

test('shielding, entrance and stun do not consume a queued opener or draw new attacks',()=>{
  const {g,e}=encounter({rank:'boss',row:12});
  const opening=court.skillName(e);
  let draws=0;g.rng=()=>{draws++;return .9};
  e.fire=0;e.age=0;g.enemyStep(e,1/60);
  e.age=2;e.shield=true;g.enemyStep(e,1/60);
  e.shield=false;e.mimeStunUntil=g.clock+1;g.enemyStep(e,1/60);
  assert.equal(court.skillName(e),opening);
  assert.ok(!e.cast);
  e.mimeStunUntil=0;g.enemyStep(e,1/60);
  assert.equal(opening,'첫 기술 · '+e.cast.name);
  assert.equal(draws,0);
  court.interrupt(g,e);e.shield=true;
  for(let t=0;t<120;t++)g.enemyStep(e,1/60);
  assert.equal(draws,0);assert.equal(e.cast,null);assert.equal(g.bossStage,null);
  e.shield=false;e.fire=0;g.enemyStep(e,1/60);
  assert.equal(draws,1);assert.equal(e.cast.name,e.court.moves[2][0]);
});
