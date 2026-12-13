import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const root=new URL('./dist/arcade/thornhouse/',import.meta.url);
const scripts=['character-skill-guide-a.js','character-skill-guide-b.js','character-profile.js'];
const code=scripts.map(file=>readFileSync(new URL(file,root),'utf8')).join('\n');
const {Run,profile,roster}=loadThornhouse(code+'\n;({Run:ThornGame.Run,profile:ThornCharacterProfile,roster:ThornSurvivors.roster})');
const rows=entries=>Object.fromEntries(entries);

test('each survivor previews starting equipment and usable, separate specialty skill details',()=>{
  for(const [id,hero] of Object.entries(roster)){
    const data=profile.read(id);
    assert.equal(data.name,hero.name);
    assert.equal(data.live,false);
    assert.equal(rows(data.stats)['방어력 관통'],'0');
    assert.equal(rows(data.stats)['체력'],'100 / 100 HP');
    assert.equal(data.skills[0].name,'가시 씨앗');
    assert.equal(rows(data.skills[0].facts)['다음 공격의 자동 조준'],'4m');
    assert.equal(rows(data.skills[0].facts)['다음 공격의 최대 사거리'],'5m');
    assert.equal(data.skills[1].name,'데하');
    assert.ok(data.skills.length>2);
    for(const card of data.skills){
      for(const text of [card.name,card.kind,card.description,card.unlock,...card.facts.flat()]){
        assert.equal(typeof text,'string');
        assert.ok(text.length);
        assert.doesNotMatch(text,/NaN|undefined/);
      }
    }
  }
  const facts=(id,skill)=>rows(profile.read(id).skills.find(card=>card.name===skill).facts);
  assert.equal(facts('gardener','회복과 보호막')['체력 회복'],'6.25 HP');
  assert.match(facts('gardener','회복과 보호막')['보호막'],/^12\.5 HP/);
  assert.equal(facts('mercenary','굳은 의지')['두건 획득 시'],'최대 체력 +50 HP · 50 HP 회복');
  assert.match(facts('mercenary','굳은 의지')['전투 중 회복'],/마다 6\.25 HP$/);
  assert.match(facts('mercenary','폭발과 화상')['자신이 폭발에 맞으면'],/^기본 피해 12\.5 HP/);
  assert.match(facts('knight','명예로운 심장')['방어량'],/최대 25 HP/);
  assert.equal(facts('mime','진실 혹은 거짓')['석고 체력'],'50 HP');
  assert.equal(profile.read('__proto__'),null);
});

test('a current profile uses the same resources, modifiers, range and exclusive skill as its run',()=>{
  const game=new Run(419);
  game.start('mercenary');
  Object.assign(game.player,{hp:2.625,max:6,power:3.2,interval:.31});
  Object.assign(game.talents,{aim:3,breath:2,stride:1});
  Object.assign(game.inventory,{hood:1,amber:1,toyShotgun:1});
  game.shotgunColor='red';
  game.talents.penetration=3;
  const data=profile.read('mercenary',game),stats=rows(data.stats);
  assert.ok(data.live);
  assert.equal(stats['체력'],'65.625 / 150 HP');
  assert.equal(stats['방어력 관통'],'0.9');
  assert.equal(stats['공격력'],String(Number(game.attackPower.toFixed(2))));
  assert.equal(stats['일반 공격 속도'],'1.21회/초 · 장전 제외');
  assert.equal(stats['이동 속도'],'약 2.66m/초');
  assert.equal(stats['스킬 가속'],Number(((1/game.cooldownFactor-1)*100).toFixed(2))+'%');
  assert.equal(rows(data.skills[0].facts)['다음 공격의 최대 사거리'],'3m');
  assert.equal(data.skills[1].unlock,'전용 유물로 대체됨');
  assert.equal(profile.read('knight',game).live,false);
  assert.equal(rows(profile.read('knight',game).stats)['체력'],'100 / 100 HP');
  game.phase='title';
  assert.equal(profile.read('mercenary',game).live,false);
  assert.equal(game.player.hp,2.625);
});

test('reading a profile preserves game state, random sequence and event stream',()=>{
  const a=new Run(77),b=new Run(77);
  a.start('perfumer');b.start('perfumer');
  const snapshot=JSON.stringify(a);
  for(const id of Object.keys(roster))profile.read(id,a);
  assert.equal(JSON.stringify(a),snapshot);
  assert.equal(a.rng(),b.rng());
});

test('live range follows melee reach and the third lens volley',()=>{
  const game=new Run(33);
  game.start('gardener');
  Object.assign(game.inventory,{lens:1,toolbox:1});
  const distance=()=>rows(profile.read('gardener',game).skills[0].facts)['다음 공격의 최대 사거리'];
  assert.equal(distance(),'약 1.15m');
  game.player.volley=2;
  assert.equal(distance(),'1.5m');
  delete game.inventory.toolbox;
  assert.equal(distance(),'6m');
});
