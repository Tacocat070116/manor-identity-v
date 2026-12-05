import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
const read=name=>readFileSync(new URL(name,base),'utf8');
const {codex,game,relics,market,books,junk,engravings,fusions}=loadThornhouse(
  read('reward-guide.js')+'\n'+read('item-codex.js')+`\n({
    codex:ThornCodex,game:new ThornGame.Run(47),relics:ThornGame.RELICS,market:ThornMarket.catalog,
    books:ThornBooks.catalog,junk:ThornTrinkets.catalog,engravings:ThornEngravings.catalog,
    fusions:ThornGrafts.active(Object.fromEntries(Object.keys(ThornGame.RELICS).map(id=>[id,1])))
  })`);
const all=codex.entries(game),byId=new Map(all.map(e=>[e.id,e]));
const row=(id,label)=>byId.get(id).rows.find(([key])=>key===label)?.[1];

test('codex covers the playable catalogs and each craftable combination, with real artwork and numerical rules',()=>{
  assert.equal(all.length,byId.size);
  for(const [id,item] of Object.entries({...relics,...market,...books,...junk})){
    const e=byId.get(id);assert.equal(e.name,item.name);assert.equal(e.arts[0],item.art||id);
  }
  assert.equal(all.filter(e=>e.group==='engraving').length,Object.keys(engravings).length);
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
  game.start('gardener');
  const states=()=>JSON.stringify([game.inventory,game.smithRanks,game.engraving,game.player,game.book,game.offers,game.clock]);
  const before=states();codex.entries(game);assert.equal(states(),before);
  assert.match(row('atk06','기본 공격력 계수'),/0\.5초당 40% → 60% → 90% → 140% → 185%/);
  assert.match(byId.get('atk06').effect,/틱당 공격력의 40% → 60% → 90% → 140% → 185%/);
  assert.match(row('field01','기본 공격력 계수'),/첫 적 75%/);
  assert.match(byId.get('field41').effect,/70%.*40%.*30%/);
  assert.match(byId.get('hood').forge[0][1],/^20초 → 19.5초 → 19초 → 18.5초$/);
  assert.equal(row('bookReturn','귀환 확률 · 1권 → 2권 → 3권'),'20% → 35% → 50%');
  assert.match(byId.get('roseSword').sections.flat().join(' '),/135%/);
  assert.match(row('roseSword','각인 조건'),/100코인/);
  assert.equal(row('food01','상점 가격'),market.food01.price+'코인');
});

test('search combines the category with names, effects and ingredient names, independent of whitespace',()=>{
  assert.equal(codex.matches(all,'attack',' 유리빨대 ')[0].id,'atk06');
  assert.ok(codex.matches(all,'fusion','유리 빨대').some(e=>e.name==='심지 빨대'));
  assert.ok(codex.matches(all,'survival','회복').length>0);
  assert.equal(codex.matches(all,'food','유리 빨대').length,0);
  assert.equal(codex.matches(all,'','').length,all.length);
});

test('haste guidance evaluates a complete fusion while preserving the current fixed weapon and active skill',()=>{
  const g=new game.constructor(47);
  g.inventory={toyShotgun:1,brokenMask:1};
  const before=JSON.stringify(g.inventory);
  const catalog=new Map(codex.entries(g).map(e=>[e.id,e]));
  const notice=id=>catalog.get(id).rows.find(([key])=>key==='현재 공속 적용')?.[1];
  assert.match(notice('utility06'),/현재 보유 기술에도 적용되지 않습니다/);
  assert.match(notice('utility06:utility24'),/찬사받는 피날레 타수에는 적용됩니다/);
  assert.match(notice('utility21:utility22'),/찬사받는 피날레 타수에는 적용됩니다/);
  assert.equal(JSON.stringify(g.inventory),before);
  g.inventory={dovlin:1};
  const fusion=codex.entries(g).find(e=>e.id==='utility06:utility24');
  assert.match(fusion.rows.find(([key])=>key==='현재 공속 적용')[1],/현재 보유 기술에도 적용되지 않습니다/);
});
