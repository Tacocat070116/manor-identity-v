import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import {loadCombatHarness as loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

// The Node entry must be usable without a document or a previously loaded browser global.
function loadModule(file,env={}){
  const module={};
  const source=readFileSync(new URL('./dist/arcade/thornhouse/'+file,import.meta.url),'utf8');
  vm.runInNewContext(source,{module,...env},{filename:file});
  return module.exports;
}
const garden=loadModule('garden.js');
const dungeon=loadModule('dungeon.js',{require(file){
  assert.equal(file,'./garden.js');
  return garden;
}});

test('each seeded floor uses all seven zones in contiguous groups, including the late guardian route',()=>{
  const names=new Set();
  for(let floor=0;floor<3;floor++){
    const orders=new Set();
    for(const seed of [0,7,503,0xffffffff]){
      const map=dungeon.newFloor(seed,floor);
      const rooms=map.rooms.filter(r=>r.x!=null);
      assert.equal(rooms.length,26);
      orders.add(rooms.map(r=>r.gardenIndex).join(''));
      for(let index=0;index<7;index++){
        const zone=rooms.filter(r=>r.gardenIndex===index);
        assert.ok(zone.length>=2);
        const name=garden.floors[floor].names[index].replace(/ 묘역$/,'')+' 구역';
        names.add(name);
        const seen=new Set([zone[0]]);
        for(const room of seen){
          assert.equal(room.zoneName,name);
          for(const id of Object.values(room.doors)){
            if(map.rooms[id].gardenIndex===index)seen.add(map.rooms[id]);
          }
        }
        assert.equal(seen.size,zone.length);
      }
      // Any of the 26 placed rooms may be the last one explored.
      for(const room of rooms){
        const from={...room,doors:{...room.doors}};
        const approach={...map.approach,doors:{}},guardian={...map.guardian,doors:{}};
        dungeon.finishBranch({...map,approach,guardian},from);
        const [d,e]=map.exits[from.id];
        assert.equal(from.doors[d],approach.id);
        assert.equal(approach.doors[e],guardian.id);
        for(const r of [approach,guardian]){
          assert.equal(r.zoneName,from.zoneName);
          assert.equal(r.gardenIndex,from.gardenIndex);
        }
      }
    }
    assert.ok(orders.size>1);
  }
  assert.equal(names.size,21);
});

test('each floor rotates its full prop pool without swapping breakable and solid cover',()=>{
  assert.equal(garden.list.length,50);
  const seen=new Set();
  for(let floor=0;floor<3;floor++){
    const map=dungeon.newFloor(503,floor);
    const missing=new Set(garden.groups[floor].flat());
    for(const room of map.rooms.slice(0,26).reverse()){
      const props=dungeon.furnish(room,floor);
      if(room.hoard)assert.equal(props.filter(p=>p.content==='relic').length,1);
      for(const p of props){
        const art=garden.list[p.artId];
        assert.equal(art.floor,floor);
        assert.equal(p.artId<25,Number.isFinite(p.hp));
        assert.equal(p.artId>=25,p.kind==='stone');
        assert.deepEqual([p.w,p.h],[art.w,art.h]);
        missing.delete(p.artId);
        seen.add(p.artId);
      }
    }
    assert.equal(missing.size,0);
  }
  assert.equal(seen.size,50);
});

test('the browser entry and Node generate identical art, retained when a player revisits',()=>{
  const {Run,Abyss}=loadThornhouse('({Run:ThornGame.Run,Abyss})');
  const game=new Run(503);
  game.start();
  const map=dungeon.newFloor(game.floorSeeds[0],0);
  const art=r=>[r.gardenIndex,r.zoneName,r.gardenArt];
  assert.deepEqual(structuredClone(game.rooms.map(art)),structuredClone(map.rooms.map(art)));
  const {room,beds}=game;
  assert.equal(Abyss.index(game),room.gardenIndex);
  assert.ok(beds.length>0);
  assert.deepEqual(beds.map(b=>b.artId),room.gardenArt);
  game.enter(Object.values(room.doors)[0]);
  game.enter(room.id);
  assert.equal(game.beds,beds);
});

test('all nine native door markings are distinct in both open and closed states on every floor',()=>{
  const art=loadModule('garden.js',{document:{createElement(){
    const marks=[];
    const ctx={save(){},restore(){},scale(){},translate(){},
      fillRect(x,y,w,h){marks.push([x,y,w,h,this.fillStyle])}};
    return {getContext:()=>ctx,marks};
  }}});
  const types=['fight','mini','mid','boss','start','store','rest','vault','smith'];
  for(let floor=0;floor<3;floor++){
    const marks=new Set();
    for(const type of types)for(const open of [false,true]){
      const door=art.door(floor,type,open,0);
      assert.deepEqual([door.width,door.height],[80,32]);
      assert.ok(door.marks.length);
      marks.add(JSON.stringify(door.marks));
    }
    assert.equal(marks.size,types.length*2);
  }
});

test('south gates draw their lock or crest only on the door in all 21 zones',()=>{
  function surface(){
    const marks=[];
    const ctx={save(){},restore(){},scale(){},translate(){},rotate(){},
      drawImage(...args){marks.push(args)},fillRect(...args){marks.push(args)}};
    return {marks,getContext:()=>ctx};
  }
  const art=loadModule('garden.js',{document:{createElement:surface}});
  // Exercise the scene compositor, where the duplicate floor seal used to be drawn.
  const src=readFileSync(new URL('./dist/arcade/thornhouse/scene.js',import.meta.url),'utf8');
  const gate=vm.runInNewContext(src.replace('return {Painter,artUrl};','return {gate};')+'\nThornScene.gate',{
    Abyss:art,Image:class {},ThornGame:{W:512,H:360},ThornDungeon:{}
  });
  const types=['fight','mini','mid','boss','start','store','rest','vault','smith'];
  for(let floor=0;floor<3;floor++)for(let gardenIndex=0;gardenIndex<7;gardenIndex++){
    for(const type of types)for(const open of [false,true]){
      const field=surface(),destination=type==='smith'?{type:'fight',smith:{}}:{type};
      gate(field.getContext(),2,open,false,0,destination,false,{gardenIndex},floor);
      assert.equal(field.marks.length,1,`floor ${floor}, zone ${gardenIndex}, ${type}, open ${open}`);
      const [image,x,y]=field.marks[0];
      assert.equal(image,art.door(floor,type,open,0,gardenIndex));
      assert.deepEqual([x,y],[-40,0]);
    }
  }
});
