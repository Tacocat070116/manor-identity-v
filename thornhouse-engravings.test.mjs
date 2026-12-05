import assert from 'node:assert/strict';
import test from 'node:test';
import {loadThornhouse, buyTestEngraving} from './scripts/thornhouse-test-engine.mjs';

const {Run, engravings, roster, smith, repair, survivors, grafts, relics} = loadThornhouse(`({
  Run:ThornGame.Run, engravings:ThornEngravings, roster:ThornSurvivors.roster,
  smith:ThornSmith, repair:ThornRepair, survivors:ThornSurvivors, grafts:ThornGrafts, relics:ThornGame.RELICS
})`);

function take(game, id) {
  if (engravings.catalog[id]) return assert.ok(buyTestEngraving(game, smith, id), id);
  game.phase = 'reward';
  game.offers = [id];
  assert.ok(game.choose(id), id);
}

function begin(character) {
  const game = new Run(73);
  game.start(character);
  game.beds = [];
  take(game, roster[character].exclusive);
  return game;
}

test('knight, mercenary and bartender get their own forge engraving and retired items never enter the catalog',()=>{
  assert.deepEqual(Object.keys(engravings.catalog).sort(),['engravedDovlin','immortalHood','roseSword']);
  for(const hero of Object.keys(roster)){
    const g=begin(hero);
    if(hero==='knight')assert.equal(smith.engravingOffer(g).id,'roseSword');
    else if(hero==='mercenary')assert.equal(smith.engravingOffer(g).id,'immortalHood');
    else if(hero==='bartender')assert.equal(smith.engravingOffer(g).id,'engravedDovlin');
    else assert.equal(smith.engravingOffer(g),null);
    for(const id of ['oracleMask','paradiseToolbox','eternalPerfume']){
      assert.equal(relics[id],undefined);assert.equal(g.canChoose(id),false);
      assert.equal(buyTestEngraving(g,smith,id),false);
    }
  }
});

test('engravings cannot enter a reward, a reroll or a forced exclusive slot', () => {
  for (const [character, hero] of Object.entries(roster)) {
    const game = new Run(73);
    game.start(character);
    assert.equal(game.exclusiveOffer, hero.exclusive);
    for (const held of [false, true]) {
      if (held) take(game, hero.exclusive);
      const forced = game.drawRelics({count:3, exclusiveChance:1});
      assert.equal(forced.includes(hero.exclusive), !held);
      for (let n=0; n<120; n++) {
        const first=game.drawRewards(), reroll=game.drawRewards({exclude:first, reuseItems:true});
        assert.ok([...forced, ...first, ...reroll].every(id => !engravings.catalog[id]));
      }
      for (const id of Object.keys(engravings.catalog)) {
        game.phase='reward'; game.offers=[id];
        assert.equal(game.choose(id), false);
      }
    }
  }
});

test('forge rechecks station, phase, ownership, balance and duplicate purchases before charging', () => {
  const g=new Run(33);g.start('knight');g.beds=[];g.room.smith={x:g.player.x,y:g.player.y};
  g.room.clear=true;g.coins=100;g.phase='smith';
  assert.equal(smith.engrave(g,'roseSword'),false);
  take(g,'honorSword');
  assert.equal(smith.engrave(g,'roseSword'),false); // Outside the smith menu.
  g.phase='smith';g.room.clear=false;
  assert.equal(smith.engrave(g,'roseSword'),false);
  g.room.clear=true;g.room.smith.x+=50;
  assert.equal(smith.engrave(g,'roseSword'),false);
  g.room.smith.x-=50;
  assert.equal(smith.engrave(g,'oracleMask'),false);assert.equal(g.coins,100);
  g.coins=99;assert.equal(smith.engrave(g,'roseSword'),false);assert.equal(g.coins,99);
  g.coins=100;
  assert.match(smith.engravingOffer(g).description,/7타/);
  assert.ok(smith.engrave(g,'roseSword'));assert.equal(g.coins,0);
  g.coins=100;const max=g.player.max;
  assert.equal(smith.engrave(g,'roseSword'),false);assert.equal(g.coins,100);assert.equal(g.player.max,max);
  const next=new Run(33);next.start('knight');assert.equal(next.engraving,null);assert.equal(smith.engravingOffer(next).blocked,'전용 유물 필요');
});
