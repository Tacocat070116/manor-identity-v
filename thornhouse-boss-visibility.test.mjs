import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness as loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Dungeon, Run, Court, Foes} = loadThornhouse(
  '({Dungeon:ThornDungeon,Run:ThornGame.Run,Court:ThornCourt,Foes:ThornFoes})'
);

test('each floor connects its 25th ordinary room directly to the guardian', () => {
  assert.equal(Dungeon.NORMAL_ROOM_LIMIT,25);
  for(let seed=1;seed<=24;seed++){
    const game=new Run(seed);game.start();
    for(let floor=0;floor<3;floor++){
      game.floor=floor;game.makeFloor();
      const map=game.branchPlan;
      const ordinary=map.rooms.filter(r=>!Dungeon.isBossRoom(r));
      assert.equal(ordinary.length,25);
      assert.equal(map.rooms.filter(Dungeon.isBossRoom).length,3);
      // Explore only through open doors. Reverse sibling order across seeds.
      const seen=new Set();
      function visit(id){
        if(seen.has(id)||id===map.guardian.id)return;
        seen.add(id);game.enter(id);game.room.clear=true;game.countClearedRoom(game.room);
        const count=game.floorRoomCount;
        game.countClearedRoom(game.room);assert.equal(game.floorRoomCount,count);
        if(count<=23)assert.equal(Object.keys(map.guardian.doors).length,0);
        const next=Object.values(game.room.doors);
        for(const child of seed%2?next:next.reverse())visit(child);
      }
      visit(map.start);
      assert.equal(game.floorRoomCount,25);
      assert.ok(Object.values(map.approach.doors).includes(map.guardian.id));
      assert.ok(Dungeon.distances(map.rooms,map.start).every(d=>d>=0));
    }
  }
});

test('all 39 boss identities expose skill names for their casts and follow-ups', () => {
  const all=new Set(),game=new Run(59);
  for(const rank of ['mini','mid','boss']){
    for(const [index,floor] of [...Array.from({length:10},(_,i)=>[i,1]),[-1,0],[-1,1],[-1,2]]){
      const id=Court.identity(rank,index,floor);all.add(id.name);game.floor=floor;
      const e={x:152,y:120,hp:30,max:60,id:7,side:1,court:id,profile:id.profile};
      for(const move of id.moves){
        game.hazards=[];e.cast=Court.createCast(game,e,move);
        assert.equal(Court.skillName(e),move[0]);
        assert.ok(e.cast.events.length+game.hazards.length>0);
      }
      e.cast=null;assert.equal(Court.skillName(e),'');
      if(index===-1&&id.profile)for(const action of id.profile.moves){
        Object.assign(e,{action,wind:.2});assert.equal(Court.skillName(e),Foes.labels[action]);
      }
    }
  }
  assert.equal(all.size,39);
  assert.equal(Court.skillName({action:'burst',repeat:1,profile:{}}),'세 번 연사');
  assert.equal(Court.skillName({action:'lattice',wind:.1}),'뿌리 격자');
});
