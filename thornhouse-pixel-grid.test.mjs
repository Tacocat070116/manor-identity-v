import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const folder=new URL('./dist/arcade/thornhouse/',import.meta.url);
const read=name=>readFileSync(new URL(name,folder),'utf8');

test('arena resize publishes the exact art pitch at every width without changing the native canvas',()=>{
  let width=349,notifyResize;
  const stage={getBoundingClientRect:()=>({width})};
  const world=Object.freeze({width:480,height:300,parentElement:stage});
  const values=[];
  const style={setProperty(name,value){
    assert.equal(name,'--world-dot');
    values.push(value);
  }};
  const window=new EventTarget();
  let events=0;
  window.addEventListener('thorn-pixel-pitch',()=>events++);
  const document={getElementById(id){assert.equal(id,'world');return world},documentElement:{style}};
  const ResizeObserver=class {
    constructor(callback){notifyResize=callback}
    observe(element){assert.equal(element,stage)}
  };
  vm.runInNewContext(read('pixel-display.js'),{document,window,Event,ResizeObserver});
  assert.equal(values[0],349/480+'px');
  for(width of [349,0,364,698,960,293.75,349])notifyResize();
  assert.deepEqual(values,[349,364,698,960,293.75,349].map(w=>w/480+'px'));
  assert.equal(events,values.length);
});

test('the playable field presents one complete native world on the responsive arena',()=>{
  const markup=read('index.html');
  assert.equal(markup.match(/<canvas\b/g).length,1);
  assert.match(markup,/<canvas id="world" width="480" height="300"/);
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
