import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {openFlorabyssLogin} from './dist/florabyss-login.js';

const nonce='a'.repeat(64),state='b'.repeat(64),hash='#nonce='+nonce+'&state='+state;
const page='https://tacocat070116.github.io/manor-identity-v/florabyss-login.html';
const target='https://manor-thornhouse-arcade-beta.tacocat070116.chatgpt.site/google/return';
const config={enabled:true,clientId:'1234-client_1.apps.googleusercontent.com'};
const credential='a-b.test_payload.123';

function browser(fragment=hash){
 const events=[],buttons={},requests=[],options=[],visits=[];
 const view={
  document:{getElementById(id){return buttons[id]??={hidden:true,replaceChildren(){},getBoundingClientRect(){return {width:244}}};}},
  location:{origin:new URL(page).origin,pathname:new URL(page).pathname,search:'',hash:fragment,replace(url){visits.push(url);}},
  history:{replaceState(data,title,url){events.push('clear');assert.equal(url,view.location.pathname);view.location.hash='';}}
 };
 view.top=view;
 const app={view,fetcher:async(url,init)=>{
  events.push('config');requests.push({url,init});return Response.json(config);
 },load:async()=>{
  events.push('google');
  return {
   initialize(data){options.push(data);},
   renderButton(element,data){assert.equal(element,buttons.google);assert.equal(data.width,244);assert.equal(data.locale,'ko');assert.equal(data.text,'signin_with');}
  };
 }};
 return {view,app,events,buttons,requests,options,visits};
}

test('Google-only handoff reads only public configuration after clearing hash and never uses MANOR login',async()=>{
 const b=browser();
 await openFlorabyssLogin(b.app);
 assert.deepEqual(b.events,['clear','config','google']);
 const [{url,init}]=b.requests;
 assert.equal(url,'https://manor-feedback.tacocat070116.chatgpt.site/api/auth/config');
 assert.equal(init.credentials,'omit');
 assert.equal(init.redirect,'error');
 assert.equal(init.cache,'no-store');
 assert.deepEqual(init.headers,{Accept:'application/json'});
 assert.equal(init.body,undefined);
 assert.equal(b.visits.length,0);
 const [google]=b.options;
 assert.equal(google.client_id,config.clientId);
 assert.equal(google.auto_select,false);
 assert.equal(google.ux_mode,'popup');
 assert.equal(google.nonce,nonce);
 google.callback({credential,select_by:'btn',state:'https://example.org'});
 google.callback({credential});
 b.buttons.cancel.onclick();
 assert.deepEqual(b.visits,[target+'#credential='+credential+'&state='+state]);
 assert.equal(b.requests.length,1);
});

test('invalid requests, frames, alternate origins and uncleared fragments never load GIS or redirect',async()=>{
 for(const value of ['',hash+'&next=evil',hash+'&state='+state,hash.replace('state','nonce'),hash.replace('a','A'),hash.slice(0,-1)]){
  const b=browser(value);
  await openFlorabyssLogin(b.app);
  assert.deepEqual(b.visits,[]);
  assert.deepEqual(b.events,['clear']);
 }
 for(const change of [
  v=>{v.top={};},v=>{v.location.origin='https://example.org';},v=>{v.location.pathname='/other';},
  v=>{v.location.search='?next=elsewhere';},v=>{v.history.replaceState=()=>{throw Error();};}
 ]){
  const b=browser();change(b.view);
  await openFlorabyssLogin(b.app);
  assert.deepEqual(b.events,[]);
  assert.deepEqual(b.visits,[]);
 }
});

test('cancel is terminal even during config or an open popup',async()=>{
 for(const wait of [false,true]){
  const b=browser();
  const setup=openFlorabyssLogin(b.app);
  if(wait)await setup;
  b.buttons.cancel.onclick();await setup;
  if(!wait)assert.deepEqual(b.options,[]);
  b.options[0]?.callback({credential});
  assert.deepEqual(b.visits,[target+'#error=cancelled&state='+state]);
 }
});

test('bad config, network errors and malformed credentials can retry without accepting stale callbacks',async()=>{
 for(const fetcher of [
  async()=>Response.json({...config,enabled:false}),
  async()=>Response.json({...config,clientId:'<abc>'}),
  async()=>new Response('error',{status:503}),
  async()=>{throw Error('network');}
 ]){
  const b=browser();
  await openFlorabyssLogin({...b.app,fetcher});
  assert.equal(b.buttons.retry.hidden,false);
  assert.deepEqual(b.events,['clear']);
  assert.deepEqual(b.visits,[]);
 }
 const b=browser();await openFlorabyssLogin(b.app);
 b.options[0].callback({credential:'invalid&state=other'});
 assert.equal(b.buttons.retry.hidden,false);
 await b.buttons.retry.onclick();
 b.options[0].callback({credential});
 assert.deepEqual(b.visits,[]);
 b.options[1].callback({credential});
 assert.deepEqual(b.visits,[target+'#credential='+credential+'&state='+state]);
});

test('portal assets are versioned, use a restricted policy and do not read or write account storage',()=>{
 const html=readFileSync('dist/florabyss-login.html','utf8');
 const js=readFileSync('dist/florabyss-login.js','utf8');
 assert.match(html,/name="referrer" content="no-referrer"/);
 assert.match(html,/script-src 'self' https:\/\/accounts\.google\.com\/gsi\/client;/);
 assert.match(html,/florabyss-login\.js\?v=\w+/);
 assert.match(html,/florabyss-login\.css\?v=\w+/);
 assert.doesNotMatch(js,/localStorage|sessionStorage|\.cookie|console\.|\bimport\b|manor-google-session|postMessage|innerHTML/);
});
