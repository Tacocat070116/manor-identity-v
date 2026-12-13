import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountArcade} from './dist/arcade-lobby.js';
import {gameEntry} from './scripts/thornhouse-test-engine.mjs';

const page=new URL('./dist/arcade/thornhouse/index.html',import.meta.url);
const notice=readFileSync(page,'utf8');
test('MANOR arcade stays available but offers no game launch during the renewal',()=>{
 const wipe={setAttribute(){},remove(){}};
 const doc={documentElement:{dataset:{}},defaultView:{setTimeout,clearTimeout},body:{append(){}},createElement:()=>wipe};
 const root={ownerDocument:doc};
 const leave=mountArcade(root);
 assert.equal(doc.documentElement.dataset.arcade,'on');
 assert.match(root.innerHTML,/<h1>[\s\S]*?아케이드\s*<span class="beta-badge">BETA<\/span><\/h1>/);
 assert.doesNotMatch(root.innerHTML,/돌발전|data-mode|data-game|<a\b|<button\b|arcade\/thornhouse/);
 for(const text of ['심연화원','리뉴얼 중','전투 시스템과 캐릭터를 전면 개편','입장할 수 없습니다']){
   assert.ok(root.innerHTML.includes(text)&&notice.includes(text),text);
 }
 leave();assert.equal(doc.documentElement.dataset.arcade,undefined);
});

test('the original public game URL has only a static notice and a way back to the arcade',()=>{
 assert.doesNotMatch(notice,/<(?:script|button|canvas|iframe|object|embed|form)\b|http-equiv|\bon\w+=|\.js\b/i);
 const links=Array.from(notice.matchAll(/<a\b[^>]*href="([^"]+)"/g),m=>m[1]);
 assert.deepEqual(links,['../../#v=arcade']);
 assert.equal(new URL(links[0],'https://example.org/manor-identity-v/arcade/thornhouse/').pathname,'/manor-identity-v/');
 for(const [,file] of notice.matchAll(/<link [^>]*href="([^"]+)"/g))assert.ok(readFileSync(new URL(file,page)).length>0);
});
test('the paused build remains testable outside the published site',()=>{
 assert.match(gameEntry,/<h1>심연화원<\/h1>/);
 assert.match(gameEntry,/<button\b[^>]*\bid="start"/);
 for(const [,file] of gameEntry.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(readFileSync(new URL(file,page)).length>0,file);
});
