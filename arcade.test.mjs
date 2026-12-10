import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('the standalone Thornhouse entrance includes the start screen and all linked resources',()=>{
 const page=new URL('./dist/arcade/thornhouse/index.html',import.meta.url);
 const html=readFileSync(page,'utf8');
 assert.match(html,/<h1>가시온실<\/h1>/);
 assert.match(html,/<button\b[^>]*\bid="start"/);
 for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
  assert.ok(readFileSync(new URL(file,page)).length>0,file);
 }
});
