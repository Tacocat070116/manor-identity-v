import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {mountArcade} from './dist/arcade-lobby.js';
import {loadThornhouse} from './scripts/thornhouse-test-engine.mjs';

test('the arcade opens with the Thornhouse guide and one working game link',()=>{
 const wipe={setAttribute(){},remove(){}};
 const doc={documentElement:{dataset:{}},defaultView:{setTimeout,clearTimeout},body:{append(){}},createElement:()=>wipe};
 const root={ownerDocument:doc};
 const leave=mountArcade(root);
 assert.equal(doc.documentElement.dataset.arcade,'on');
 assert.doesNotMatch(root.innerHTML,/돌발전|data-mode|data-game|target="_blank"/);
 assert.match(root.innerHTML,/<h1>[\s\S]*?아케이드\s*<span class="beta-badge">BETA<\/span><\/h1>/);
 assert.deepEqual([...root.innerHTML.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['./arcade/thornhouse/']);
 for(const {name} of Object.values(loadThornhouse('ThornSurvivors.roster')))assert.ok(root.innerHTML.includes(name),name);
 const page=new URL('./dist/arcade/thornhouse/index.html',import.meta.url);
 const html=readFileSync(page,'utf8');
 assert.match(html,/<h1>가시온실<\/h1>/);
 assert.match(html,/<button\b[^>]*\bid="start"/);
 for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g))assert.ok(readFileSync(new URL(file,page)).length>0,file);
 leave();assert.equal(doc.documentElement.dataset.arcade,undefined);
});
