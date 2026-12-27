import * as synergyModel from './dist/synergy-model.js';
import * as themeUI from './dist/themes.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import os from 'node:os';
import path from 'node:path';
import {execFileSync,spawnSync} from 'node:child_process';
import * as releaseUI from './dist/releases.js';
import * as model from './dist/model.js';
import {validateReleaseLog,validateReleaseUpdate,refreshPackage,releaseDigest} from './scripts/release-tools.mjs';
const read=path=>JSON.parse(fs.readFileSync('dist/'+path,'utf8'));
const log=read('releases.json');

test('unannounced deployments preserve the complete public history',()=>{
 validateReleaseUpdate(log,structuredClone(log));
 const edited=structuredClone(log);edited.releases[0].changes[0].text+=' changed';
 assert.throws(()=>validateReleaseUpdate(edited,log),/공지 대기/);
 const removed=structuredClone(log);removed.releases.pop();
 assert.throws(()=>validateReleaseUpdate(removed,log),/공지 대기/);
});

test('release validation rejects stage changes, stale versions and lost history',()=>{
 validateReleaseLog(log,JSON.parse(fs.readFileSync('package.json')).version);
 assert.equal(log.stage,'STABLE');
 assert.throws(()=>validateReleaseLog({...log,stage:'unknown'},log.version),/공개 단계/);
 assert.throws(()=>validateReleaseLog({...log,stage:'BETA'},log.version),/공개 단계/);
 const changed=structuredClone(log);delete changed.releases[0].stage;
 assert.throws(()=>validateReleaseLog(changed,log.version),/공개 단계/);
 const mixed=structuredClone(log);mixed.releases.at(-1).stage='STABLE';
 assert.throws(()=>validateReleaseLog(mixed,log.version),/정식 공개/);
 assert.throws(()=>validateReleaseLog(log,'0.0.0'),/버전/);
 const older={...log,version:'0.0.0'};assert.throws(()=>validateReleaseUpdate(older,log),/버전/);
 const next=structuredClone(log),parts=next.version.split('.').map(Number);parts[2]++;
 next.version=parts.join('.');next.releases.unshift({id:'test-update',stage:'STABLE',version:next.version,date:log.releases[0].date,title:'새 업데이트',changes:[{type:'수정',text:'오류 수정'}],commits:[]});
 validateReleaseLog(next,next.version);validateReleaseUpdate(next,log);
 next.releases.pop();assert.throws(()=>validateReleaseUpdate(next,log),/삭제/);
});

test('owner-requested copy edits apply only to the exact recorded text revision',()=>{
 const edited=structuredClone(log);
 edited.historyNote='한국 시간 기준 변경 기록입니다.';
 edited.releases[0].title='공지 문구 정리';
 edited.releases[0].changes[0].text='변경 대상과 결과를 간결하게 표시했습니다.';
 const record=current=>({requestedBy:'owner',reason:'공지 문구 교정 요청',noAnnouncement:true,version:log.version,beforeSha256:releaseDigest(log),afterSha256:releaseDigest(current)});
 const copyEdits=[record(edited)];
 assert.throws(()=>validateReleaseUpdate(edited,log),/공지 대기/);
 validateReleaseUpdate(edited,log,{copyEdits});
 const later=structuredClone(edited);later.releases[0].changes[0].text+=' 기록되지 않은 수정';
 assert.throws(()=>validateReleaseUpdate(later,log,{copyEdits}),/공지 대기/);
 assert.throws(()=>validateReleaseUpdate(edited,log,{copyEdits:[{...record(edited),noAnnouncement:false}]}),/공지 대기/);
 for(const mutate of [
  current=>current.releases.pop(),
  current=>current.releases.reverse(),
  current=>current.releases[0].changes.pop(),
  current=>current.releases[0].changes[0].type='삭제',
  current=>current.releases[0].date='2026-10-01',
  current=>current.openedAt='2026-10-01',
  current=>current.releases[0].commits.push('a'.repeat(40)),
 ]){
  const invalid=structuredClone(edited);mutate(invalid);
  assert.throws(()=>validateReleaseUpdate(invalid,log,{copyEdits:[record(invalid)]}),/문구 교정/);
 }
});

