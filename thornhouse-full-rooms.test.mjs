import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness as loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,dungeon}=loadThornhouse('({Run:ThornGame.Run,dungeon:ThornDungeon})');
const {W,H,FLOORS,DIRS}=dungeon;
const entry=[[W/2,48],[W-41,H/2],[W/2,H-48],[41,H/2]];

function walkTo(g,x,y){
  for(const [dx,dy] of [[x-g.player.x,0],[0,y-g.player.y]])
    for(let n=0;n<Math.abs(dx)+Math.abs(dy);n++)g.move(g.player,Math.sign(dx),Math.sign(dy),6);
  assert.deepEqual([g.player.x,g.player.y],[x,y]);
}

test('512×360 rooms retain every exit, counter and stair across the three floors',()=>{
  assert.deepEqual([W,H],[512,360]);
  for(const seed of [7,503,9012]){
    const g=new Run(seed);
    g.start();
    g.phase='play';
    for(let level=0;level<FLOORS.length;level++){
      assert.equal(g.floor,level);
      const start=g.roomId;
      assert.deepEqual([g.player.x,g.player.y],[W/2,H/2]);
      // Clear each encounter without simulating combat, including the final branch.
      for(const room of g.rooms){
        g.enter(room.id);
        room.clear=true;
        g.countClearedRoom(room);
      }
      const depths=dungeon.distances(g.rooms,start);
      assert.equal(g.rooms.filter(r=>r.jar).length,2+level);
      assert.equal(g.rooms.filter(r=>r.smith).length,1);
      for(const room of g.rooms){
        assert.ok(depths[room.id]>=0);
        assert.equal(room.depth,depths[room.id]);
        for(const [key,to] of Object.entries(room.doors)){
          const side=Number(key),opposite=(side+2)%4;
          g.enter(room.id,side);
          const {x,y}=DIRS[side];
          for(let n=0;n<26;n++)g.move(g.player,x,y,6);
          assert.ok(g.checkDoors({x,y}));
          assert.equal(g.roomId,to);
          assert.equal(g.room.doors[opposite],room.id);
          assert.deepEqual([g.player.x,g.player.y],entry[opposite]);
        }
        const station=room.jar||room.smith;
        if(!station)continue;
        const left=station.x<W/2;
        assert.equal(left?station.x:W-station.x,room.jar?43:40);
        if(room.jar)assert.equal(Math.abs(station.y-H/2),58);
        const half=room.jar?16:22,above=room.jar?20:32,below=room.jar?12:2;
        for(const p of room.props)
          assert.ok(p.x+p.w<=station.x-half||p.x>=station.x+half||
            p.y+p.h<=station.y-above||p.y>=station.y+below);
        // Reach the counter along the outer aisle from an actual room entrance.
        const first=Number(Object.keys(room.doors)[0]);
        g.enter(room.id,first);
        walkTo(g,g.player.x,first===2?H-32:32);
        walkTo(g,station.x,station.y);
        assert.ok(g.tool());
        assert.equal(g.phase,room.jar?'shop':'smith');
        g.phase='play';
      }
      if(level<FLOORS.length-1){
        g.enter(g.rooms.find(r=>r.type==='boss').id);
        g.stairArmed=true;
        assert.ok(g.checkDoors({x:0,y:0}));
        assert.ok(g.descend());
      }
    }
  }
});
