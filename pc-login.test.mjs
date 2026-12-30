import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseStart,launch} from './dist/pc-login.js';

const at=1893438000000, link='https://tacocat070116.github.io/manor-identity-v/pc-login.html';
const state='1'.repeat(64), nonce='a'.repeat(64);
const url=link+'#'+new URLSearchParams({v:'1',port:'52908',at:String(at),state,nonce});
test('only current MANOR desktop attempts with a fixed-site fragment and ephemeral loopback target are accepted',()=>{
  assert.deepEqual(parseStart(url,at),{port:'52908',at,state,nonce});
  for(const bad of [url.replace('https','http'),url.replace('.io/','.io.evil/'),url.replace('#','?'),
    url.replace('52908','443'),url.replace('52908','65536'),url.replace('52908','127.0.0.1:3333'),
    url.replace(state,'x'.repeat(64)),url.replace(nonce,'abcd'),url+'&state='+state,url+'&redirect=https://example.org/']) {
    assert.equal(parseStart(bad,at),null);
  }
  assert.equal(parseStart(url,at+480000),null);
  assert.equal(parseStart(url,at-6000),null);
  assert.doesNotMatch(readFileSync('dist/offline-files.js','utf8'),/pc-login/);
});
function mock() {
  let data;
  const calls=[], events={}, nodes={};
  const obj=()=>({children:[],classList:{add(){}},append(v){this.children.push(v);},remove(){},
    replaceChildren(){this.children=[];},addEventListener(name,f){events[name]=f;},
    getBoundingClientRect(){return {width:320};},submit(){calls.push(this);}});
  const win={location:{href:url,pathname:new URL(url).pathname},history:{replaceState(a,b,c){win.location.href=c;}},
    addEventListener(name,f){events[name]=f;},google:{accounts:{id:{initialize(o){data=o;},renderButton(){}}}}};
  win.top=win;
  const doc={getElementById(id){return nodes[id]??=obj();},head:{append(s){s.onload();}},createElement:obj,body:obj()};
  return {win,doc,calls,events,nodes,clock:()=>at+1,options:()=>data,
    load:async()=>Response.json({enabled:true,clientId:'123-test.apps.googleusercontent.com'})};
}
test('the system browser clears the fragment and only returns one POST to the local app',async()=>{
  const h=mock();await launch(h);
  assert.equal(h.win.location.href,new URL(url).pathname);
  assert.equal(h.options().nonce,nonce);
  h.options().callback({credential:'one.two.three'});
  h.options().callback({credential:'not.sent.again'});
  assert.equal(h.calls.length,1);
  assert.equal(h.calls[0].action,'http://127.0.0.1:52908/manor/complete');
  assert.equal(h.calls[0].method,'post');
  assert.deepEqual(h.calls[0].children.map(e=>[e.name,e.value]),[['state',state],['credential','one.two.three']]);
});
test('frames, cancellation, stale credentials and failed configuration cannot silently log in',async()=>{
  const h=mock();h.win.top={};await launch(h);
  assert.equal(h.options(),undefined);assert.equal(h.calls.length,0);
  const c=mock();await launch(c);c.events.click();c.options().callback({credential:'a.b.c'});
  assert.deepEqual(c.calls[0].children.map(e=>[e.name,e.value]),[['state',state],['cancel','1']]);assert.equal(c.calls.length,1);
  const failed=mock();await launch({...failed,load:async()=>Response.json({enabled:false})});
  assert.equal(failed.calls.length,0);assert.equal(failed.options(),undefined);
  const late=mock();await launch(late);late.events.pagehide();late.options().callback({credential:'a.b.c'});assert.equal(late.calls.length,0);
});
