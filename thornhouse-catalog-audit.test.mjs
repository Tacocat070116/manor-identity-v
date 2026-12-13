import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const {Run, relics, equipment, grafts, smith, market, books, trinkets, dungeon} = loadCombatHarness(`({
  Run: ThornGame.Run, relics: ThornGame.RELICS,
  equipment: ThornEquipment, grafts: ThornGrafts, smith: ThornSmith,
  market: ThornMarket, books: ThornBooks, trinkets: ThornTrinkets,
  dungeon: ThornDungeon
})`);

function start() {
  const game = new Run(123);
  game.start();
  return game;
}

function take(game, id) {
  game.phase = 'reward';
  game.offers = [id];
  assert.ok(game.choose(id), id);
}

test('every item has its own visible name, effect and usable artwork', () => {
  const ids = new Set();
  const names = new Set();
  const icons = new Set();
  for (const catalog of [relics, market.catalog, books.catalog, trinkets.catalog]) {
    for (const [id, item] of Object.entries(catalog)) {
      assert.ok(!ids.has(id) && !names.has(item.name), id);
      ids.add(id);
      names.add(item.name);
      const effect = catalog === books.catalog ? books.description(id, 1) : item.description;
      assert.ok(item.name.trim() && effect.trim(), id);
      const icon = item.art ?? id;
      assert.ok(!icons.has(icon), id + ' shares its icon with another item');
      icons.add(icon);
      const png = readFileSync(new URL('./dist/arcade/thornhouse/art/' + icon + '.png', import.meta.url));
      assert.equal(png.toString('ascii', 12, 16), 'IHDR', id);
      assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [26, 26], id);
    }
  }
  assert.equal(ids.size, 185);
  for (const item of Object.values(relics)) {
    assert.ok(['attack', 'utility', 'survival', 'equipment'].includes(item.category), item.name);
  }
});

test('world distances use one brick per metre across tooltips, fusions and forge ranks', () => {
  assert.equal(dungeon.TILE_WIDTH, 34);
  assert.equal(dungeon.formatMeters(34), '1m');
  assert.equal(dungeon.formatMeters(68), '2m');
  assert.equal(dungeon.formatMeters(10), '약 0.29m');
  const descriptions = [
    ...Object.values(relics).map(item => item.description),
    ...grafts.active(Object.fromEntries(Object.keys(relics).map(id => [id, 1]))).map(pair => pair.description)
  ];
  for (const id of Object.keys(relics)) {
    descriptions.push(grafts.describe(relics, {[id]:1}, id, 3));
    const atMax = passives.liveDescription(id, 3);
    if (atMax) descriptions.push(atMax);
  }
  for (const text of descriptions) assert.doesNotMatch(text, /[0-9.]\s*px|픽셀/i);
  assert.match(relics.atk10.description, /약 0\.29m 이상/);
  assert.match(grafts.describe(relics, {}, 'compass', 3), /7\.6m/);
  assert.match(grafts.describe(relics, {prism:1}, 'compass', 3), /2m.*6\.8라디안/);
});

test('each obtainable relic reaches its pickup limit and all three quoted smith upgrades', () => {
  for (const [id, relic] of Object.entries(relics)) {
    const game = start();
    if (id === 'seed') {
      assert.equal(game.inventory.seed, 1);
      assert.equal(game.canChoose(id), false);
      continue;
    }
    for (let count = 1; count <= relic.limit; count++) {
      take(game, id);
      assert.equal(game.inventory[id], count, id);
    }
    assert.equal(game.canChoose(id), false, id);
    if (relic.category === 'attack') assert.equal(equipment.weapon(game), id);
    game.beds = [];
    game.room.smith = {x: game.player.x, y: game.player.y};
    game.room.clear = true;
    assert.ok(game.tool(), id);
    assert.equal(game.phase, 'smith');
    game.coins = 200;
    const quote = () => smith.options(game, 'relic').find(option => option.id === id);
    if (id === 'toyShotgun') {
      assert.equal(quote(), undefined);
      continue;
    }
    for (let rank = 0; rank < 3; rank++) {
      const offer = quote();
      assert.equal(offer.name, relic.name, id);
      assert.ok(offer.label && Number.isFinite(offer.before) && Number.isFinite(offer.after), id);
      assert.notEqual(offer.after, offer.before, id);
      const balance = game.coins;
      assert.ok(smith.buy(game, 'relic', id, rank), id);
      assert.equal(game.coins, balance - offer.cost, id);
      assert.equal(quote().before, offer.after, id);
      assert.equal(smith.buy(game, 'relic', id, rank), false, id);
    }
    assert.equal(smith.buy(game, 'relic', id, 3), false, id);
  }
});

