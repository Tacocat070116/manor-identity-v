import assert from 'node:assert/strict';
import test from 'node:test';
import {loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const {Run,Haste,Smith,Market,Equipment,Foes}=loadCombatHarness(
  '({Run:ThornGame.Run,Haste:ThornHaste,Smith:ThornSmith,Market:ThornMarket,Equipment:ThornEquipment,Foes:ThornFoes})');
function take(g,id){
  g.phase='reward';g.offers=[id];const plan=Equipment.plan(g,id);
  assert.ok(g.choose(id,plan.mode==='replace'?{replace:[...plan.removed]}:undefined),id);
}
function arena(...items){
  const g=new Run(91);g.start();
  g.beds=[];g.enemies=[];g.room.clear=true;g.room.doors={};g.room.drops=[];g.nextWave=0;
  for(const id of items)take(g,id);
  g.phase='play';g.player.invul=0;return g;
}
function quote(g,kind,id){return Smith.options(g,kind).find(offer=>offer.id===id)}
function forge(g){g.room.smith={x:g.player.x,y:g.player.y};g.phase='smith';g.coins=100}
function shop(g){
  g.room.jar={x:g.player.x,y:g.player.y,stock:['food06','food04','pendant01','pendant06','pendant08']};
  g.phase='shop';
}

test('a fixed-rate weapon refuses wholly unused new haste without deleting past investments or starving rewards',()=>{
  const g=arena('junk03','utility04');
  g.points=3;assert.ok(g.learn('focus'));forge(g);assert.ok(Smith.buy(g,'stat','haste',0));
  take(g,'toyShotgun');const coins=g.coins,points=g.points;
  assert.equal(g.trinkets.junk03,1);assert.equal(g.inventory.utility04,1);
  assert.equal(g.talents.focus,1);assert.equal(g.smithStats.haste,1);
  assert.equal(Haste.status(g).useful,false);
  assert.equal(g.canChoose('junk03'),false);assert.equal(g.canChoose('utility22'),false);
  assert.equal(g.learn('focus'),false);assert.equal(g.points,points);
  g.phase='smith';assert.ok(quote(g,'stat','haste').blocked);
  assert.ok(quote(g,'relic','utility04').blocked);
  assert.equal(Smith.buy(g,'stat','haste',1),false);
  assert.equal(Smith.buy(g,'relic','utility04',0),false);assert.equal(g.coins,coins);
  g.phase='reward';g.offers=['junk03'];assert.equal(g.choose('junk03'),false);
  for(let i=0;i<40;i++){
    const initial=g.drawRewards(),reroll=g.drawRewards({exclude:initial,reuseItems:true});
    for(const offers of [initial,reroll]){
      assert.equal(offers.length,3);assert.equal(new Set(offers).size,3);
      assert.ok(offers.every(id=>g.canChoose(id)&&!Haste.blocked(g,id)));
    }
  }
  assert.equal(Haste.blocked(g,'unknownFutureItem'),'');
});

test('a useful fusion remains selectable but upgrading only its unused haste remains blocked',()=>{
  const g=arena('toyShotgun');
  assert.equal(g.canChoose('utility22'),false);
  take(g,'utility21');assert.equal(g.canChoose('utility22'),true);take(g,'utility22');
  const e=g.spawn('mob',g.player.x+30,g.player.y,Foes.species[0]),withFusion=g.enemySpeed(e,100);
  delete g.inventory.utility22;assert.ok(g.enemySpeed(e,100)>withFusion);g.inventory.utility22=1;
  forge(g);assert.ok(quote(g,'relic','utility22').blocked);
  assert.equal(Smith.buy(g,'relic','utility22',0),false);
  assert.equal(quote(g,'relic','utility21').blocked,'');
  assert.ok(Smith.buy(g,'relic','utility21',0));
  take(g,'utility24');assert.equal(g.canChoose('utility06'),false);
});

test('a cooldown-only haste source is useful with a fixed weapon only when fused for skill recharge',()=>{
  const g=arena('toyShotgun');
  assert.equal(g.canChoose('utility31'),false);
  take(g,'utility30');assert.equal(g.canChoose('utility31'),true);take(g,'utility31');
  assert.equal(Haste.blocked(g,'utility31'),'');
  assert.ok(Haste.upgradeBlocked(g,'utility31'));
  forge(g);assert.ok(quote(g,'relic','utility31').blocked);
  assert.equal(Smith.buy(g,'relic','utility31',0),false);
  g.phase='play';g.player.hp=1;g.player.dashCD=10;g.step(.03);
  assert.ok(g.player.dashCD<9.97-1e-6);
});

test('ready-only haste pauses until the dash cooldown ends',()=>{
  const g=arena('utility06');
  const ready=g.attackInterval;
  assert.ok(g.dash());assert.ok(g.player.dashCD>0);
  assert.ok(g.attackInterval>ready);
  g.player.dashCD=0;
  assert.equal(g.attackInterval,ready);
});

test('replacing the fixed shotgun immediately restores ordinary haste choices and purchases',()=>{
  const g=arena('toyShotgun');g.points=1;forge(g);
  assert.ok(quote(g,'stat','haste').blocked);
  assert.equal(g.canChoose('junk03'),false);
  take(g,'thorn');assert.equal(Haste.status(g).basic,true);
  assert.equal(Haste.notice(g,'junk03'),'');assert.equal(g.canChoose('junk03'),true);
  assert.ok(g.learn('focus'));forge(g);assert.ok(Smith.buy(g,'stat','haste',0));
  take(g,'junk03');assert.equal(g.trinkets.junk03,1);
});

test('shops reject useless pure haste but preserve mixed pendants and actual food-count synergy',()=>{
  const g=arena('toyShotgun');g.coins=100;shop(g);
  assert.ok(Market.blocked(g,'food06'));assert.equal(Market.available(g,'food06'),false);
  assert.equal(Market.purchase(g,'food06'),false);assert.equal(g.coins,100);
  assert.equal(Market.blocked(g,'pendant01'),'');assert.ok(Market.purchase(g,'pendant01'));
  const before=g.coins;Market.cleared(g);assert.equal(g.coins,before+1);
  shop(g);assert.ok(Market.purchase(g,'pendant06','pendant01'));
  assert.match(Haste.notice(g,'pendant06'),/현재 일반 공격에는 적용되지 않음/);
  shop(g);assert.ok(Market.purchase(g,'pendant08','pendant06'));
  shop(g);const attack=g.attackPower;assert.equal(Market.blocked(g,'food06'),'');
  assert.ok(Market.purchase(g,'food06'));assert.ok(g.attackPower>attack);
  for(let i=0;i<2;i++){shop(g);assert.ok(Market.purchase(g,'food04'))}
  shop(g);assert.ok(Market.blocked(g,'food06'));assert.equal(Market.available(g,'food06'),false);
});

test('other fixed attacks keep their existing reward policy outside this patch scope',()=>{
  for(const id of ['atk06','field01']){
    const g=arena(id);g.points=1;
    assert.equal(g.canChoose('junk03'),true);assert.ok(g.learn('focus'));
    assert.equal(Haste.notice(g,'junk03'),'');
  }
});
