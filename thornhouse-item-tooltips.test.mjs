import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const read=name=>readFileSync(new URL('./dist/arcade/thornhouse/'+name,import.meta.url),'utf8');
const {Run,tips,RELICS,Grafts,Passives,Books,Engravings,items}=loadThornhouse(
  ['reward-guide.js','character-tooltips.js','support-tooltips.js','item-tooltips.js'].map(read).join('\n')+`\n({
    Run:ThornGame.Run,tips:ThornItemTooltips,RELICS:ThornGame.RELICS,Grafts:ThornGrafts,
    Passives:ThornPassives,Books:ThornBooks,Engravings:ThornEngravings,
    items:{...ThornGame.RELICS,...ThornTrinkets.catalog,...ThornBooks.catalog,...ThornMarket.catalog}
  })`);
const state=g=>JSON.stringify([g.inventory,g.smithRanks,g.fieldSlots,g.engraving,g.book,g.trinkets,g.foods,g.pendants,g.player,g.offers,g.clock,g.shotgunColor]);

test('every selectable item has a situation, a complete summary and inventory details without changing the run',()=>{
  const g=new Run(73),before=state(g);
  assert.equal(Object.keys(items).length,195);
  for(const id of Object.keys(items)){
    const card=tips.reward(g,id);
    assert.ok(card.name&&card.role&&card.summary,id);
    assert.doesNotMatch([card.name,card.role,card.summary,...card.sections.flat()].join(' '),/undefined|NaN|Infinity/,id);
    assert.match(card.summary,/[\d¼½¾]/,id+' core values');
    assert.ok(card.sections.length,id+' optional details');
    if(RELICS[id]?.category==='attack'){
      assert.match(card.summary,/공격력/,id+' coefficient');
      assert.match(card.summary,/자동 조준 .+m · 최대 .+m/,id+' range');
      assert.match(card.summary,/주기|고정/,id+' cadence');
    }
  }
  assert.equal(state(g),before);
});

test('both acquisition orders of every fusion show the same resulting effect and preserve component ranks',()=>{
  const recipes=Grafts.active(Object.fromEntries(Object.keys(RELICS).map(id=>[id,1])));
  for(const toolbox of [0,1])for(const recipe of recipes){
    const g=new Run(9),cards=[];
    for(const [held,pickup] of [[recipe.a,recipe.b],[recipe.b,recipe.a]]){
      g.inventory={[held]:1,...(toolbox?{toolbox:1}:{})};g.smithRanks={[held]:3};
      const before=state(g),card=tips.reward(g,pickup);
      assert.equal(card.fusion.name,recipe.name);
      assert.equal(card.bag[held],1);assert.equal(card.bag[pickup],1);
      assert.equal(card.ranks[held],3);assert.equal(card.ranks[pickup],undefined);
      assert.doesNotMatch(card.summary,/undefined|NaN/,recipe.name);
      assert.equal(state(g),before);
      g.smithRanks={};cards.push(tips.reward(g,pickup));
    }
    assert.equal(cards[0].role,cards[1].role,recipe.name);
    assert.equal(cards[0].summary,cards[1].summary,recipe.name);
  }
});

test('weapon replacement previews remove old weapons and forge ranks without leaking the held magazine',()=>{
  const g=new Run(3);g.inventory={toolbox:1,atk07:1,compass:1};g.smithRanks={atk07:3,compass:2};
  g.fieldSlots=['atk07'];
  const before=state(g),card=tips.reward(g,'atk06');
  assert.equal(card.plan.mode,'replace');assert.equal(card.bag.atk07,undefined);assert.equal(card.ranks.atk07,undefined);
  assert.equal(card.ranks.compass,2);assert.match(card.summary,/40% → 60% → 90% → 140% → 185%/);
  assert.equal(state(g),before);
  g.shotgunColor='red';
  assert.match(tips.reward(g,'toyShotgun').summary,/초당 0.75회 고정/);
  assert.equal(g.shotgunColor,'red');
  g.inventory={toyShotgun:1};
  assert.match(tips.describe(g,'toyShotgun').summary,/초당 1.21회 고정/);
  g.shotgunColor='blue';
  assert.match(tips.describe(g,'toyShotgun').summary,/5회 사격 후 1.43초 장전/);
});

test('proposed weapon ranges use the new field weapon instead of the held field-slot cache',()=>{
  const g=new Run(2);
  assert.match(tips.reward(g,'atk07').summary,/자동 조준 4.25m · 최대 5.75m/);
  g.inventory={atk07:1};g.fieldSlots=['atk07'];
  const before=state(g);
  assert.match(tips.reward(g,'atk06').summary,/자동 조준 3m · 최대 4m/);
  assert.equal(state(g),before);
});

test('books distinguish the held rank, an upgrade and a replacement, including melee and effect ranges',()=>{
  const g=new Run(5);g.book={id:'bookEcho',rank:2};
  assert.match(tips.describe(g,'bookEcho').summary,/2권:.*85%/);
  assert.match(tips.reward(g,'bookEcho').summary,/3권:.*100%/);
  assert.match(tips.reward(g,'bookFork').summary,/1권:.*35%/);
  assert.match(tips.reward(g,'bookFuse').summary,/약 0\.94m/);
  assert.match(tips.reward(g,'bookChain').summary,/2\.5m/);
  g.inventory={toolbox:1};
  assert.match(tips.reward(g,'bookReturn').summary,/0\.19초.*60%/);
  assert.match(tips.reward(g,'bookFork').summary,/정면 70°/);
  assert.deepEqual(JSON.parse(JSON.stringify(g.book)),{id:'bookEcho',rank:2});
});