test('market and forge bonuses affect the next dash without rescaling a running cooldown', () => {
  const game = start();
  take(game, 'amber');
  game.beds = [];
  game.room.clear = true;
  game.coins = 200;
  game.player.dashCD = 2;
  const {x, y} = game.player;
  game.phase = 'shop';
  game.room.jar = {x, y, stock:['food08']};
  assert.ok(market.purchase(game, 'food08'));
  assert.equal(game.player.dashCD, 2);
  assert.ok(Math.abs(game.skillCooldown - 5 * .91 / 1.05) < 1e-8);
  game.phase = 'smith';
  game.room.smith = {x, y};
  assert.ok(smith.buy(game, 'relic', 'amber', 0));
  assert.equal(game.player.dashCD, 2);
  assert.ok(Math.abs(game.skillCooldown - 5 * .90 / 1.05) < 1e-8);
});

test('unknown inventory keys cannot be offered or forged', () => {
  const game = start();
  const missing = 'removedItem';
  game.inventory[missing] = 1;
  assert.equal(game.canChoose(missing), false);
  assert.ok(!game.drawRelics({count:200}).includes(missing));
  game.phase = 'smith';
  game.room.clear = true;
  game.room.smith = {x:game.player.x, y:game.player.y};
  game.coins = 200;
  assert.ok(!smith.options(game, 'relic').some(item => item.id === missing));
  assert.equal(smith.buy(game, 'relic', missing, 0), false);
  assert.equal(game.coins, 200);
});

test('both pickup orders expose the same effect to both components of every fusion', () => {
  const all = Object.fromEntries(Object.keys(relics).map(id => [id, 1]));
  const recipes = grafts.active(all);
  assert.equal(recipes.length, 31);
  for (const recipe of recipes) {
    for (const [held, added] of [[recipe.a, recipe.b], [recipe.b, recipe.a]]) {
      const game = start();
      take(game, held);
      const preview = grafts.potential(game.inventory, added);
      assert.equal(preview.length, 1, recipe.name);
      assert.equal(preview[0].name, recipe.name);
      take(game, added);
      for (const id of [held, added]) {
        const active = grafts.active(game.inventory, id);
        assert.equal(active.length, 1, id);
        assert.equal(active[0].name, recipe.name);
        assert.equal(grafts.describeCombo(game.inventory, active[0]), recipe.description);
      }
    }
  }
});

test('each jar item is purchased through the displayed offer and deducted exactly once', () => {
  for (const [id, item] of Object.entries(market.catalog)) {
    const game = start();
    game.phase = 'play';
    game.room.clear = true;
    game.room.jar = {x: game.player.x, y: game.player.y, stock: [id]};
    assert.ok(game.tool(), id);
    assert.equal(game.phase, 'shop');
    assert.match(market.change(game, id), /→/, id);
    const price = market.price(game, id);
    game.coins = price - 1;
    assert.equal(market.purchase(game, id), false, id);
    game.coins = price;
    assert.ok(market.purchase(game, id), id);
    assert.equal(game.coins, 0);
    assert.equal((item.kind === 'food' ? game.foods : game.pendants)[id], 1, id);
    assert.equal(market.purchase(game, id), false, id);
  }
});

