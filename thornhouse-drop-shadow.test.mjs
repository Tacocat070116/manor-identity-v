import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

test('queued pickup shadows retain their own silhouettes through actor movement and collection',()=>{
  // A deferred compositor holds the source canvas until the whole frame is ready.
  // Record those references, which an immediate pixel copy would fail to exercise.
  function context(canvas){
    return {
      canvas,save(){},restore(){},translate(){},scale(){},clearRect(){this.image=null},
      drawImage(image){this.image=image},
      createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(w*h*4)}},
      getImageData(x,y,w,h){
        const pixels=this.createImageData(w,h);
        if(!this.image)return pixels;
        const k=Math.floor(w/2),m=Math.floor(h/2);
        pixels.data[(m*w+k)*4+3]=255;
        pixels.data[((m+1)*w+k)*4+3]=255;
        return pixels;
      },
      putImageData(pixels){canvas.revision=(canvas.revision||0)+1;canvas.pixels=pixels.data.slice()}
    };
  }
  class Image {
    width=16;naturalWidth=16;complete=true;
  }
  const code=readFileSync(new URL('./dist/arcade/thornhouse/scene.js',import.meta.url),'utf8');
  const shadow=vm.runInNewContext(code.replace('return {Painter,artUrl};','return {groundShadows};')+'\nThornScene.groundShadows',{
    document:{createElement:()=>({})},ThornPixels:{context},Image,
    ThornGame:{W:480,H:300},ThornDungeon:{},ThornDovlinEffects:{pose:()=>null},
    ThornMercenary:{signalRemaining:()=>0}
  });
  const kinds=['coin','heart','shard','well','relic'];
  const game={room:{drops:kinds.map((kind,i)=>({kind,x:30+i*55,y:140}))},
    player:{x:300,y:90,face:1},character:'mime',clock:1,beds:[],enemies:[],images:[],defeatMarks:[],inventory:{}};
  const queued=[];
  const out={drawImage(source){queued.push(source)}};
  shadow(out,game,0,null);
  const pickups=queued.slice(0,-1),actor=queued.at(-1);
  assert.equal(queued.length,kinds.length+1);
  assert.equal(new Set(queued).size,queued.length);
  assert.ok(pickups.every(source=>source.revision===1&&source.pixels.some(v=>v>0)));
  for(let i=0;i<8;i++){
    game.clock+=.17;game.player.x+=3;queued.length=0;
    shadow(out,game,i,null);
    pickups.forEach((source,j)=>{assert.equal(queued[j],source);assert.equal(source.revision,1)});
    assert.equal(queued.at(-1),actor);
  }
  game.room.drops.length=0;queued.length=0;
  shadow(out,game,0,null);
  assert.deepEqual(queued,[actor]);
});
