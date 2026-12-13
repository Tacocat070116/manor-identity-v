import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const read=name=>readFileSync(new URL('./dist/arcade/thornhouse/'+name,import.meta.url),'utf8');
const code=['reward-guide.js','support-tooltips.js','reward-copy.js','item-tooltips.js'].map(read).join('\n');
const {Run,tips,RELICS,Grafts,Passives,items}=loadCombatHarness(code+`\n({
    Run:ThornGame.Run,tips:ThornItemTooltips,RELICS:ThornGame.RELICS,Grafts:ThornGrafts,
    Passives:ThornPassives,
    items:{...ThornGame.RELICS,...ThornTrinkets.catalog,...ThornBooks.catalog,...ThornMarket.catalog}
  })`);
const state=g=>JSON.stringify([g.inventory,g.smithRanks,g.fieldSlots,g.book,g.trinkets,g.foods,g.pendants,g.player,g.offers,g.clock,g.shotgunColor]);

test('every selectable item has a short choice, a situation and complete mechanics without changing the run',()=>{
  const g=new Run(73),before=state(g);
  assert.equal(Object.keys(items).length,185);
  for(const id of Object.keys(items)){
    const card=tips.reward(g,id);
    assert.ok(card.name&&card.role&&card.summary&&card.mechanics,id);
    assert.doesNotMatch(card.summary,/undefined|NaN|\n|자동 조준 .+m · 최대 .+m/,id);
    assert.doesNotMatch([card.name,card.role,card.mechanics,...card.sections.flat()].join(' '),/undefined|NaN|Infinity/,id);
    assert.match(card.mechanics,/[\d¼½¾]/,id+' core values');
    assert.ok(card.sections.length,id+' optional details');
    if(RELICS[id]?.category==='attack'){
      assert.match(card.mechanics,/공격력/,id+' coefficient');
      assert.match(card.mechanics,/자동 조준 .+m · 최대 .+m/,id+' range');
      assert.match(card.mechanics,/주기|고정/,id+' cadence');
    }
  }
  assert.equal(state(g),before);
});

test('both acquisition orders of every fusion show the same resulting effect and preserve component ranks',()=>{
  const recipes=Grafts.active(Object.fromEntries(Object.keys(RELICS).map(id=>[id,1])));
  for(const recipe of recipes){
    const g=new Run(9),cards=[];
    for(const [held,pickup] of [[recipe.a,recipe.b],[recipe.b,recipe.a]]){
      g.inventory={[held]:1};g.smithRanks={[held]:3};
      const before=state(g),card=tips.reward(g,pickup);
      assert.equal(card.fusion.name,recipe.name);
      assert.equal(card.bag[held],1);assert.equal(card.bag[pickup],1);
      assert.equal(card.ranks[held],3);assert.equal(card.ranks[pickup],undefined);
      assert.doesNotMatch(card.mechanics,/undefined|NaN/,recipe.name);
      assert.equal(state(g),before);
      g.smithRanks={};cards.push(tips.reward(g,pickup));
    }
    assert.equal(cards[0].role,cards[1].role,recipe.name);
    assert.equal(cards[0].mechanics,cards[1].mechanics,recipe.name);
    assert.equal(cards[0].summary,cards[1].summary,recipe.name);
    assert.ok(cards[0].summary.length<=115,recipe.name);
    assert.doesNotMatch(cards[0].summary,/undefined|NaN|자동 조준|강화 단계/,recipe.name);
  }
});

test('weapon replacement previews remove old weapons and forge ranks without leaking the held magazine',()=>{
  const g=new Run(3);g.inventory={atk07:1,compass:1};g.smithRanks={atk07:3,compass:2};
  g.fieldSlots=['atk07'];
  const before=state(g),card=tips.reward(g,'atk06');
  assert.equal(card.plan.mode,'replace');assert.equal(card.bag.atk07,undefined);assert.equal(card.ranks.atk07,undefined);
  assert.equal(card.ranks.compass,2);assert.match(card.mechanics,/40% → 60% → 90% → 140% → 185%/);
  assert.equal(state(g),before);
  g.shotgunColor='red';
  assert.match(tips.reward(g,'toyShotgun').mechanics,/초당 0.75회 고정/);
  assert.equal(g.shotgunColor,'red');
  g.inventory={toyShotgun:1};
  assert.match(tips.describe(g,'toyShotgun').mechanics,/초당 1.21회 고정/);
  g.shotgunColor='blue';
  assert.match(tips.describe(g,'toyShotgun').mechanics,/5회 사격 후 1.43초 장전/);
});

