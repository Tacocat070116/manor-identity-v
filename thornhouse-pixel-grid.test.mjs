import {gameEntry} from './scripts/thornhouse-test-engine.mjs';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const folder=new URL('./dist/arcade/thornhouse/',import.meta.url);
const read=name=>readFileSync(new URL(name,folder),'utf8');

test('the responsive world fits at a whole physical zoom, including DPR changes and small screens',()=>{
  let width=349,height=325,notifyResize,notifyDensity;
  let immersive=false;
  const frame={};
  const getComputedStyle=()=>({width:width+'px',height:height+'px'});
  const world={width:512,height:360,parentElement:{parentElement:frame},hidden:true,after(){}};
  const sample={setAttribute(){},remove(){},getContext(){return {createImageData(){return {}}}}};
  const css={};
  const style={setProperty(name,value){css[name]=parseFloat(value)}};
  const window=new EventTarget();
  window.devicePixelRatio=1;
  window.matchMedia=()=>({addEventListener(type,fn){assert.equal(type,'change');notifyDensity=fn}});
  let events=0;
  window.addEventListener('thorn-pixel-pitch',()=>events++);
  const document={createElement:()=>sample,getElementById(id){assert.equal(id,'world');return world},documentElement:{style,classList:{contains:()=>immersive}}};
  const ResizeObserver=class {
    constructor(callback){notifyResize=callback}
    observe(element){assert.equal(element,frame)}
  };
  const fit=vm.runInNewContext(read('pixel-display.js')+'\nthornPixelFit',{document,window,Event,ResizeObserver,getComputedStyle});
  assert.equal(css['--field-width'],256);
  assert.equal(typeof world.presentPixels,'function');
  for(const [room,dpr,physical] of [[349,2,512],[349,3,1024],[698,1.25,512],[960,1,512],[960,2,1536],[203,1,171]]){
    const was=width;
    width=room;window.devicePixelRatio=dpr;
    if(was===width)notifyDensity();else notifyResize();
    assert.equal(typeof world.presentPixels==='function',physical<512);
    assert.equal(css['--field-width']*dpr,physical);
    assert.equal(css['--field-height']*dpr,physical===171?120:physical*360/512);
    assert.equal(css['--world-dot']*dpr,Math.max(1,physical/512));
    assert.ok(css['--field-width']<=room);
  }
  width=0;notifyResize();
  assert.equal(events,7);
  immersive=true;width=992;height=365;notifyResize();
  assert.equal(css['--field-width'],512);
  assert.equal(css['--field-height'],360);
  for(const [w,h,dpr,zoom] of [[512,320,2,1],[568,320,2,1],[667,375,2,2],[844,390,3,3],[1024,768,2,3],[1366,768,2,4],[1920,1080,1,3]]){
    width=w;height=h;window.devicePixelRatio=dpr;notifyResize();
    const right=css['--field-margin']+css['--field-width']+css['--field-gap']+css['--field-rail'];
    assert.equal(css['--field-width']*dpr,512*zoom);
    assert.equal(css['--field-height']*dpr,360*zoom);
    assert.ok(css['--field-margin']>=0&&css['--field-gap']>0);
    assert.ok(css['--field-rail']>=(w===512?30:56));
    assert.ok(right<=w&&css['--field-height']<=h);
    if(w===667){
      assert.ok(css['--field-rail']>=125);
      assert.ok(css['--field-margin']<=26&&w-right<=26);
    }
  }
  assert.deepEqual({...fit(52,52,45,44)},{width:26,height:26,repeat:1,stride:2});
  assert.deepEqual({...fit(40,40,130,120)},{width:120,height:120,repeat:3,stride:1});
  assert.deepEqual({...fit(580,350,700,425,true)},{width:1160,height:700,repeat:2,stride:1});
});

test('the playable field presents one complete native world on the responsive arena',()=>{
  const markup=gameEntry;
  assert.equal(markup.match(/<canvas\b/g).length,1);
  assert.match(markup,/<canvas id="world" width="512" height="360"/);
  const css=read('style.css');
  assert.match(css,/\.stage>canvas\{[^}]*width:100%;height:100%;[^}]*object-fit:contain/);
  assert.match(css,/img,canvas\{[^}]*image-rendering:pixelated/);
});

test('turning, shrinking and enlarging a sprite or a spark keeps an isolated dot on one world cell',()=>{
  // Capture the renderer's final bitmap before compositing. The test canvas only
  // copies RGBA data. The transform and pixel selection run in the game renderer.
  function canvas(width,height){
    const surface={width,height};
    let matrix={a:1,b:0,c:0,d:1,e:0,f:0};
    const ctx={
      canvas:surface,fillStyle:'#fff',getTransform:()=>matrix,
      setTransform(a,b,c,d,e,f){matrix={a,b,c,d,e,f}},
      createImageData(w,h){return {width:w,height:h,data:new Uint8ClampedArray(4*w*h)}},
      clearRect(){},
      getImageData(){return {data:surface.pixels}},
      putImageData(frame){surface.pixels=frame.data},
      drawImage(source,...args){
        surface.blit={source,args};
        const [sx,sy,sw,sh,dx,dy,dw,dh]=args;
        assert.equal(sw,dw);assert.equal(sh,dh);
        const data=new Uint32Array(surface.width*surface.height),src=new Uint32Array(source.pixels.buffer);
        for(let y=0;y<sh;y++)for(let x=0;x<sw;x++){
          if(sx+x>=0&&sx+x<source.width&&sy+y>=0&&sy+y<source.height){
            data[(dy+y)*surface.width+dx+x]=src[(sy+y)*source.width+sx+x];
          }
        }
        surface.pixels=new Uint8ClampedArray(data.buffer);
      },
      fillRect(x,y,w,h){surface.rect=[x,y,w,h]}
    };
    surface.getContext=()=>ctx;
    return surface;
  }
  const document={createElement:tag=>{assert.equal(tag,'canvas');return canvas(0,0)}};
  const api=vm.runInNewContext(read('native-pixels.js')+'\nThornPixels',{document});
  const field=canvas(48,48),ctx=api.context(field);
  const material=0xff333333,accent=0xffffeeee,sprite=canvas(7,7);
  sprite.pixels=new Uint8ClampedArray(new Uint32Array(49).fill(material).buffer);
  new Uint32Array(sprite.pixels.buffer)[24]=accent;
  api.freeze(sprite);
  for(const scale of [.65,1.3,2.1])for(const angle of [0,.26,.81,1.54]){
    const co=scale*Math.cos(angle),si=scale*Math.sin(angle);
    ctx.setTransform(co,si,-si,co,21.3,16.7);
    ctx.drawImage(sprite,0,0);
    const {source,args}=field.blit;
    const [, ,w,h,left,top]=args,rgba=new Uint32Array(source.pixels.buffer);
    const marks=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const ink=rgba[y*source.width+x];
      if(ink===accent)marks.push([left+x,top+y]);
      else assert.ok(ink===0||ink===material,'sprite colour must come from the source palette');
    }
    const want=[Math.floor(21.3+3.5*(co-si)),Math.floor(16.7+3.5*(si+co))];
    assert.deepEqual(marks,[want]);
    ctx.fillRect(3,3,1,1);
    assert.deepEqual(field.rect,[...want,1,1]);
  }
});