test('owner-requested omissions require exact original items and preserve the remaining history',()=>{
 const previous=structuredClone(log);
 previous.releases[0].changes.unshift({type:'개선',text:'내부 검증 절차만 기록한 항목'});
 const edited=structuredClone(previous);edited.releases[0].changes.shift();
 const removal={releaseId:previous.releases[0].id,changeIndex:0,before:previous.releases[0].changes[0],reason:'이용자에게 불필요한 내부 작업 설명 제외 요청'};
 const record=current=>({requestedBy:'owner',reason:'공지에서 내부 작업 설명 제외 요청',noAnnouncement:true,version:previous.version,beforeSha256:releaseDigest(previous),afterSha256:releaseDigest(current),removedChanges:[structuredClone(removal)]});
 const valid=record(edited);
 validateReleaseUpdate(edited,previous,{copyEdits:[valid]});
 for(const mutate of [
  entry=>delete entry.removedChanges,
  entry=>entry.removedChanges[0].changeIndex++,
  entry=>entry.removedChanges[0].changeIndex=-1,
  entry=>entry.removedChanges[0].releaseId='unknown-release',
  entry=>entry.removedChanges[0].before.text='다른 원문',
  entry=>entry.removedChanges[0].reason='',
  entry=>entry.removedChanges.push(structuredClone(removal)),
 ]){
  const invalid=structuredClone(valid);mutate(invalid);
  assert.throws(()=>validateReleaseUpdate(edited,previous,{copyEdits:[invalid]}),/문구 교정/);
 }
 for(const mutate of [
  current=>current.releases[0].changes.pop(),
  current=>current.releases[0].changes[0].type='삭제',
  current=>current.releases.pop(),
  current=>current.releases.reverse(),
  current=>current.releases[0].date='2026-10-01',
  current=>current.releases[0].commits.push('a'.repeat(40)),
 ]){
  const invalid=structuredClone(edited);mutate(invalid);
  assert.throws(()=>validateReleaseUpdate(invalid,previous,{copyEdits:[record(invalid)]}),/문구 교정/);
 }
 assert.throws(()=>validateReleaseUpdate(edited,previous,{copyEdits:[{...valid,requestedBy:'other'}]}),/공지 대기/);
 assert.throws(()=>validateReleaseUpdate(edited,previous,{copyEdits:[{...valid,noAnnouncement:false}]}),/공지 대기/);
});

function consolidationFixture(){
 const opening={id:'opening',version:null,date:'2026-10-16',title:'베타 공개',changes:[{type:'추가',text:'도감을 공개했습니다.'}],commits:['a'.repeat(40)]};
 const feature={id:'original-feature',version:'1.9.0',date:'2026-10-17',title:'검색 추가',changes:[{type:'추가',text:'캐릭터 검색을 추가했습니다.'}],commits:['b'.repeat(40)]};
 const fix={id:'original-fix',version:'1.9.1',date:'2026-10-17',title:'버튼 수정',changes:[{type:'수정',text:'v1.9.0의 버튼을 원래 위치로 복원했습니다.'}],commits:['c'.repeat(40)]};
 const before={stage:'BETA',version:'1.9.1',openedAt:'2026-10-16',historyNote:'한국 시간 기준입니다.',historySource:{openingDeployment:'original-deployment'},releases:[fix,feature,opening]};
 const after={...structuredClone(before),version:'1.1.0',releases:[{id:'beta-1-1-0',version:'1.1.0',date:'2026-10-17',title:'검색·버튼 개선',changes:[...feature.changes,...fix.changes],commits:[...feature.commits,...fix.commits]},{...opening,version:'1.0.0'}]};
 const groups=after.releases.map((release,index)=>({id:release.id,version:release.version,date:release.date,title:release.title,sourceIds:index?['opening']:['original-feature','original-fix']}));
 const record=current=>({requestedBy:'owner',noAnnouncement:true,reason:'같은 날 공지 통합과 버전 재정렬 요청',grouping:'same-day-asia-seoul',beforeVersion:before.version,afterVersion:current.version,beforeSha256:releaseDigest(before),afterSha256:releaseDigest(current),groups:structuredClone(groups),versionReferenceEdits:[]});
 return {before,after,record};
}

