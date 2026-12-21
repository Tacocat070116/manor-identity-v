import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {openFlorabyssLogin} from './dist/florabyss-login.js';
import {completeGoogleReturn} from './dist/google-return.js';

const nonce='a'.repeat(64),state='b'.repeat(64),hash='#nonce='+nonce+'&state='+state;
const page='https://tacocat070116.github.io/manor-identity-v/florabyss-login.html';
const back=new URL('google-return.html',page).href;
const target='https://manor-thornhouse-arcade-beta.tacocat070116.chatgpt.site/google/return';
const config={enabled:true,clientId:'1234-client_1.apps.googleusercontent.com'};
const credential='a-b.test_payload.123';
const key='florabyss.redirect.v1';

function browser(fragment=hash){
 const events=[],buttons={},requests=[],visits=[],store=new Map([['manor-google-redirect','unrelated']]);
 const view={
  document:{getElementById(id){return buttons[id]??={hidden:true,classList:{add(){}}}},querySelector:()=>null},
  sessionStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)},
  location:{origin:new URL(page).origin,pathname:new URL(page).pathname,search:'',hash:fragment,replace(url){visits.push(url);}},
  history:{replaceState(data,title,url){events.push('clear');assert.equal(url,view.location.pathname);view.location.hash='';}}
 };
 view.top=view;
 const app={view,fetcher:async(url,init)=>{events.push('config');requests.push({url,init});return Response.json(config)}};
 const finish=async(fragment,change=()=>{})=>{
  view.location.pathname=new URL(back).pathname;
  view.location.hash=fragment;
  change(view);
  await completeGoogleReturn({...view,view,load:()=>{events.push('manor');throw Error()}});
  assert.equal(view.location.hash,'');
  assert.equal(events.includes('manor'),false);
  assert.equal(store.get('manor-google-redirect'),'unrelated');
 };
 return {view,app,events,buttons,requests,visits,store,finish};
}
test('uses a same-tab ID-only request and the exact registered callback, no MANOR login or saved credentials',async()=>{
 const b=browser();
 await openFlorabyssLogin(b.app);
 assert.deepEqual(b.events,['clear','config']);
 const [{url,init}]=b.requests;
 assert.equal(url,'https://manor-feedback.tacocat070116.chatgpt.site/api/auth/config');
 assert.equal(init.credentials,'omit');
 assert.equal(init.redirect,'error');
 assert.equal(init.cache,'no-store');
 assert.deepEqual(init.headers,{Accept:'application/json'});
 assert.equal(init.body,undefined);
 const auth=new URL(b.visits[0]);
 assert.equal(auth.origin+auth.pathname,'https://accounts.google.com/o/oauth2/v2/auth');
 const relay=auth.searchParams.get('state');
 assert.match(relay,/^fb1_[a-f0-9]{64}$/);
 assert.deepEqual(Object.fromEntries(auth.searchParams),{client_id:config.clientId,redirect_uri:back,response_type:'id_token',
  response_mode:'fragment',scope:'openid',state:relay,nonce,prompt:'select_account'});
 assert.deepEqual(Object.keys(JSON.parse(b.store.get(key))).sort(),['at','gameState','state']);
 const fragment='#id_token='+credential+'&state='+relay+'&next=https://other.example/';
 await b.finish(fragment);
 assert.deepEqual(b.visits.slice(1),[target+'#state='+state+'&credential='+credential]);
 assert.equal(b.store.has(key),false);
 await b.finish(fragment);
 assert.equal(b.visits.length,2);
});
test('invalid start requests, frames, alternate origins, and uncleared fragments never start login',async()=>{
 for(const value of ['',hash+'&next=evil',hash+'&state='+state,hash.replace('state','nonce'),hash.replace('a','A'),hash.slice(0,-1)]){
  const b=browser(value);await openFlorabyssLogin(b.app);
  assert.deepEqual(b.visits,[]);assert.deepEqual(b.events,['clear']);
 }
 for(const change of [v=>{v.top={}},v=>{v.location.origin='https://example.org'},v=>{v.location.pathname='/other'},
  v=>{v.location.search='?next=elsewhere'},v=>{v.history.replaceState=()=>{throw Error()}}]){
  const b=browser();change(b.view);await openFlorabyssLogin(b.app);
  assert.deepEqual(b.requests,[]);assert.deepEqual(b.visits,[]);
 }
});
test('game callback is tab-bound, time-limited and single-use and rejects mixed or duplicated credentials',async()=>{
 for(const extra of ['&id_token=x.y.z','&state=X','&iss=bad','&error=access_denied','&access_token=forbidden','&code=other','&iss=x&iss=y']){
  const b=browser();await openFlorabyssLogin(b.app);
  const relay=new URL(b.visits[0]).searchParams.get('state');
  await b.finish('#id_token='+credential+'&state='+relay+extra);
  assert.equal(b.visits.length,1);
 }
 for(const change of [v=>{v.top={}},v=>{v.location.origin='https://example.org'},v=>{v.location.search='?next=x'},
  v=>v.sessionStorage.removeItem(key),v=>v.sessionStorage.setItem(key,'{}'),
  v=>v.sessionStorage.setItem(key,JSON.stringify({...JSON.parse(v.sessionStorage.getItem(key)),at:Date.now()-310000})),
  v=>{v.sessionStorage.removeItem=()=>{}},v=>{v.location.pathname='/other'}]){
  const b=browser();await openFlorabyssLogin(b.app);
  const relay=new URL(b.visits[0]).searchParams.get('state');
  await b.finish('#id_token='+credential+'&state='+relay,change);
  assert.equal(b.visits.length,1);
 }
});
test('cancel terminates a pending config request, and Google cancellation returns no credentials',async()=>{
 const b=browser(),start=openFlorabyssLogin(b.app);
 b.buttons.cancel.onclick();await start;
 assert.deepEqual(b.visits,[target+'#error=cancelled&state='+state]);
 const c=browser();await openFlorabyssLogin(c.app);
 await c.finish('#error=access_denied&state='+new URL(c.visits[0]).searchParams.get('state'));
 assert.equal(c.visits[1],target+'#state='+state+'&error=cancelled');
});
test('bad public config or unavailable per-tab storage can be retried without opening another window',async()=>{
 for(const fetcher of [async()=>Response.json({...config,enabled:false}),async()=>Response.json({...config,clientId:'<abc>'}),
  async()=>new Response('error',{status:503}),async()=>{throw Error('network')}]){
  const b=browser();let first=true;
  await openFlorabyssLogin({...b.app,fetcher:(...args)=>first?fetcher():b.app.fetcher(...args)});
  assert.deepEqual(b.visits,[]);assert.equal(b.buttons.retry.hidden,false);
  first=false;await b.buttons.retry.onclick();assert.equal(b.visits.length,1);
 }
 const b=browser();b.view.sessionStorage.setItem=()=>{throw Error()};
 await openFlorabyssLogin(b.app);assert.equal(b.visits.length,0);assert.equal(b.buttons.retry.hidden,false);
});
test('portal assets are versioned and load no third-party login scripts or extra windows',()=>{
 for(const name of ['florabyss-login','google-return']){
  const html=readFileSync('dist/'+name+'.html','utf8'),js=readFileSync('dist/'+name+'.js','utf8');
  const version=createHash('sha256').update(js).digest('hex').slice(0,12);
  assert.ok(html.includes(name+'.js?v='+version));
  assert.match(html,/name="referrer" content="no-referrer"/);
  assert.match(html,/script-src 'self';/);
  assert.doesNotMatch(js,/localStorage|\.cookie|console\.|manor-google-session|postMessage|innerHTML|\.open\(|ux_mode|gsi\/client/);
 }
});
