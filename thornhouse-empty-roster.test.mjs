import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {gameEntry,loadThornhouse,loadCombatHarness} from './scripts/thornhouse-test-engine.mjs';

const base=new URL('./dist/arcade/thornhouse/',import.meta.url);
const names=['gardener','perfumer','mercenary','knight','mime','bartender'];
const retired=['toolbox','perfume','hood','honorSword','brokenMask','dovlin','shears',
  'immortalHood','roseSword','engravedDovlin'];
const {party,Run,RELICS,smith}=loadThornhouse('({party:ThornSurvivors,...ThornGame,smith:ThornSmith})');

test('no registered, scheduled, hidden or default character can start an expedition',()=>{
  const g=new Run(272);
  assert.equal(party.defaultId,null);
  assert.deepEqual(Object.keys(party.roster),[]);
  assert.deepEqual(Object.keys(party.upcoming),[]);
  assert.equal(g.start(),false);
  for(const key of [...names,'testActor','__proto__','toString',null,{},['gardener']]){
    assert.equal(party.isPlayable(key),false);
    assert.equal(g.start(key),false);
  }
  assert.equal(g.character,null);
  assert.equal(g.phase,'title');
  assert.equal(g.dash(),false);
  assert.equal(g.events.length,0);
  assert.equal(g.offers.length,0);
  assert.match(gameEntry,/<button\b[^>]*id="start"[^>]*\bdisabled\b/);
});

test('removed relics cannot be rolled or forced into a reward, upgrade or engraving',()=>{
  const g=new Run(93);
  assert.equal(Object.hasOwn(smith,'engrave'),false);
  assert.equal(Object.hasOwn(party,'exclusives'),false);
  const pool=g.drawRelics({count:1000});
  assert.ok(pool.length>100);
  assert.ok(Object.values(RELICS).every(entry=>entry.category!=='character'));
  const inventory=JSON.stringify(g.inventory);
  g.phase='reward';
  for(const key of [...retired,'__proto__','constructor']){
    assert.equal(Object.hasOwn(RELICS,key),false);
    assert.equal(pool.includes(key),false);
    assert.equal(g.canChoose(key),false);
    g.offers=[key];
    assert.equal(g.choose(key),false);
    assert.equal(JSON.stringify(g.inventory),inventory);
  }
  g.phase='smith';g.room.clear=true;g.room.smith={x:g.player.x,y:g.player.y};g.coins=1000;
  assert.ok(smith.near(g));
  for(const key of retired){
    g.inventory[key]=1;
    assert.equal(smith.options(g,'relic').some(o=>o.id===key),false);
    assert.equal(smith.buy(g,'relic',key,0),false);
    delete g.inventory[key];
  }
  assert.equal(g.coins,1000);
});

test('the combat fixture is isolated and never supplies a fallback to another run',()=>{
  const {Run:FixtureRun}=loadCombatHarness('ThornGame');
  const sample=new FixtureRun(86);
  assert.equal(sample.start(),true);
  assert.ok(sample.offers.length>0);
  assert.equal(new Run(86).start(),false);
  assert.equal(loadThornhouse('new ThornGame.Run(86).start()'),false);
});

test('no retired modules or portrait, animation, skill or item files remain',()=>{
  const files=readdirSync(new URL('art/',base));
  const removed=[...names,...retired,'honor-heart','air-support'];
  for(const id of removed)assert.ok(!files.some(file=>file===id+'.png'||file.startsWith(id+'-')),id);
  for(const name of ['knight','mime','mercenary','dovlin','toolbox','emergency-repair','engravings',
      'knight-effects','mime-effects','mercenary-effects','dovlin-effects','character-profile',
      'character-detail-view','character-skill-guide-a','character-skill-guide-b','character-tooltips']){
    assert.ok(!existsSync(new URL(name+'.js',base)),name);
    assert.ok(!gameEntry.includes('"'+name+'.js'),name);
  }
  for(const file of readdirSync(base).filter(f=>f.endsWith('.js'))){
    const src=readFileSync(new URL(file,base),'utf8');
    assert.doesNotMatch(src,/\b(?:ThornKnight|ThornDovlin|ThornMime|ThornMercenary|ThornRepair|ThornEngravings|testActor)\b/,file);
  }
});