test('a requested consolidation permits only its recorded version reduction',()=>{
 const {before,after,record}=consolidationFixture();
 validateReleaseLog(after,after.version);
 assert.throws(()=>validateReleaseUpdate(after,before),/버전/);
 validateReleaseUpdate(after,before,{consolidations:[record(after)]});
 for(const invalid of [{...record(after),noAnnouncement:false},{...record(after),requestedBy:'other'},{...record(after),beforeSha256:'0'.repeat(64)}]){
  assert.throws(()=>validateReleaseUpdate(after,before,{consolidations:[invalid]}),/버전/);
 }
 const later=structuredClone(after);later.releases[0].changes[0].text+=' 기록되지 않은 수정';
 assert.throws(()=>validateReleaseUpdate(later,before,{consolidations:[record(after)]}),/버전/);
});

test('consolidation cannot lose, duplicate, retype or move history across dates',()=>{
 const {before,after,record}=consolidationFixture();
 for(const mutate of [
  current=>current.releases[0].changes.pop(),
  current=>current.releases[0].changes.push(current.releases[0].changes[0]),
  current=>current.releases[0].changes[0].type='삭제',
  current=>current.releases[0].commits.pop(),
  current=>current.releases[0].date='2026-10-18',
  current=>current.openedAt='2026-10-15',
  current=>current.historySource.openingDeployment='another-deployment',
 ]){
  const invalid=structuredClone(after);mutate(invalid);
  assert.throws(()=>validateReleaseUpdate(invalid,before,{consolidations:[record(invalid)]}),/통합/);
 }
 const duplicated=record(after);duplicated.groups[0].sourceIds=['original-feature','original-feature'];
 assert.throws(()=>validateReleaseUpdate(after,before,{consolidations:[duplicated]}),/통합/);
 const wrongDate=record(after);wrongDate.groups[0].date='2026-10-18';
 assert.throws(()=>validateReleaseUpdate(after,before,{consolidations:[wrongDate]}),/통합/);
});

test('consolidated notes adjust old version references only with an exact copy record',()=>{
 const {before,after,record}=consolidationFixture();
 const original=after.releases[0].changes[1].text;
 after.releases[0].changes[1]={type:'수정',text:'버튼을 원래 위치로 복원했습니다.'};
 const edit=record(after);
 assert.throws(()=>validateReleaseUpdate(after,before,{consolidations:[edit]}),/통합/);
 edit.versionReferenceEdits=[{sourceId:'original-fix',changeIndex:0,before:original,after:after.releases[0].changes[1].text,reason:'통합 후 이전 번호 대신 복원 대상을 표시'}];
 validateReleaseUpdate(after,before,{consolidations:[edit]});
 const missing=structuredClone(edit);missing.versionReferenceEdits[0].before='다른 원문';
 assert.throws(()=>validateReleaseUpdate(after,before,{consolidations:[missing]}),/통합/);
});

