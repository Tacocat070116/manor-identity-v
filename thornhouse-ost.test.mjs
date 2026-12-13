import assert from 'node:assert/strict';
import {resolveObjectURL} from 'node:buffer';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const read=file=>readFileSync(new URL('./dist/arcade/thornhouse/'+file,import.meta.url),'utf8');
const code=read('music-box.js');
const {Box,tracks}=vm.runInNewContext(code+'\n({Box:ThornMusicBox,tracks:FlorabyssTracks})');

test('each of the 21 garden zones and 39 boss identities selects its own score',()=>{
  const {court,garden}=loadThornhouse(read('florabyss-review.js')+'\n({court:ThornCourt,garden:Abyss})');
  const unique=new Set();
  const check=(floor,room,name)=>{
    const id=Box.trackFor(floor,room);
    assert.equal(tracks.find(track=>track.id===id)?.name,name);
    unique.add(id);
    return id;
  };
  for(const [floor,level] of garden.floors.entries()){
    for(const [gardenIndex,name] of level.names.entries()){
      check(floor,{type:'fight',gardenIndex},name);
    }
    for(const type of ['mini','mid','boss']){
      for(let index=-1;index<10;index++){
        const bossIdentity=court.identity(type,index,floor);
        const room={bossIdentity,type,gardenIndex:5};
        check(floor,room,bossIdentity.name);
        assert.equal(Box.trackFor(floor,{...room,clear:true}),'zone-'+floor+'-5');
      }
    }
  }
  assert.equal(unique.size,60);
  assert.equal(tracks.length,60);
  assert.equal(new Set(tracks.map(t=>t.melody.join('/'))).size,60);
  for(const track of tracks){
    assert.equal(track.melody.length,16);
    for(const bar of track.melody)assert.equal(bar.length,track.ticks);
  }
});

// Exercise the real player with an explicit audio clock and deferred worker replies.
function setup(){
  const jobs=[],timers=new Set(),module={exports:{}};
  class Worker{
    constructor(url){this.script=resolveObjectURL(url)}
    postMessage(score){this.score=score;jobs.push(this)}
    terminate(){this.terminated=true}
    reply(){this.onmessage({data:{l:new Float32Array(16),r:new Float32Array(16),rate:32000}})}
  }
  vm.runInNewContext(code,{
    Blob,URL,Worker,module,
    setTimeout(fn){timers.add(fn);return fn},
    clearTimeout(fn){timers.delete(fn)}
  });
  const ctx={
    state:'running',currentTime:0,destination:{},
    createBuffer(channels,n,rate){
      assert.equal(channels,2);assert.equal(rate,32000);
      return {duration:45,getChannelData(){return new Float32Array(n)}};
    },
    createBufferSource(){
      return {context:ctx,connect(){},disconnect(){},start(t,offset){this.startOffset=offset},stop(t){this.until=t}};
    },
    createGain(){
      const gain={
        points:[],cancelScheduledValues(){this.points=[]},
        setValueAtTime(value,time){this.points.push({value,time})},
        linearRampToValueAtTime(value,time){this.points.push({value,time})},
        setTargetAtTime(value){this.value=value}
      };
      return {context:ctx,connect(){},disconnect(){},gain};
    }
  };
  return {ctx,jobs,timers,box:new module.exports()};
}

test('the generated worker script renders a complete stereo loop without external requests',async()=>{
  const {ctx,jobs,box}=setup();
  box.sync(ctx,true,'zone-0-0');
  const job=jobs[0], source=await job.script.text();
  const worker=vm.runInThisContext('(function(self){'+source+';return self})');
  let result;
  worker({postMessage(data){result=data}}).onmessage({data:job.score});
  const {l,r,rate}=result;
  assert.equal(rate,32000);
  assert.equal(l.length,Math.round(rate*52.0481875));
  assert.equal(l.length,r.length);
  let peak=0,stereo=0;
  for(let i=0;i<l.length;i++){
    peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
    stereo+=Math.abs(l[i]-r[i]);
  }
  assert.ok(peak>.5&&peak<.6);
  assert.ok(stereo/l.length>.005);
  box.reset();
});

test('the old loop survives rendering, crossfades for 500 ms and resumes at its original position',()=>{
  const {ctx,jobs,box}=setup();
  const zone='zone-1-2',boss='boss-4';
  box.sync(ctx,true,zone);
  jobs[0].reply();
  const first=box.voice;
  assert.equal(first.source.loop,true);
  ctx.currentTime=12;
  box.sync(ctx,true,zone);
  assert.equal(box.voice,first);
  box.sync(ctx,true,boss);
  assert.equal(box.voice,first);
  assert.equal(first.source.until,undefined);
  ctx.currentTime=13;
  jobs[1].reply();
  assert.equal(box.voice.key,boss);
  assert.equal(first.source.until,13.5);
  const a=first.gain.gain.points,b=box.voice.gain.gain.points;
  assert.deepEqual([a[0].value,b[0].value,a[0].time],[1,0,13]);
  assert.deepEqual([a.at(-1).value,b.at(-1).value,b.at(-1).time],[0,1,13.5]);
  assert.equal(a.length,b.length);
  for(let i=0;i<a.length;i++){
    assert.equal(a[i].time,b[i].time);
    assert.ok(Math.abs(a[i].value**2+b[i].value**2-1)<1e-6);
  }
  box.setVolume(63);
  assert.equal(box.master.gain.value,.63);
  assert.equal(box.voice.gain.gain.points,b);
  ctx.currentTime=16;
  box.sync(ctx,true,zone);
  assert.equal(box.voice.source.startOffset,13);
  assert.equal(jobs.length,2);
  ctx.currentTime=17;
  box.sync(ctx,false,zone);
  assert.equal(box.voice,null);
  box.sync(ctx,true,zone);
  assert.equal(box.voice.source.startOffset,14);
  box.reset();
  assert.equal(box.saved.size,0);
  assert.equal(box.voice,null);
});

test('fast travel, muting and leaving a run cancel pending renders and queued transitions',()=>{
  const {ctx,jobs,timers,box}=setup();
  box.sync(ctx,true,'zone-0-1');
  box.sync(ctx,true,'zone-0-2');
  assert.ok(jobs[0].terminated);
  jobs[0].reply();
  assert.equal(box.voice,null);
  jobs[1].reply();
  assert.equal(box.voice.key,'zone-0-2');
  ctx.currentTime=.2;
  box.sync(ctx,true,'mid-1');
  jobs[2].reply();
  assert.equal(timers.size,1);
  box.sync(ctx,true,'mini-4');
  assert.equal(timers.size,0);
  box.sync(ctx,false,'mini-4');
  assert.ok(jobs[3].terminated);
  jobs[3].reply();
  assert.equal(box.voice,null);
  box.sync(ctx,true,'boss-4');
  box.reset();
  jobs[4].reply();
  assert.equal(box.voice,null);
  assert.equal(box.track,null);
  assert.equal(box.error,false);
});
