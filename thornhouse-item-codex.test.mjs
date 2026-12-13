import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCombatHarness, loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
const read=name=>readFileSync(new URL(name,base),'utf8');
const code=read('reward-guide.js')+'\n'+read('item-codex.js')+'\n';
const {codex,game,relics,market,books,junk,fusions}=loadCombatHarness(code+`({
    codex:ThornCodex,game:new ThornGame.Run(47),relics:ThornGame.RELICS,market:ThornMarket.catalog,
    books:ThornBooks.catalog,junk:ThornTrinkets.catalog,
    fusions:ThornGrafts.active(Object.fromEntries(Object.keys(ThornGame.RELICS).map(id=>[id,1])))
  })`);
const all=codex.entries(game),byId=new Map(all.map(e=>[e.id,e]));
const row=(id,label)=>byId.get(id).rows.find(([key])=>key===label)?.[1];

test('all entries can be inspected with an empty roster without starting a run',()=>{
  const titleCatalog=loadThornhouse(code+'ThornCodex.entries(new ThornGame.Run(47))');
  assert.deepEqual(JSON.parse(JSON.stringify(titleCatalog)),JSON.parse(JSON.stringify(all)));
  assert.deepEqual(new Set(Object.keys(codex.groups)),new Set(all.map(e=>e.group)));
});

test('codex covers the playable catalogs and each craftable combination, with real artwork and numerical rules',()=>{
  assert.equal(all.length,byId.size);
  for(const [id,item] of Object.entries({...relics,...market,...books,...junk})){
    const e=byId.get(id);assert.equal(e.name,item.name);assert.equal(e.arts[0],item.art||id);
  }
  assert.equal(all.filter(e=>e.group==='fusion').length,fusions.length);
  for(const {a,b,name} of fusions){
    const e=byId.get(a+':'+b);assert.equal(e.name,name);assert.equal(e.arts.length,2);
    assert.equal(row(e.id,'합성 재료'),relics[a].name+' + '+relics[b].name);
  }
  for(const e of all){
    assert.ok(e.effect.trim()&&codex.groups[e.group],e.id);
    assert.match([e.effect,...e.rows.flat(),...e.forge.flat(),...e.sections.flat()].join(' '),/[\d¼½¾]/,e.id);
    for(const key of e.arts)assert.equal(readFileSync(new URL('art/'+key+'.png',base)).toString('ascii',12,16),'IHDR');
    if(e.group==='attack')assert.ok(row(e.id,'기본 공격력 계수')&&row(e.id,'사거리'),e.id);
  }
});

test('codex distinguishes per-hit damage, conditions, rank values and book probabilities without altering the run',()=>{
  game.start();
  const states=()=>JSON.stringify([game.inventory,game.smithRanks,game.player,game.book,game.offers,game.clock]);
  const before=states();codex.entries(game);assert.equal(states(),before);
  assert.match(row('atk06','기본 공격력 계수'),/0\.5초당 40% → 60% → 90% → 140% → 185%/);
  assert.match(byId.get('atk06').effect,/틱당 공격력의 40% → 60% → 90% → 140% → 185%/);
  assert.match(row('field01','기본 공격력 계수'),/첫 적 75%/);
  assert.match(byId.get('field41').effect,/70%.*40%.*30%/);
  assert.equal(row('bookReturn','귀환 확률 · 1권 → 2권 → 3권'),'20% → 35% → 50%');
  assert.equal(row('food01','상점 가격'),market.food01.price+'코인');
});

test('equipped field weapons do not replace preview ranges for other catalog items',()=>{
  const g=new game.constructor(47);g.start();
  g.inventory={atk07:1};g.fieldSlots=['atk07'];
  assert.equal(g.basicRangeKey(1),'atk07');
  assert.match(row('seed','사거리'),/자동 조준 4m · 최대 5m/);
  for(const entry of codex.entries(g)){
    const range=entry.rows.find(([key])=>key==='사거리')?.[1];
    assert.equal(range,row(entry.id,'사거리'),entry.id);
  }
});

test('search combines the category with names, effects and ingredient names, independent of whitespace',()=>{
  assert.equal(codex.matches(all,'attack',' 유리빨대 ')[0].id,'atk06');
  assert.ok(codex.matches(all,'fusion','유리 빨대').some(e=>e.name==='심지 빨대'));
  assert.ok(codex.matches(all,'survival','회복').length>0);
  assert.equal(codex.matches(all,'food','유리 빨대').length,0);
  assert.equal(codex.matches(all,'','').length,all.length);
});

test('haste guidance evaluates a complete fusion while preserving the current fixed weapon',()=>{
  const g=new game.constructor(47);
  g.inventory={toyShotgun:1};
  const before=JSON.stringify(g.inventory);
  const catalog=new Map(codex.entries(g).map(e=>[e.id,e]));
  const notice=id=>catalog.get(id).rows.find(([key])=>key==='현재 공속 적용')?.[1];
  for(const id of ['utility06','utility06:utility24','utility21:utility22']){
    assert.match(notice(id),/현재 일반 공격에는 적용되지 않음/);
    assert.equal(row(id,'현재 공속 적용'),undefined);
  }
  assert.equal(JSON.stringify(g.inventory),before);
});