test('history lists every entry, searches with type filters and escapes text',()=>{
 const all=releaseUI.releaseNotesList(log);
 assert.equal((all.match(/<article class="panel release-card/g)||[]).length,log.releases.length);
 assert.ok(all.includes('BETA 오픈'));assert.ok(all.includes('BETA v1.13.0'));
 assert.ok(all.includes('>v'+log.version+'<'));assert.ok(!all.includes('BETA v'+log.version));
 assert.ok(!all.includes('<h3'));
 assert.equal((all.match(/class="release-kind"/g)||[]).length,log.releases.reduce((sum,release)=>sum+release.changes.length,0),'every patch item keeps its change-type badge');
 const removals=releaseUI.selectReleases(log,{type:'삭제'});assert.ok(removals.length>0);
 assert.ok(removals.every(release=>release.changes.some(change=>change.type==='삭제')));
 assert.ok(releaseUI.releaseNotesList(log,{type:'삭제'}).includes('data-kind="삭제"'));
 assert.ok(releaseUI.releaseNotesPage(log,{query:'',type:'삭제'},{icon:()=>''}).includes('<option value="삭제" selected>삭제</option>'));
 assert.equal(releaseUI.selectReleases(log,{query:'BETA v'+log.version}).length,0);
 assert.equal(releaseUI.selectReleases(log,{query:'v'+log.version})[0].version,log.version);
 assert.ok(releaseUI.selectReleases(log,{query:'BETA v1.13.0'}).some(r=>r.version==='1.13.0'));
 const matches=releaseUI.selectReleases(log,{query:'상성',type:'데이터'});assert.ok(matches.length>0);
 assert.ok(matches.every(release=>release.changes.some(change=>change.type==='데이터')));
 assert.ok(releaseUI.releaseNotesList(log,{query:'존재하지않는검색어12345'}).includes('일치하는 업데이트가 없습니다'));
 const dirty=structuredClone(log);dirty.releases[0].title='<script>hidden-title-probe</script>';dirty.releases[0].changes[0].text='<img onerror="oops">';
 const html=releaseUI.releaseNotesList(dirty);assert.ok(!html.includes('<script>'));assert.ok(!html.includes('<img onerror'));assert.ok(!html.includes('hidden-title-probe'));assert.ok(html.includes('&lt;img onerror='));
 assert.equal(releaseUI.selectReleases(dirty,{query:'hidden-title-probe'}).length,0,'hidden titles must not produce results absent from displayed content');
});

function manorRuntime(hash){
 const nodes=new Map(),handlers={},windowHandlers={},fetches=[],views=[],recoveryMounts=[],arcadeMounts=[],redirects=[];let recoveryDisposals=0,arcadeDisposals=0;
 const node=()=>({innerHTML:'',textContent:'',dataset:{},classList:{add(){},remove(){},toggle(){}},addEventListener(){}});
 const context={mountSeasonalEffects:()=>({refresh(){}}),createPreferenceSync:()=>({start(){},prepare(){},message:()=>'브라우저에 저장됩니다.'}),...themeUI,...model,...releaseUI,console,URL,URLSearchParams,Intl,Set,Map,Date,Math,Object,Number,String,JSON,Error,Array,Promise,setTimeout,clearTimeout,
  document:{documentElement:{dataset:{}},querySelector(selector){if(!nodes.has(selector))nodes.set(selector,node());return nodes.get(selector);},addEventListener(type,handler){handlers[type]=handler;}},
  window:{addEventListener(type,handler){windowHandlers[type]=handler;},scrollTo(){}},location:{hash,replace:url=>redirects.push(url)},localStorage:{getItem(){return null;}},matchMedia:()=>({matches:false}),
  mountRecoveryPage:root=>{recoveryMounts.push(root);return ()=>recoveryDisposals++;},
  mountArcade:root=>{arcadeMounts.push(root);return ()=>arcadeDisposals++;},
  mountNavigation:()=>({update:({view})=>views.push(view)}),mountHeroCarousel:()=>()=>{},createCarouselSession:()=>({}),carouselItems:()=>[],
  fetch:async url=>{fetches.push(url);return {ok:true,json:async()=>read(url.split('?')[0])};}
 };
 const source=fs.readFileSync('dist/app.js','utf8').replace(/^import[^\n]*\n/gm,'').replace(/\nboot\(\);\s*$/,'');
 Object.assign(context,synergyModel,{mountResearchHighlights:()=>()=>{}});context.loadFeature=async()=>context;vm.runInNewContext(source+'\nglobalThis.app={boot,readRoute,render};',context);
 return {nodes,handlers,windowHandlers,fetches,views,recoveryMounts,recoveryDisposals:()=>recoveryDisposals,arcadeMounts,arcadeDisposals:()=>arcadeDisposals,redirects,context};
}

test('Arcade bookmarks and in-page navigation mount the MANOR lobby and dispose it on leaving',async()=>{
 const bookmark=manorRuntime('#v=arcade');
 await bookmark.context.app.boot();
 assert.deepEqual(bookmark.redirects,[]);
 assert.equal(bookmark.context.location.hash,'#v=arcade');
 assert.equal(bookmark.context.document.title,'아케이드 · MANOR');
 assert.deepEqual(bookmark.views,['arcade']);
 assert.doesNotMatch(bookmark.nodes.get('#header').innerHTML,/data-view="arcade"|href="#v=arcade"|아케이드 베타|icon-gamepad/);
 assert.deepEqual(bookmark.arcadeMounts,[bookmark.nodes.get('#page-body')]);
 bookmark.context.location.hash='#v=patchnotes';bookmark.context.app.readRoute();await bookmark.context.app.render();
 assert.equal(bookmark.arcadeDisposals(),1);

 const guide=manorRuntime('#v=patchnotes');
 await guide.context.app.boot();
 guide.context.location.hash='#v=arcade';
 guide.windowHandlers.hashchange();
 await new Promise(setImmediate);
 assert.deepEqual(guide.redirects,[]);
 assert.deepEqual(guide.views,['patchnotes','arcade']);
 assert.equal(guide.context.document.title,'아케이드 · MANOR');
 assert.deepEqual(guide.arcadeMounts,[guide.nodes.get('#page-body')]);
 guide.context.location.hash='#v=patchnotes';guide.windowHandlers.hashchange();
 await new Promise(setImmediate);
 assert.equal(guide.arcadeDisposals(),1);
 assert.equal(guide.context.document.title,'MANOR 업데이트 · MANOR');
});

test('patchnotes deep link, shared version, filters and return navigation work in the app',async()=>{
 const {nodes,handlers,fetches,views,recoveryMounts,recoveryDisposals,context}=manorRuntime('#v=patchnotes');
 await context.app.boot();
 assert.equal(context.document.title,'MANOR 업데이트 · MANOR');
 for(const selector of ['#header','#footer','#page-body']){
  const html=nodes.get(selector).innerHTML;
  assert.ok(html.includes('>v'+log.version+'<'),selector);
  assert.ok(!html.includes('BETA v'+log.version),selector);
 }
 const header=nodes.get('#header').innerHTML;
 assert.equal((header.match(/class="nav-item /g)||[]).length,7,'desktop and mobile share all seven categories');
 assert.ok(header.includes('href="#v=recovery"'));
 assert.ok(header.includes('data-action="latest-update"'));assert.ok(header.includes('icon-megaphone'));
 assert.ok(header.includes('href="#v=laboratory"'));assert.ok(header.includes('icon-flask'));
 assert.deepEqual([...header.matchAll(/data-view="([^"]+)"/g)].map(m=>m[1]),['explore','matchup','compare','statistics','laboratory','feedback','recovery']);
 assert.doesNotMatch(header,/href="#v=arcade"|아케이드|icon-gamepad|beta-badge/);
 assert.ok(!header.includes('data-view="patchnotes"'));assert.ok(!header.includes('data-action="global-search"'));
 assert.ok(header.includes('aria-controls="category-panel"'));
 for(const selector of ['#header','#footer','#page-body'])assert.ok(!nodes.get(selector).innerHTML.includes('#v=gamepatches'),'game-patch links are removed from '+selector);
 assert.ok(header.includes('aria-expanded="false"'));
 assert.ok(header.includes('aria-hidden="true" inert'));
 assert.equal((header.match(/tabindex="-1"/g)||[]).length,7);
 assert.ok(!/desktop-nav|mobile-nav/.test(header));
 assert.equal((nodes.get('#page-body').innerHTML.match(/<article class="panel release-card/g)||[]).length,log.releases.length);
 assert.equal(fetches.length,4);assert.ok(!fetches.some(url=>url.startsWith('patches/')));assert.ok(!fetches.some(url=>/matches|ranked/.test(url)));
 handlers.input({target:{id:'release-search',value:'오너먼트'}});
 assert.ok(nodes.get('#release-results').innerHTML.includes('오너먼트'));
 handlers.change({target:{id:'release-type',value:'데이터',dataset:{}}});
 assert.ok(nodes.get('#release-results').innerHTML.includes('일치하는 업데이트가 없습니다'));
 context.location.hash='#v=explore';context.app.readRoute();await context.app.render();
 context.location.hash='#v=patchnotes';context.app.readRoute();await context.app.render();
 assert.deepEqual(views,['patchnotes','explore','patchnotes']);
 assert.ok(nodes.get('#page-body').innerHTML.includes('일치하는 업데이트가 없습니다'));
 for(const retired of ['maps','creators']){
  context.location.hash='#v='+retired+'&share=11111111-1111-4111-8111-111111111111';context.app.readRoute();await context.app.render();
  assert.equal(context.document.title,'캐릭터 도감 · MANOR');
  assert.equal(views.at(-1),'explore');
  assert.ok(!header.includes('data-view="'+retired+'"'));
 }
 context.location.hash='#v=recovery';context.app.readRoute();await context.app.render();
 assert.equal(context.document.title,'로그인 · MANOR');assert.equal(recoveryMounts.length,1);
 context.location.hash='#v=patchnotes';context.app.readRoute();await context.app.render();assert.equal(recoveryDisposals(),1);
});


test('normal release commands cannot create an announcement implicitly',()=>{
 const before=fs.readFileSync('dist/releases.json','utf8');
 const result=spawnSync(process.execPath,['scripts/release.mjs','patch','자동 공지 금지','수정: 테스트'],{encoding:'utf8'});
 assert.notEqual(result.status,0);
 assert.match(result.stderr,/운영자가 공개를 요청한 때만/);
 assert.equal(fs.readFileSync('dist/releases.json','utf8'),before);
});

test('cache refresh fingerprints transitive module imports and propagates changes',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'manor-cache-'));
 try{
  execFileSync('git',['init','-q',root]);fs.mkdirSync(path.join(root,'dist'));
  const write=(file,body)=>fs.writeFileSync(path.join(root,'dist',file),body);
  write('index.html','<link rel="stylesheet" href="theme.css?v=old"><script type="module" src="app.js?v=old"></script>');
  write('theme.css',"body{background:url('./ornament.svg?v=old')}");
  write('ornament.svg','<svg id="before"/>');
  write('app.js',"import {value} from './model.js'; export const load=()=>import('./feature.js'); console.log(value);");
  write('feature.js',"export {value} from './model.js';");
  write('model.js','export const value=1;');
  write('return.html','<script type="module" src="return.js?v=old"></script>');
  write('return.js',"import {value} from './model.js'; export const callback=value;");
  refreshPackage(root);
  const first=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
  const firstReturn=fs.readFileSync(path.join(root,'dist','return.html'),'utf8');
  assert.match(fs.readFileSync(path.join(root,'dist','app.js'),'utf8'),/model\.js\?v=[a-f0-9]{12}/);
  assert.match(fs.readFileSync(path.join(root,'dist','app.js'),'utf8'),/import\('\.\/feature\.js\?v=[a-f0-9]{12}'\)/);
  const firstFeature=fs.readFileSync(path.join(root,'dist','feature.js'),'utf8');
  write('model.js','export const value=2;');refreshPackage(root);
  assert.notEqual(fs.readFileSync(path.join(root,'dist','feature.js'),'utf8'),firstFeature);
  assert.notEqual(fs.readFileSync(path.join(root,'dist','index.html'),'utf8'),first);
  assert.notEqual(fs.readFileSync(path.join(root,'dist','return.html'),'utf8'),firstReturn);
  const beforeArt=fs.readFileSync(path.join(root,'dist','index.html'),'utf8');
  const beforeCSS=fs.readFileSync(path.join(root,'dist','theme.css'),'utf8');
  const beforeApp=fs.readFileSync(path.join(root,'dist','app.js'),'utf8');
  write('ornament.svg','<svg id="after"/>');refreshPackage(root);
  assert.match(fs.readFileSync(path.join(root,'dist','theme.css'),'utf8'),/ornament\.svg\?v=[a-f0-9]{12}/);
  assert.notEqual(fs.readFileSync(path.join(root,'dist','theme.css'),'utf8'),beforeCSS);
  assert.notEqual(fs.readFileSync(path.join(root,'dist','index.html'),'utf8'),beforeArt);
  assert.equal(fs.readFileSync(path.join(root,'dist','app.js'),'utf8'),beforeApp,'art changes do not invalidate unrelated JavaScript');
  const stable=fs.readFileSync(path.join(root,'SHA256SUMS.txt'),'utf8');refreshPackage(root);
  assert.equal(fs.readFileSync(path.join(root,'SHA256SUMS.txt'),'utf8'),stable);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('the megaphone shows only the latest announced update and links to the complete history',()=>{
 const html=releaseUI.latestReleaseContent(log);
 assert.ok(html.includes('>v'+log.version+'<'));assert.doesNotMatch(html,/BETA v/);
 assert.doesNotMatch(html,/이전 내역 살펴보기/);assert.match(html,/href="#v=patchnotes"/);
 assert.equal((html.match(/class="release-kind"/g)||[]).length,log.releases[0].changes.length);
 assert.ok(html.includes(log.releases[0].changes[0].text));
 const probe={...log,releases:[{...log.releases[0],changes:[{type:'수정',text:'<script>bad()</script>'}]},{...log.releases[1],changes:[{type:'수정',text:'old-entry-must-stay-in-history'}]}]};
 const latest=releaseUI.latestReleaseContent(probe);assert.ok(latest.includes('&lt;script&gt;'));assert.ok(!latest.includes('<script>'));assert.ok(!latest.includes('old-entry-must-stay-in-history'));
});

test('release categories use one stable order in history and the latest dialog without changing saved records',()=>{
 const changes=[
  {type:'수정',text:'fix-one'},{type:'추가',text:'add-one'},{type:'삭제',text:'remove-one'},
  {type:'개선',text:'improve-one'},{type:'데이터',text:'data-one'},{type:'추가',text:'add-two'},
 ];
 const original=structuredClone(changes);
 const expected=['add-one','add-two','improve-one','fix-one','data-one','remove-one'];
 assert.deepEqual(releaseUI.orderedReleaseChanges(changes).map(c=>c.text),expected);
 const probe={...log,releases:[{...log.releases[0],changes}]};
 for(const html of [releaseUI.releaseNotesList(probe),releaseUI.latestReleaseContent(probe)]){
  const positions=expected.map(text=>html.indexOf(text));
  assert.ok(positions.every((position,i)=>position>=0&&(!i||position>positions[i-1])));
 }
 assert.deepEqual(changes,original);
});

test('the December edit removes only the requested items and keeps them out of the announcement queue',()=>{
 const record=JSON.parse(fs.readFileSync('operations/release-copy-edits.json','utf8')).edits.find(x=>x.requestedAt==='2026-12-27'&&x.releaseId==='beta-1-13-0');
 const prior=JSON.parse(execFileSync('git',['show',record.sourceCommit+':dist/releases.json'],{encoding:'utf8'}));
 assert.equal(releaseDigest(prior),record.beforeSha256);
 const edited=prior.releases.find(x=>x.id===record.releaseId);
 assert.deepEqual(record.removedChangeIndexes,[0,1,2,17,18,19,20,21,22,23,24,25]);
 edited.changes=edited.changes.filter((_,i)=>!record.removedChangeIndexes.includes(i));
 edited.title='캐릭터 스킬 도감과 홈 화면 설치';
 assert.equal(releaseDigest(prior),record.afterSha256);
 assert.equal(edited.changes.length,14);
 assert.deepEqual(log.releases.find(x=>x.id===edited.id),edited);
 const excluded=/아케이드|장원의 돌발전|가시온실|심연화원|arcade|thornhouse|florabyss/i;
 assert.doesNotMatch(JSON.stringify(log.releases),excluded);
 for(const file of fs.readdirSync('operations',{recursive:true}).filter(f=>/^pending.*\.json$/.test(f))){
  assert.doesNotMatch(file,excluded);
  assert.doesNotMatch(fs.readFileSync(path.join('operations',file),'utf8'),excluded);
 }
});

test('v1.14.0 graduates in place with the tournament additions and no edits to earlier notes',()=>{
 const receipt=JSON.parse(fs.readFileSync('operations/release-copy-edits.json','utf8')).edits.find(e=>e.version==='1.14.0'&&e.stageTransition);
 const before=JSON.parse(execFileSync('git',['show',receipt.sourceCommit+':dist/releases.json'],{encoding:'utf8'}));
 const current=structuredClone(before);
 current.stage='STABLE';
 current.releases[0]=log.releases.find(r=>r.id===receipt.releaseId);
 assert.equal(releaseDigest(before),receipt.beforeSha256);
 assert.equal(releaseDigest(current),receipt.afterSha256);
 assert.throws(()=>validateReleaseUpdate(current,before),/공지 대기/);
 validateReleaseUpdate(current,before,{copyEdits:[receipt]});
 assert.deepEqual(log.releases.slice(log.releases.indexOf(current.releases[0])+1),before.releases.slice(1));
 for(const change of [
  c=>c.releases[0].date='2026-12-28',
  c=>c.releases[0].changes[0].text='unreviewed',
  c=>c.releases[0].changes.pop(),
  c=>c.releases[0].changes[6].type='추가',
  c=>c.releases[1].stage='STABLE',
  c=>c.openedAt='2026-12-01'
 ]){
  const invalid=structuredClone(current);change(invalid);
  const alteredReceipt={...receipt,afterSha256:releaseDigest(invalid)};
  assert.throws(()=>validateReleaseUpdate(invalid,before,{copyEdits:[alteredReceipt]}),/정식 전환/);
 }
 const html=releaseUI.latestReleaseContent(current);
 assert.doesNotMatch(html,/BETA|선밴 기록 461건과 전체 생존자 밴 기록 628건|두 범위를 나눠/);
 for(const term of ['v1.14.0','전체 매치','2,953','8,781','17,932','17,747','11,516','경기별 밴픽 보기','글로벌 밴','최대 7명','최대 3명']){
  assert.ok(html.includes(term),term);
 }
 const queue=JSON.parse(fs.readFileSync('operations/pending-changes.json','utf8'));
 const item=queue.entries.find(e=>e.scope==='tournament-full-series-and-bans');
 assert.equal(item.announcement,'announced');assert.equal(item.announcedVersion,'1.14.0');
 assert.deepEqual(item.summary,item.releaseChangeIndexes.map(i=>current.releases[0].changes[i].text));
});