test('proposed weapon ranges use the new field weapon instead of the held field-slot cache',()=>{
  const g=new Run(2);
  assert.match(tips.reward(g,'atk07').mechanics,/자동 조준 4.25m · 최대 5.75m/);
  g.inventory={atk07:1};g.fieldSlots=['atk07'];
  const before=state(g);
  assert.match(tips.reward(g,'atk06').mechanics,/자동 조준 3m · 최대 4m/);
  assert.equal(state(g),before);
});

test('books distinguish the held rank, an upgrade and a replacement, including probabilities and effect ranges',()=>{
  const g=new Run(5);g.book={id:'bookEcho',rank:2};
  assert.match(tips.describe(g,'bookEcho').mechanics,/2권:.*85%/);
  assert.match(tips.reward(g,'bookEcho').mechanics,/3권:.*100%/);
  assert.match(tips.reward(g,'bookFork').mechanics,/1권:.*35%/);
  assert.match(tips.reward(g,'bookFuse').mechanics,/약 0\.94m/);
  assert.match(tips.reward(g,'bookChain').mechanics,/2\.5m/);
  assert.match(tips.reward(g,'bookReturn').mechanics,/20%.*60%/);
  assert.deepEqual(JSON.parse(JSON.stringify(g.book)),{id:'bookEcho',rank:2});
});

test('ordinary passive summaries retain their numerical conditions, cooldowns and shared limits after tempering',()=>{
  const g=new Run(8),numbers=text=>text.match(/\d+(?:\.\d+)?|[¼½¾]/g)||[];
  for(const id of Object.keys(RELICS))for(let rank=0;rank<=3;rank++){
    const full=Passives.liveDescription(id,rank);if(!full)continue;
    g.inventory={[id]:1};g.smithRanks={[id]:rank};
    const card=tips.describe(g,id);
    for(const value of new Set(numbers(full)))assert.ok(numbers(card.mechanics).includes(value),id+' '+rank+' '+value);
  }
});

test('core summaries use the held count and forge rank',()=>{
  const g=new Run(42);g.inventory={split:2};g.smithRanks={split:3};
  assert.match(tips.describe(g,'split').mechanics,/3발.*64%.*192%/);
  g.inventory={field41:1};g.smithRanks={field41:3};
  assert.match(tips.describe(g,'field41').mechanics,/직격 100%/);
  assert.match(tips.describe(g,'field41').mechanics,/91%\(보스 52%\)/);
  g.inventory={prism:1,compass:1};g.smithRanks={compass:3};
  assert.match(tips.describe(g,'prism').mechanics,/6.8라디안/);
});

test('fixed weapons and field attacks describe their timing and targeting',()=>{
  const g=new Run(6);
  const faucet=tips.reward(g,'field01');
  assert.match(faucet.mechanics,/직선.*75%/);
  assert.match(faucet.mechanics,/0.25초마다 고정 타격/);
  assert.match(faucet.sections.flat().join(' '),/0.25초/);
  assert.match(tips.reward(g,'atk19').mechanics,/옆뒤/);
  assert.match(tips.reward(g,'toyShotgun').mechanics,/공격 속도 미적용/);
});

test('lighter tooltips agree with the held rank and the common burn profile',()=>{
  const g=new Run(7);
  assert.match(tips.reward(g,'utility48').mechanics,/30%.*1초/);
  g.inventory={utility48:1,ember:1};
  assert.match(tips.describe(g,'ember').mechanics,/4초 화상.*26%/);
  g.smithRanks.utility48=3;
  assert.match(tips.describe(g,'utility48').mechanics,/39%.*1초/);
  assert.match(tips.describe(g,'ember').mechanics,/4초 화상.*27\.8%/);
});

test('reward copy explains the choice in short sentences while numerical rules stay in details',()=>{
  const g=new Run(87);
  for(const id of Object.keys(RELICS)){
    const card=tips.reward(g,id);
    assert.ok(card.summary.length<=115,id+' length: '+card.summary.length);
    assert.doesNotMatch(card.summary,/기본 쿨타임|강화 단계|재사용 [0-9]|피해를 줍니다[.].*공통 대기시간/,id);
  }
  const straw=tips.reward(g,'atk06');
  assert.match(straw.summary,/빨대를 꽂아.*오래 연결할수록/);
  assert.doesNotMatch(straw.summary,/0\.5초|185%/);
  assert.match(straw.mechanics,/0\.5초.*185%/);
  assert.match(tips.reward(g,'utility48').summary,/모든 화상.*오래 지속/);
  assert.match(tips.reward(g,'bookReturn').summary,/탄환이나 책장이 되돌아와/);
});
