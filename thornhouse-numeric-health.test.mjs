import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const {Run,points,smith}=loadCombatHarness('({ Run:ThornGame.Run, points:ThornHealth.points, smith:ThornSmith })');

test('numeric HP keeps actual damage, medicine, maximum health and overheal ratios',()=>{
  const game=new Run(914);
  game.start();
  game.phase='play';
  const p=game.player;
  assert.equal(p.hp,4);assert.equal(p.max,4);
  assert.equal(points(p.hp),100);
  assert.equal(points(p.max),100);
  p.invul=0;
  game.hurt('hazard',{x:p.x,y:p.y},.75);
  assert.equal(points(p.hp),81.25);
  assert.equal(points(p.hp)/points(p.max),p.hp/p.max);
  const potion=smith.potion(game);
  assert.equal(points(potion.after-potion.before),18.75);
  game.room.clear=true;
  game.room.smith={x:p.x,y:p.y};
  game.phase='smith';
  game.coins=100;
  assert.ok(smith.buyPotion(game,potion.before));
  assert.equal(points(p.hp),100);
  assert.equal(smith.buyPotion(game,p.hp),false);
  assert.ok(smith.buy(game,'stat','health',0));
  assert.equal(p.max,5);assert.equal(points(p.max),125);
  assert.equal(p.hp,p.max);
  assert.equal(points(0),0);
  assert.equal(points(.1+.2),7.5);
});

test('mint field meter animates only the remaining HP and returns to the same pixels after eight seconds',()=>{
  const ctx={
    createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
    putImageData(frame,x,y){
      assert.deepEqual([x,y,frame.data.length],[7,12,158*4*4]);
      this.fill=frame.data.slice();
    },
    clearRect(){this.digits=[]},
    fillRect(x,y,w,h){
      if(this.fillStyle==='#fff1d6')this.digits.push([x,y,w,h]);
    }
  };
  const canvas={setAttribute(){},getContext:()=>ctx};
  const {env,health}=loadCombatHarness('({env:globalThis,health:ThornHealth})');
  env.document={createElement:()=>canvas};
  const draw=health.fieldMeter({append(node){assert.equal(node,canvas)}});
  assert.deepEqual([canvas.width,canvas.height],[172,18]);
  const filled=row=>[...row.slice(158*4,158*8)].filter((v,i)=>i%4===1&&v>95).length;
  draw(74,100,0);
  const start=ctx.fill,digits=ctx.digits;
  assert.ok(digits.length>0&&digits.every(([x,y])=>x>=0&&x<172&&y>=1&&y<=9));
  assert.equal(filled(start),117);
  draw(74,100,4);
  assert.equal(ctx.digits,digits);
  assert.ok(start[5]>ctx.fill[5]);
  assert.ok(start[4*116+1]<ctx.fill[4*116+1]);
  for(let y=0;y<4;y++){
    const from=4*(y*158+117),until=4*(y+1)*158;
    assert.deepEqual(ctx.fill.slice(from,until),start.slice(from,until));
  }
  draw(74,100,8);
  assert.deepEqual(ctx.fill,start);
  for(const [value,max,count] of [[131.25,150,138],[81.25,100,128],[1,100,2],[0,100,0],[150,150,158]]){
    draw(value,max,8);
    assert.equal(filled(ctx.fill),count);
    assert.ok(ctx.digits.length>0);
  }
});
