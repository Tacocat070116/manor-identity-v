import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountArcade} from './dist/arcade-lobby.js';
import {gameEntry} from './scripts/thornhouse-test-engine.mjs';

const page=new URL('./dist/arcade/thornhouse/index.html',import.meta.url);
const notice=readFileSync(page,'utf8');
const gate='https://manor-thornhouse-arcade-beta.tacocat070116.chatgpt.site/';
test('MANOR arcade opens the closed beta through its original same-tab route',()=>{
 const doc={documentElement:{dataset:{}}};
 const root={ownerDocument:doc};
 const leave=mountArcade(root);
 assert.equal(doc.documentElement.dataset.arcade,'on');
 assert.equal(root.innerHTML.trim(),'<a class="px-button px-menu-start" href="./arcade/thornhouse/">심연화원 입장</a>');
 leave();assert.equal(doc.documentElement.dataset.arcade,undefined);
});

test('public game URL sends visitors only to the server gate without collecting credentials',()=>{
 for(const text of ['심연화원','비공개 베타','베타 코드'])assert.ok(notice.includes(text),text);
 assert.doesNotMatch(notice,/<(?:script|button|canvas|iframe|object|embed|form|input)\b|\bon\w+=|\.js\b/i);
 assert.deepEqual([...notice.matchAll(/http-equiv="refresh" content="([^"]+)"/gi)].map(m=>m[1]),['0;url='+gate]);
 const links=Array.from(notice.matchAll(/<a\b[^>]*href="([^"]+)"/g),m=>m[1]);
 assert.deepEqual(links,[gate,'../../#v=arcade']);
 assert.equal(new URL(links[1],'https://example.org/manor-identity-v/arcade/thornhouse/').pathname,'/manor-identity-v/');
 for(const [,file] of notice.matchAll(/<link [^>]*href="([^"]+)"/g))assert.ok(readFileSync(new URL(file,page)).length>0);
 assert.doesNotMatch(readFileSync('dist/offline-files.js','utf8'),/arcade\/thornhouse|chatgpt\.site|fixtures\/thornhouse/);
});
test('the empty-roster fixture remains testable outside the published site',()=>{
 assert.match(gameEntry,/<h1>심연화원<\/h1>/);
 assert.match(gameEntry,/<button\b[^>]*\bid="start"/);
 for(const [,file] of gameEntry.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(readFileSync(new URL(file,page)).length>0,file);
});