test('ordinary passive summaries retain their numerical conditions, cooldowns and shared limits after tempering',()=>{
  const g=new Run(8),numbers=text=>text.match(/\d+(?:\.\d+)?|[¼½¾]/g)||[];
  for(const id of Object.keys(RELICS))for(let rank=0;rank<=3;rank++){
    const full=Passives.liveDescription(id,rank);if(!full)continue;
    g.inventory={[id]:1};g.smithRanks={[id]:rank};
    const card=tips.describe(g,id);
    for(const value of new Set(numbers(full)))assert.ok(numbers(card.summary).includes(value),id+' '+rank+' '+value);
  }
});

test('core and character summaries use the held count, forge rank and active engraving',()=>{
  const g=new Run(42);g.inventory={split:2};g.smithRanks={split:3};
  assert.match(tips.describe(g,'split').summary,/3발.*64%.*192%/);
  g.inventory={field41:1};g.smithRanks={field41:3};
  assert.match(tips.describe(g,'field41').summary,/직격 100%/);
  assert.match(tips.describe(g,'field41').summary,/91%\(보스 52%\)/);
  g.inventory={prism:1,compass:1};g.smithRanks={compass:3};
  assert.match(tips.describe(g,'prism').summary,/6.8라디안/);
  g.inventory.toolbox=1;
  assert.match(tips.describe(g,'prism').summary,/1.76m/);
  for(const [id,value] of [['toolbox','130.2%'],['perfume','93%'],['hood','18.5초'],['brokenMask','23.5초']]){
    g.inventory={[id]:1};g.smithRanks={[id]:3};
    assert.ok(tips.describe(g,id).summary.includes(value),id);
  }
  g.inventory={hood:1};g.smithRanks={hood:3};g.engraving='immortalHood';
  const hood=tips.describe(g,'hood');
  assert.equal(hood.name,Engravings.catalog.immortalHood.name);
  assert.match(hood.summary,/4초마다/);assert.match(hood.summary,/10초간 34회/);
  g.inventory={honorSword:1};g.engraving='roseSword';
  assert.match(tips.describe(g,'honorSword').summary,/첫 1회 무료/);
  assert.match(tips.describe(g,'honorSword').summary,/7연타/);
});

test('fixed weapons and the latest character mechanisms keep essential choice restrictions visible',()=>{
  const g=new Run(6);
  const dovlin=tips.reward(g,'dovlin');
  assert.match(dovlin.summary,/기존 공격 유물 교체/);
  assert.match(dovlin.summary,/초당 1.8회 고정/);
  assert.match(dovlin.summary,/기본 폭발.*18%.*1~2코인/);
  assert.match(dovlin.summary,/일반 2.*봉오리 1.*미니 4.*중간 6.*보스 10개/);
  assert.match(dovlin.summary,/직격 0.*3초 화상.*100%.*16%p.*260%/);
  assert.match(dovlin.summary,/방 전체 한도.*일반·미니 4.*중간 6.*보스 10개/);
  g.inventory={dovlin:1};g.engraving='engravedDovlin';
  const engraved=tips.describe(g,'dovlin').summary;
  assert.match(engraved,/7m.*12%p/);assert.match(engraved,/100%.*20%p.*300%/);
  assert.match(engraved,/1.2m.*75%.*18%.*1~3코인/);
  assert.match(engraved,/추가 폭발은 피해와 취기만/);
  g.inventory={seed:1};g.engraving=null;
  const mask=tips.reward(g,'brokenMask');
  assert.match(mask.summary,/2m\/초/);assert.match(mask.summary,/투사체와 돌진은 통로에서도 차단/);assert.match(mask.summary,/0.75m.*1.25초 기절/);
  g.inventory={toolbox:1};
  const faucet=tips.reward(g,'field01');
  assert.match(faucet.summary,/정면.*75%/);
  assert.match(faucet.summary,/일반 공격 주기\(기본 0.46초/);
  assert.doesNotMatch(faucet.summary,/0.25초/);
  assert.doesNotMatch(faucet.sections.flat().join(' '),/0.25초/);
  assert.doesNotMatch(tips.reward(g,'atk19').sections.flat().join(' '),/옆이나 뒤/);
  assert.doesNotMatch(tips.reward(g,'toyShotgun').sections.flat().join(' '),/공구함 정면 근접 범위/);
});

test('lighter tooltips agree with the held rank, both burn profiles, and the renamed engraving',()=>{
  const g=new Run(7);
  assert.match(tips.reward(g,'utility48').summary,/30%.*1초/);
  g.inventory={utility48:1,dovlin:1};g.engraving='engravedDovlin';
  assert.equal(tips.describe(g,'dovlin').name,'자정의 도블린');
  assert.ok(tips.describe(g,'dovlin').sections.some(([name])=>name==='자정의 도블린'));
  assert.equal(RELICS.dovlin.name,'수상한 도블린');
  assert.match(tips.describe(g,'dovlin').summary,/4초 화상.*130%.*26%p.*390%/);
  g.inventory={utility48:1,hood:1};g.engraving='immortalHood';
  assert.match(tips.describe(g,'hood').summary,/화상 6초.*9\.1%.*109\.2%/);
  g.smithRanks.utility48=3;
  assert.match(tips.describe(g,'utility48').summary,/39%.*1초/);
});
