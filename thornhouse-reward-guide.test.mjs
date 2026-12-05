import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

const {Run,RELICS,Grafts,Field,Equip,ThornToolbox,ThornDungeon}=loadThornhouse(
  '({Run:ThornGame.Run,RELICS:ThornGame.RELICS,Grafts:ThornGrafts,Field:ThornFieldRelics,Equip:ThornEquipment,ThornToolbox,ThornDungeon})');
const guide=vm.runInNewContext(readFileSync(new URL('./dist/arcade/thornhouse/reward-guide.js',import.meta.url),'utf8')+'\nThornRewardGuide',{ThornToolbox,ThornDungeon});

test('all attack reward roles and both pickup orders of every attack fusion describe the resulting form',()=>{
  const g=new Run(8);
  const attacks=Object.entries(RELICS).filter(([,r])=>r.category==='attack');
  assert.equal(attacks.length,51);
  for(const toolbox of [0,1]){
    for(const [id,r] of attacks){
      const bag={[id]:1,toolbox},desc=Grafts.describe(RELICS,bag,id);
      const card=guide.forAttack(id,bag,null,desc);
      assert.ok(card.role.includes(' · ')&&card.tip.length>0,r.name);
    }
    for(const recipe of [...Grafts.combos,...Field.recipes]){
      for(const [owned,id] of [[recipe.a,recipe.b],[recipe.b,recipe.a]]){
        g.inventory={[owned]:1,toolbox};
        const fusion=Equip.plan(g,id).recipe??Grafts.potential(g.inventory,id)[0];
        const bag={...g.inventory,[id]:1},description=Grafts.describeCombo(bag,fusion);
        const card=guide.forAttack(id,bag,fusion,description);
        assert.ok(card.role.includes(' · ')&&card.tip.length>0,recipe.name);
        if(recipe.lead){
          const baseRole=guide.forAttack(id,bag,null,RELICS[id].description).role;
          assert.notEqual(card.role,baseRole,recipe.name);
        }
      }
    }
  }
});

test('reward ranges use the proposed weapon and separate normal, lens and toolbox attacks',()=>{
  const g=new Run(1);
  for(const [id,range] of [['atk01','2m · 최대 2.75m'],['atk06','3m · 최대 4m'],['atk07','4.25m · 최대 5.75m']]){
    assert.equal(guide.rangeText(g,{[id]:1}),'자동 조준 '+range);
  }
  assert.equal(guide.rangeText(g,{atk07:1,atk02:1}),guide.rangeText(g,{atk02:1}));
  assert.equal(guide.rangeText(g,{lens:1}),'자동 조준 4m · 최대 5m / 세 번째 공격 자동 조준 4.75m · 최대 6m');
  const bag={toolbox:1,atk07:1,compass:1},ranks={compass:3};
  const {ideal,max}=g.attackRange('atk07',ThornToolbox.reachFor(bag,ranks,1));
  assert.equal(guide.rangeText(g,bag,ranks),'자동 조준 '+ThornDungeon.formatMeters(ideal)+' · 최대 '+ThornDungeon.formatMeters(max));
  assert.equal(guide.forAttack('atk07',bag,null,RELICS.atk07.description).role,'근거리 · 회수 타격');
});
