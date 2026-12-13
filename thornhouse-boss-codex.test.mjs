import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCombatHarness as loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
const source=['reward-guide.js','item-codex.js','boss-codex.js']
  .map(file=>readFileSync(new URL(file,base),'utf8')).join('\n');
const {guide,items,Run,court}=loadThornhouse(source+'\n({guide:ThornBossCodex,items:ThornCodex,Run:ThornGame.Run,court:ThornCourt})');
const catalog=guide.entries();
const shield='뿌리 묘지 · 보호막';

test('all boss records match their playable encounters, floor health, move names and portraits',()=>{
  assert.equal(new Set(catalog.map(e=>e.id)).size,39);
  assert.equal(new Set(catalog.map(e=>e.name)).size,39);
  const g=new Run(31);
  g.start();
  for(const rank of Object.keys(guide.groups)){
    const group=catalog.filter(e=>e.group===rank);
    assert.equal(group.length,13);
    for(let floor=0;floor<guide.floors.length;floor++){
      g.floor=floor;
      const available=group.filter(e=>e.levels.includes(floor));
      assert.equal(available.length,11);
      for(let i=-1;i<10;i++){
        const who=court.identity(rank,i,floor);
        const entry=available.find(e=>e.name===who.name);
        assert.ok(entry?.effect.trim(),who.name);
        const enemy=g.spawn(rank,150,120,who.profile);
        const armor=entry.rows.find(([label])=>label==='방어력')[1];
        const defense=entry.levels.length===1?String(enemy.armor):guide.floors[floor].split(' · ')[1]+' '+enemy.armor;
        assert.ok(armor.split(' / ').includes(defense),entry.name);
        const hp=entry.rows.find(([label])=>label.includes('체력'))[1];
        const expected=entry.levels.length===1?String(enemy.max):guide.floors[floor].split(' · ')[1]+' '+enemy.max;
        assert.ok(hp.split(' / ').includes(expected),entry.name);
        const moves=new Map(entry.sections);
        for(const [name] of who.moves)assert.ok(moves.get(name)?.trim(),name);
        for(const [name,detail] of moves)assert.ok(name&&detail?.trim(),entry.name);
        assert.equal(moves.has(shield),rank==='boss'&&entry.levels.includes(2));
        assert.equal(moves.has('뿌리 격자'),who.name==='온실의 심장');
        const {sheet,cols,rows,x,y}=entry.portrait;
        const image=readFileSync(new URL('art/'+sheet+'.png',base));
        assert.equal(image.readUInt32BE(16)/cols,image.readUInt32BE(20)/rows);
        assert.ok(x>=0&&x<cols&&y>=0&&y<rows);
      }
    }
  }
});

test('boss search supports rank and pattern with spacing, and active encounter lookup ignores dead bosses and buds',()=>{
  assert.deepEqual(Array.from(items.matches(catalog,'boss','쌍성 의 공 전',guide.groups),e=>e.name),['천구고래']);
  assert.equal(items.matches(catalog,'mini','쌍성의 공전',guide.groups).length,0);
  assert.equal(items.matches(catalog,'','중간 보스',guide.groups).length,13);
  const g=new Run(24);
  assert.equal(guide.current(g),null);
  g.start();g.phase='play';
  const room=g.rooms.find(room=>room.type==='mini');
  g.enter(room.id);
  const enemy=g.enemies.find(e=>e.court);
  const before=JSON.stringify([g.clock,g.enemies,g.player]);
  assert.equal(catalog.find(e=>e.id===guide.current(g)).name,enemy.court.name);
  assert.equal(JSON.stringify([g.clock,g.enemies,g.player]),before);
  enemy.hp=0;
  g.spawn('bud',50,50);
  assert.equal(guide.current(g),null);
});
