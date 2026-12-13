import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const read=name=>readFileSync(new URL('./dist/arcade/thornhouse/'+name+'.js',import.meta.url),'utf8');
const scripts=['boss-stage','motion-mini','motion-mid','motion-main','boss-motion','florabyss-art','florabyss-review','encore-art','dovlin-effects'];
const {env,Run,court,motion,scene,foes}=loadThornhouse(scripts.map(read).join('\n')+`
  (function(){class Image {}
  const ThornPixels={context:canvas=>canvas.getContext('2d')};
  ${read('scene').replace('return {Painter,artUrl};','return {enemyBody,celShadow,mobFrame,healthBar};')}
  return ({env:globalThis,Run:ThornGame.Run,court:ThornCourt,motion:ThornBossMotion,scene:ThornScene,foes:ThornFoes})})();
`);

// Capture native pixels from the sprite decoder and the shadow projector.
env.atob=atob;
env.document={createElement(){
  const canvas={getContext:()=>ctx};
  const ctx={canvas,
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData:({data})=>{canvas.data=data},
    getImageData:()=>({data:canvas.data}),
    drawImage(image){canvas.source=image},
    fillRect(){canvas.ink=this.fillStyle}
  };
  return canvas;
}};
function draw(g,e,still){
  const calls=[];
  scene.enemyBody({save(){},restore(){},drawImage(...args){calls.push(args)}},e,g,g.clock,still);
  return calls;
}

test('39 current bosses cast visible shadows and flash red on the exact idle, windup and impact pixels',()=>{
  for(const rank of ['mini','mid','boss'])for(let row=0;row<13;row++){
    const g=new Run(53);g.start();g.phase='play';
    const id=court.identity(rank,row<10?row:-1,row<10?0:row-10);
    const e=g.spawn(rank,210.4,180.7,id.profile);e.court=id;e.age=2;e.r=Math.round(id.design.size*.24);
    for(let frame=0;frame<3;frame++){
      e.cast=frame?{time:.25,beats:[.7],pulses:frame===2?[[.2,.4]]:[]}:null;
      assert.ok(g.damage(e,.1)>0);
      const pose=motion.sample(e,g.clock);
      assert.equal(pose.frame,frame,id.name);
      const [normal,hurt]=draw(g,e,false);
      assert.ok(hurt,id.name);
      assert.deepEqual(normal.slice(1),hurt.slice(1));
      const [sprite,x,y]=normal,mask=hurt[0];
      assert.equal(mask.footRow,sprite.footRow);
      const calls=[];
      scene.celShadow({drawImage(...args){calls.push(args)}},motion.modelFrame(pose),true);
      const [[shadow,left,top]]=calls;
      assert.equal(left,x);
      assert.equal(top,y-2);
      let exposed=0;
      for(let i=0;i<shadow.data.length;i+=4){
        const col=i/4%shadow.width,row=Math.floor(i/4/shadow.width)-2;
        const inside=col<sprite.width&&row>=0&&row<sprite.height;
        const alpha=inside?sprite.data[(row*sprite.width+col)*4+3]:0;
        if(!alpha&&shadow.data[i+3]>70)exposed++;
      }
      assert.ok(exposed>=100,id.name+' shadow visible outside the body');
      for(let i=0;i<sprite.data.length;i+=4){
        assert.equal(mask.data[i+3],sprite.data[i+3],id.name);
        if(mask.data[i+3])assert.deepEqual([...mask.data.subarray(i,i+3)],[255,73,76]);
      }
      e.flash=0;
      assert.equal(draw(g,e,true).length,1);
    }
  }
});

test('all 60 normal enemies flash through mime ink and retain their fatal hit cel until the mark fades',()=>{
  const g=new Run(53);g.start();g.phase='play';g.clock=1.4;
  for(const profile of foes.species){
    const e=g.spawn('mob',148,134,profile);e.age=2;e.stepping=true;
    for(const source of ['plaster','umbrella','seed']){
      assert.ok(g.damage(e,.1,false,0,source)>0);
      for(const still of [true,false]){
        const [body,red]=draw(g,e,still);
        assert.equal(red[0].ink,'#ff494c',profile.name);
        assert.equal(red[0].source,body[0]);
        assert.deepEqual(red.slice(1),body.slice(1));
      }
    }
    const live=scene.mobFrame(e,g.clock,false);
    g.damage(e,10000);
    const {mob}=g.defeatMarks.at(-1);
    assert.deepEqual(scene.mobFrame(mob,mob.at,false),live);
  }
});

test('field HP bars omit armor on both sides while bartender status markers still appear',()=>{
  const game={inventory:{},clock:1,dovlin:{heat:new Map()}};
  for(const type of ['mob','bud','mini','mid','boss'])for(const x of [8,256,504]){
    const e={type,x,y:130,r:7,armor:17,hp:5,barHp:8,max:10};
    const rects=[];
    const c={save(){},restore(){},fillRect(x,y,w,h){rects.push({x,y,w,h,ink:this.fillStyle})}};
    scene.healthBar(c,e,game);
    const bounds=rects[0],width=type==='boss'?43:['mini','mid'].includes(type)?34:21;
    assert.equal(bounds.w,width+2);
    assert.ok(rects.every(r=>r.x>=bounds.x&&r.x+r.w<=bounds.x+bounds.w&&
      r.y>=bounds.y&&r.y+r.h<=bounds.y+bounds.h),type);
    assert.equal(rects.find(r=>r.ink==='#ed7955').w,Math.ceil(width*.5));
    assert.equal(rects.find(r=>r.ink==='#ffd9a0').w,Math.ceil(width*.8));
    game.inventory.dovlin=1;e.tipsyUntil=2;rects.length=0;
    scene.healthBar(c,e,game);
    assert.ok(rects.some(r=>r.ink==='#976e94'),type);
    delete game.inventory.dovlin;
  }
});
