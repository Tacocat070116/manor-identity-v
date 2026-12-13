import {gameEntry} from './scripts/thornhouse-test-engine.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const read=name=>readFileSync(new URL('./dist/arcade/thornhouse/'+name,import.meta.url),'utf8');

test('coin and shard UI icons encode the selected 16px field cels just once',()=>{
  const encoded=[];
  const document={createElement(tag){
    assert.equal(tag,'canvas');
    return {
      getContext:()=>({fillRect(){}}),
      toDataURL(){encoded.push(this);return 'data:image/png;base64,'+encoded.length}
    };
  }};
  const {artUrl,art}=vm.runInNewContext([read('encore-art.js'),read('scene.js'),
    '({artUrl:ThornScene.artUrl,art:EncoreArt})'].join('\n'),{
    document,Image:class {},ThornGame:{W:512,H:360},ThornDungeon:{}
  });
  for(const [key,kind] of [['coin','coin'],['spark','shard']]){
    const first=artUrl(key);
    assert.equal(encoded.at(-1),art.drop(kind,art.defaults[kind],0));
    assert.equal(encoded.at(-1).width,16);
    assert.equal(encoded.at(-1).height,16);
    art.drop(kind,art.defaults[kind],2);
    assert.equal(artUrl(key),first);
  }
  assert.equal(encoded.length,2);
  assert.match(artUrl('map-anvil'),/^art\/map-anvil\.png/);
  assert.match(artUrl('heart'),/^art\/heart\.png/);
  const html=gameEntry;
  const artAt=html.indexOf('encore-art.js');
  assert.ok(artAt>=0&&artAt<html.indexOf('ui.js'));
  for(const kind of ['coin','shard'])assert.ok(html.includes('id="wallet-'+kind+'"'));
  assert.doesNotMatch(html+read('ui.js'),/art\/(coin|spark)\.png/);
});
