import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {ThornGame,ThornCourt}=loadThornhouse('({ThornGame,ThornCourt})');
const {W,H}=ThornGame;

test('court casts can reach the expanded room without losing their wall margins',()=>{
  assert.deepEqual([W,H],[512,360]);
  const game={floor:0,hazards:[],player:{x:W-21,y:H-27}};
  const boss={court:ThornCourt.identity('boss',0,0),x:W/2,y:H/2,id:1,hp:1,max:1,side:1};
  const cast=ThornCourt.createCast(game,boss,['bounds',a=>{
    a.shot(a.px,a.py,0,40,.8);
    a.glide(W,H,1,.4);
    a.lift(W,H,1.5);
  }]);
  const [shot,glide]=cast.events;
  assert.deepEqual([shot.x,shot.y],[game.player.x,game.player.y]);
  assert.deepEqual([glide.x,glide.y],[W-19,H-22]);
  assert.deepEqual([game.hazards[0].x,game.hazards[0].y],[W-60,H-56]);
});

test('boss rays retain visible impact pixels within their hitboxes in both new strips',()=>{
  class Path2D {
    rows=[];
    rect(x,y,w,h){this.rows.push({x,y,w,h})}
  }
  const script=readFileSync(new URL('./dist/arcade/thornhouse/boss-effects.js',import.meta.url),'utf8');
  const effects=vm.runInNewContext(script+'\nThornBossEffects',{ThornGame,ThornCourt,Path2D});
  const id={review:{rank:'boss',index:8}};
  for(const [x,y,x2,y2] of [[W-60,H-27,W+50,H-27],[W-23,H-85,W-23,H+50]]){
    const hit={shape:'stroke',x,y,x2,y2,width:14,wait:0,duration:.6,live:.6,fxSlot:2};
    const pixels=[];
    const c={save(){},restore(){},clip(){},fillRect(x,y){pixels.push({x,y})}};
    effects.area(c,hit,id,true);
    assert.ok(pixels.some(p=>p.x>=W-28&&p.y>=H-30&&p.x<W&&p.y<H&&ThornCourt.touches(hit,p,0)));
    const path=effects.footprint(hit);
    assert.ok(path.rows.length>0&&path.rows.every(r=>r.x>=0&&r.y>=0&&r.x+r.w<=W&&r.y+r.h<=H));
  }
});
