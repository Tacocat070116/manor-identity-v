import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,Haste,Smith,Market,Equipment,Repair,Mime,Shotgun,Foes}=loadThornhouse(
  '({Run:ThornGame.Run,Haste:ThornHaste,Smith:ThornSmith,Market:ThornMarket,Equipment:ThornEquipment,Repair:ThornRepair,Mime:ThornMime,Shotgun:ThornShotgun,Foes:ThornFoes})');
function take(g,id){
  g.phase='reward';g.offers=[id];const plan=Equipment.plan(g,id);
  assert.ok(g.choose(id,plan.mode==='replace'?{replace:[...plan.removed]}:undefined),id);
}
function arena(character,...items){
  const g=new Run(91);g.start(character);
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

test('Dovlin refuses wholly unused new haste without deleting past investments or starving rewards',()=>{
  const g=arena('bartender','junk03','utility04');
  g.points=3;assert.ok(g.learn('focus'));forge(g);assert.ok(Smith.buy(g,'stat','haste',0));
  take(g,'dovlin');const coins=g.coins,points=g.points;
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
  const g=arena('bartender','dovlin');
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

test('shotgun haste remains useful for Emergency Repair even below the next integer strike threshold',()=>{
  const g=arena('gardener','toyShotgun');g.points=3;
  assert.equal(g.learn('focus'),false);assert.equal(g.canChoose('junk03'),false);
  take(g,'toolbox');assert.equal(Haste.status(g).useful,true);
  assert.match(Haste.notice(g,'junk03'),/긴급 수리 타수/);
  const target=g.spawn('bud',g.player.x+40,g.player.y);target.hp=target.max=1000;
  assert.ok(g.dash());assert.equal(g.repair.strikeLimit,8);Repair.finish(g);g.player.dashCD=0;
  assert.ok(g.learn('focus'));assert.ok(g.dash());assert.equal(g.repair.strikeLimit,8);
  Repair.finish(g);g.player.dashCD=0;
  assert.ok(g.learn('focus'));assert.ok(g.learn('focus'));
  assert.ok(g.dash());assert.equal(g.repair.strikeLimit,9);
  assert.equal(Shotgun.rate(g),.75);
  Repair.finish(g);forge(g);assert.equal(quote(g,'stat','haste').blocked,'');
  assert.ok(Smith.buy(g,'stat','haste',0));assert.equal(g.canChoose('junk03'),true);
});

test('the latest mime finale keeps its attack-speed-scaled strikes with a shotgun',()=>{
  const g=arena('mime','toyShotgun');assert.equal(Haste.status(g).useful,false);
  g.rng=()=>0;take(g,'brokenMask');assert.equal(Haste.status(g).useful,true);
  assert.match(Haste.notice(g,'food06'),/찬사받는 피날레 타수/);
  g.spawn('bud',40,40);
  g.rng=()=>0;assert.ok(g.dash());for(let i=0;i<46;i++)g.step(1/60);
  assert.equal(g.emotion.kind,'joy');assert.equal(g.emotion.count,15);
  Mime.finish(g);g.player.dashCD=0;g.points=3;
  for(let i=0;i<3;i++)assert.ok(g.learn('focus'));
  assert.ok(g.dash());for(let i=0;i<46;i++)g.step(1/60);
  assert.equal(g.emotion.count,17);assert.equal(Shotgun.rate(g),.75);
});

test('cooldown-only haste cannot increase repair or mime strikes but its recharge fusion remains useful',()=>{
  for(const skill of ['toolbox','brokenMask']){
    const g=arena(skill==='toolbox'?'gardener':'mime','utility31',skill,'toyShotgun');g.points=2;
    assert.ok(g.learn('focus'));assert.ok(g.learn('focus'));
    assert.ok(Haste.blocked(g,'utility31'));
    assert.doesNotMatch(Haste.notice(g,'utility31'),/타수에는 적용됩니다/);
    const readyInterval=g.attackInterval;g.player.dashCD=1;
    assert.ok(g.attackInterval<readyInterval);g.player.dashCD=0;
    const target=g.spawn('bud',g.player.x+40,g.player.y);target.hp=target.max=1000;
    if(skill==='brokenMask')g.nextEmotion='joy';
    g.rng=()=>0;assert.ok(g.dash());
    if(skill==='toolbox'){
      assert.equal(g.repair.strikeLimit,8);Repair.finish(g);
    }else{
      for(let i=0;i<46;i++)g.step(1/60);
      assert.equal(g.emotion.count,16);Mime.finish(g);
    }
    forge(g);assert.ok(quote(g,'relic','utility31').blocked);
    assert.equal(Smith.buy(g,'relic','utility31',0),false);
    delete g.inventory.utility31;assert.equal(g.canChoose('utility31'),false);
    take(g,'utility30');assert.equal(g.canChoose('utility31'),true);take(g,'utility31');
    assert.equal(Haste.blocked(g,'utility31'),'');
    assert.ok(Haste.upgradeBlocked(g,'utility31'));
    g.player.hp=1;g.player.dashCD=10;g.step(.03);
    assert.ok(g.player.dashCD<9.97-1e-6);
  }
});

test('ready-only haste is sampled by repair but not by the active mime finale',()=>{
  const mime=arena('mime','utility06','brokenMask','toyShotgun');mime.points=2;
  assert.ok(mime.learn('focus'));assert.ok(mime.learn('focus'));
  assert.ok(Haste.blocked(mime,'utility06'));
  assert.match(Haste.notice(mime,'utility06'),/현재 보유 기술에도 적용되지 않습니다/);
  mime.spawn('bud',40,40);
  mime.nextEmotion='joy';mime.rng=()=>0;const before=mime.attackInterval;assert.ok(mime.dash());
  assert.ok(mime.attackInterval>before);
  for(let i=0;i<46;i++)mime.step(1/60);
  assert.equal(mime.emotion.count,16);Mime.finish(mime);
  take(mime,'utility24');assert.equal(Haste.blocked(mime,'utility06'),'');
  assert.ok(Haste.upgradeBlocked(mime,'utility06'));
  assert.match(Haste.notice(mime,'utility06'),/찬사받는 피날레 타수에는 적용됩니다/);
  forge(mime);assert.match(quote(mime,'relic','utility06').notice,/현재 보유 기술에도 적용되지 않습니다/);

  const repair=arena('gardener','toolbox','toyShotgun');repair.points=1;
  assert.equal(Haste.blocked(repair,'utility06'),'');take(repair,'utility06');
  assert.ok(repair.learn('focus'));
  const target=repair.spawn('bud',repair.player.x+40,repair.player.y);target.hp=target.max=1000;
  assert.ok(repair.dash());assert.equal(repair.repair.strikeLimit,9);
  forge(repair);assert.equal(quote(repair,'relic','utility06').blocked,'');
});

test('replacing the fixed shotgun immediately restores ordinary haste choices and purchases',()=>{
  const g=arena('mercenary','toyShotgun');g.points=1;forge(g);
  assert.ok(quote(g,'stat','haste').blocked);
  assert.equal(g.canChoose('junk03'),false);
  take(g,'thorn');assert.equal(Haste.status(g).basic,true);
  assert.equal(Haste.notice(g,'junk03'),'');assert.equal(g.canChoose('junk03'),true);
  assert.ok(g.learn('focus'));forge(g);assert.ok(Smith.buy(g,'stat','haste',0));
  take(g,'junk03');assert.equal(g.trinkets.junk03,1);
});

test('shops reject useless pure haste but preserve mixed pendants and actual food-count synergy',()=>{
  const g=arena('bartender','dovlin');g.coins=100;shop(g);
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
    const g=arena('mercenary',id);g.points=1;
    assert.equal(g.canChoose('junk03'),true);assert.ok(g.learn('focus'));
    assert.equal(Haste.notice(g,'junk03'),'');
  }
});