const {passives,utility,survival}=loadCombatHarness('({passives:ThornPassives,utility:ThornUtility,survival:ThornSurvival})');
const checks={
  '공격력':'attack','일반 공격 속도':'haste','이동 속도':'move','진행 중인 기술 대기시간 감소 속도':'recharge',
  '일반 적 이동 속도 감소':'slow','적 피격 후 무적 시간':'invul','보스급 적에게 주는 피해':'boss',
  '체력 40% 이하인 적에게 주는 피해':'finish','체력 80% 이상인 적에게 주는 피해':'opener'
};
for(const group of [utility,survival])for(const [id,item] of Object.entries(group.relics)){
  test(item.name+' changes the advertised combat result at base and maximum forge rank',()=>{
    for(const rank of [0,3]){
      const g=start();g.phase='play';g.beds=[];g.room.clear=false;g.enemies=[];g.inventory={[id]:1};g.smithRanks[id]=rank;
      const p=g.player;Object.assign(p,{hp:1.5,max:4,invul:0,x:200,y:120,moving:true,shoot:1000});
      const e=g.spawn('mob',216,120,{hp:100});e.hp=e.max=1000;e.xp=0;e.armor=0;
      const spec=group.specs[id],amount=Number((spec.base+rank*spec.step).toFixed(3));
      const tip=passives.liveDescription(id,rank);
      assert.ok(tip.includes(String(amount)),tip);
      g.clock=10;g.battleStart=0;g.lastHealthLoss=0;
      const opening=tip.startsWith('전투 시작 후');if(opening)g.battleStart=9;
      if(tip.startsWith('체력이 75% 이상'))p.hp=3;
      if(tip.startsWith('기술 대기시간 중'))p.dashCD=1;
      if(tip.startsWith('제자리'))p.moving=false;
      if(tip.startsWith('적 처치 후'))g.passiveKillUntil=14;
      if(tip.startsWith('기술 발동 후'))g.passiveCastUntil=14;
      if(tip.startsWith('적에게 체력을 잃은 뒤'))g.passiveHitUntil=14;
      if(tip.startsWith('살아 있는 적이 모두'))e.x=p.x+100;
      if(tip.startsWith('살아 있는 적이 3기')){g.spawn('bud',220,100);g.spawn('bud',210,105)}
      if(tip.startsWith('보스급 적이 살아'))e.type='mini';
      const key=checks[spec.label],near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,id+' '+a+' != '+b);
      if(key){near(passives.stat(g,key),amount);continue}
      switch(spec.label){
        case '화상 피해 증가량':{
          near(passives.burnDamage(g,100),100+amount);near(passives.burnDuration(g,3),4);break;
        }
        case '경감 재사용 시간':{
          const kind=tip.startsWith('적 투사체')?'projectile':tip.startsWith('바닥')?'hazard':'contact';
          near(passives.mitigate(g,kind,1),.75);near(passives.mitigate(g,kind,1),1);near(g.guardReady[id],g.clock+amount);break;
        }
        case '회복 주기':{
          const hp=p.hp;passives.tick(g,amount-.01);near(p.hp,hp);passives.tick(g,.011);near(p.hp,hp+.25);break;
        }
        case '회복에 필요한 방': case '코인 지급에 필요한 방': case '회복에 필요한 처치':{
          const event=spec.label.endsWith('처치')?'kill':'clear',coins=spec.label.startsWith('코인');
          const hp=p.hp;for(let i=1;i<amount;i++)passives.award(g,event);near(p.hp,hp);near(g.coins,0);
          passives.award(g,event);near(g.coins,coins?3:0);near(p.hp,hp+(coins?0:event==='clear'?.5:.25));break;
        }
        case '처치 시 단축': case '클리어 시 단축':
          p.dashCD=10;passives.award(g,spec.label.startsWith('처치')?'kill':'clear');near(p.dashCD,10-amount);break;
        case '기술 충격 피해':passives.cast(g);near(1000-e.hp,2*amount/100);break;
        case '처치 폭발 피해':passives.award(g,'kill',{x:210,y:120});near(1000-e.hp,2*amount/100);break;
        case '방어 반격 피해':passives.healthLost(g);near(1000-e.hp,2*amount/100);break;
        case '보호막 지속시간':passives.cast(g);near(g.castWardUntil,g.clock+amount);near(passives.absorb(g,1),.75);break;
        case '감속 지속시간':passives.cast(g);near(e.snaredUntil,g.clock+amount);near(g.enemySpeed(e,100),73.5);break;
        case '부활 후 무적':p.hp=0;g.checkDefeat();near(p.hp,1);near(p.invul,amount);break;
        default:assert.fail('Missing runtime verification for '+spec.label);
      }
    }
  });
}
