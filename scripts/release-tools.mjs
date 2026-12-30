import assert from 'node:assert/strict';
import {releaseTypes} from '../dist/releases.js';
import fs from 'node:fs';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const versionPattern=/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
export function compareVersions(a,b){
 assert.match(a,versionPattern);assert.match(b,versionPattern);
 const left=a.split('.').map(Number),right=b.split('.').map(Number);
 for(let i=0;i<3;i++)if(left[i]!==right[i])return left[i]-right[i];
 return 0;
}
export function validateReleaseLog(log,packageVersion){
 assert.ok(['BETA','STABLE'].includes(log.stage),'사이트 공개 단계를 확인하세요.');
 assert.match(log.version,versionPattern);
 assert.equal(log.version,packageVersion,'패치노트와 package.json 버전이 다릅니다.');
 const validDate=date=>typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
 assert.ok(validDate(log.openedAt),'오픈일을 확인하세요.');
 assert.ok(Array.isArray(log.releases)&&log.releases.length>0,'패치노트가 필요합니다.');
 assert.equal(log.releases[0].version,log.version,'최신 패치노트의 버전이 일치해야 합니다.');
 assert.equal(log.releases[0].stage??'BETA',log.stage,'최신 공지와 사이트의 공개 단계가 다릅니다.');
 let inBeta=false;
 const ids=new Set(),versions=new Set(),commits=new Set();let previousDate='9999-12-31',previousVersion=null;
 for(const release of log.releases){
  const stage=release.stage??'BETA';
  assert.ok(['BETA','STABLE'].includes(stage)&&!(inBeta&&stage==='STABLE'),'정식 공개 이후의 공지를 베타로 되돌릴 수 없습니다.');
  inBeta=stage==='BETA';
  assert.match(release.id,/^[a-z0-9-]+$/);assert.ok(!ids.has(release.id),'중복 패치노트 ID');ids.add(release.id);
  assert.ok(validDate(release.date)&&release.date>=log.openedAt&&release.date<=previousDate,'패치노트는 최신 날짜부터 정렬해야 합니다.');previousDate=release.date;
  assert.ok(typeof release.title==='string'&&release.title.trim(),'업데이트 제목이 필요합니다.');
  assert.ok(release.changes?.length>0,'변경 내용이 필요합니다.');
  for(const change of release.changes){assert.ok(releaseTypes.includes(change.type));assert.ok(typeof change.text==='string'&&change.text.trim());}
  if(release.version!==null){
   assert.match(release.version,versionPattern);assert.ok(!versions.has(release.version),'중복 버전');versions.add(release.version);
   if(previousVersion)assert.ok(compareVersions(previousVersion,release.version)>0,'버전은 최신 순이어야 합니다.');previousVersion=release.version;
  }
  assert.ok(Array.isArray(release.commits));
  for(const commit of release.commits){assert.match(commit,/^[a-f0-9]{40}$/);assert.ok(!commits.has(commit),'중복 변경 이력');commits.add(commit);}
 }
 assert.equal(log.releases.find(release=>release.id==='opening')?.date,log.openedAt,'오픈 기록을 보존하세요.');
}
export const releaseDigest=log=>createHash('sha256').update(JSON.stringify(log)).digest('hex');
function validateConsolidation(current,previous,record){
 const message='공지 통합은 같은 날짜의 원본 항목·유형·커밋과 오픈 정보를 보존해야 합니다.';
 assert.equal(record.grouping,'same-day-asia-seoul',message);
 assert.ok(compareVersions(current.version,previous.version)<0,'공지 통합의 버전 재정렬을 확인하세요.');
 assert.ok(current.releases.length<previous.releases.length,message);
 const metadata=({version,releases,...rest})=>rest;
 assert.deepEqual(metadata(current),metadata(previous),message);
 assert.equal(record.groups.length,current.releases.length,message);
 assert.deepEqual([...record.groups].reverse().flatMap(group=>group.sourceIds),[...previous.releases].reverse().map(release=>release.id),message);
 assert.equal(new Set(record.groups.map(group=>group.date)).size,record.groups.length,message);
 const sources=new Map(previous.releases.map(release=>[release.id,release]));
 const edits=new Map();
 for(const edit of record.versionReferenceEdits||[]){
  const source=sources.get(edit.sourceId),key=edit.sourceId+':'+edit.changeIndex;
  assert.ok(source&&Number.isInteger(edit.changeIndex)&&edit.changeIndex>=0&&edit.changeIndex<source.changes.length,message);
  assert.ok(!edits.has(key)&&edit.reason?.trim()&&typeof edit.after==='string'&&edit.after.trim(),message);
  assert.equal(source.changes[edit.changeIndex].text,edit.before,message);
  assert.match(edit.before,/\bv\d+\.\d+\.\d+/,'통합 문구 교정은 이전 버전 참조에 한정합니다.');
  edits.set(key,edit.after);
 }
 for(const [index,group] of record.groups.entries()){
  assert.ok(group.sourceIds.length>0,message);
  const originals=group.sourceIds.map(id=>sources.get(id));
  assert.ok(originals.every(release=>release&&release.date===group.date),message);
  const changes=originals.flatMap(release=>release.changes.map((change,i)=>({...change,text:edits.get(release.id+':'+i)??change.text})));
  const expected={id:group.id,version:group.version,date:group.date,title:group.title,changes,commits:originals.flatMap(release=>release.commits)};
  assert.deepEqual(current.releases[index],expected,message);
 }
 const chronological=[...current.releases].reverse();
 let expectedVersion=[1,0,0];
 for(const [index,release] of chronological.entries()){
  if(index){
   if(release.changes.some(change=>change.type==='추가')){expectedVersion[1]++;expectedVersion[2]=0;}
   else expectedVersion[2]++;
  }
  assert.equal(release.version,expectedVersion.join('.'),'통합 버전은 기능 추가 시 minor, 그 외에는 patch를 순서대로 올립니다.');
 }
 assert.equal(chronological[0].id,'opening',message);
 assert.equal(chronological[0].date,current.openedAt,message);
}
export function validateReleaseUpdate(current,previous,{copyEdits=[],consolidations=[]}={}){
 const consolidation=consolidations.find(entry=>entry.requestedBy==='owner'&&entry.reason?.trim()&&entry.noAnnouncement===true&&entry.beforeVersion===previous.version&&entry.afterVersion===current.version&&entry.beforeSha256===releaseDigest(previous)&&entry.afterSha256===releaseDigest(current));
 if(consolidation){validateConsolidation(current,previous,consolidation);return;}
 if(current.version===previous.version){
  const edit=copyEdits.find(entry=>entry.requestedBy==='owner'&&entry.reason?.trim()&&entry.noAnnouncement===true&&entry.version===current.version&&entry.beforeSha256===releaseDigest(previous)&&entry.afterSha256===releaseDigest(current));
  if(edit?.stageTransition){
   // This amendment can only graduate the existing latest release in place.
   // Reconstruct it from the reviewed replacements and additions, preserving
   // every earlier release, the original IDs, dates, types and opening record.
   const message='정식 전환은 최신 공지와 승인된 변경 항목만 수정할 수 있습니다.';
   const expected=structuredClone(previous),latest=expected.releases[0];
   const change=edit.stageTransition;
   assert.equal(expected.stage,'BETA',message);
   assert.equal(latest.stage??'BETA','BETA',message);
   assert.equal(latest.id,edit.releaseId,message);
   assert.deepEqual([change.from,change.to],['BETA','STABLE'],message);
   expected.stage=latest.stage=change.to;
   const seen=new Set();
   for(const {index,before,after} of change.replacements){
    assert.ok(Number.isInteger(index)&&!seen.has(index)&&latest.changes[index]&&after?.trim(),message);
    assert.equal(latest.changes[index].text,before,message);
    latest.changes[index].text=after;
    seen.add(index);
   }
   latest.changes.push(...change.additions);
   assert.deepEqual(current,expected,message);
   return;
  }
  if(edit){
   const message='문구 교정의 항목 제외는 원래 위치·내용·사유를 정확히 기록해야 합니다.';
   const omissions=new Map();
   for(const removal of edit.removedChanges||[]){
    const release=previous.releases.find(entry=>entry.id===removal.releaseId);
    assert.ok(release&&Number.isInteger(removal.changeIndex)&&removal.changeIndex>=0&&removal.changeIndex<release.changes.length&&removal.reason?.trim(),message);
    const key=removal.releaseId+':'+removal.changeIndex;
    assert.ok(!omissions.has(key),message);
    assert.deepEqual(removal.before,release.changes[removal.changeIndex],message);
    omissions.set(key,true);
   }
   const retained={...previous,releases:previous.releases.map(release=>({...release,changes:release.changes.filter((change,index)=>!omissions.has(release.id+':'+index))}))};
   const metadata=({historyNote,...rest})=>({...rest,releases:rest.releases.map(({title,changes,...release})=>({...release,changes:changes.map(({text,...change})=>change)}))});
   assert.deepEqual(metadata(current),metadata(retained),'문구 교정은 기존 기록·순서·버전·날짜·변경 유형을 보존해야 합니다.');
   return;
  }
  assert.deepEqual(current,previous,'공지 대기 중에는 공개 버전과 기존 패치 기록을 그대로 유지하세요.');
  return;
 }
 assert.ok(compareVersions(current.version,previous.version)>0,'공개 공지의 버전을 이전보다 높게 지정하세요.');
 assert.equal(current.stage,previous.stage,'공개 단계 변경은 별도 요청과 기록이 필요합니다.');
 assert.ok(!previous.releases.some(release=>release.id===current.releases[0].id),'새 업데이트 기록을 추가하세요.');
 const currentIds=new Set(current.releases.map(release=>release.id));
 for(const release of previous.releases)assert.ok(currentIds.has(release.id),'기존 패치노트를 삭제할 수 없습니다: '+release.id);
 assert.ok(current.releases.some(release=>release.version===previous.version),'이전 버전 기록을 보존하세요.');
 assert.equal(current.openedAt,previous.openedAt,'확인된 사이트 오픈일을 보존하세요.');
}
export function refreshPackage(root=process.cwd()){
 const dist=path.join(root,'dist'),done=new Map(),visiting=new Set();
 const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
 function visit(file){
  if(done.has(file))return done.get(file);
  assert.ok(!visiting.has(file),'순환된 캐시 참조: '+file);visiting.add(file);
  let contents=fs.readFileSync(file);
  if(/\.(?:html|js|css)$/.test(file)){
   const before=contents.toString();
   const withModuleKeys=before.replace(/(\bfrom\s*|\bimport\s*(?:\(\s*)?)(['"])(\.\/[\w./-]+\.js)\2/g,'$1$2$3?v=pending$2');
   const after=withModuleKeys.replace(/(['"])([./\w-]+\.(?:css|js|json|svg))\?v=[\w.-]+\1/g,(match,quote,url)=>{
    const target=path.resolve(path.dirname(file),url);
    assert.ok(target.startsWith(dist+path.sep)&&fs.existsSync(target),'잘못된 캐시 참조: '+url);
    return quote+url+'?v='+visit(target).slice(0,12)+quote;
   });
   if(before!==after)fs.writeFileSync(file,after);
   contents=Buffer.from(after);
  }
  const digest=hash(contents);visiting.delete(file);done.set(file,digest);return digest;
 }
 // Standalone login callbacks need the same transitive cache keys as the app.
 for(const file of fs.readdirSync(dist).filter(file=>file.endsWith('.html')))visit(path.join(dist,file));
 // Cache the exact URLs requested by this build. Large statistics bundles
 // and standalone login pages stay on their normal network path.
 const worker=path.join(dist,'sw.js');
 if(fs.existsSync(worker)){
  const coreData=new Set(['catalog.json','specialties.json','introductions.json','releases.json','data.json','character-skills.json']);
  const offline=[];
  for(const [file,digest] of done){
   const relative=path.relative(dist,file).split(path.sep).join('/');
   if(relative.startsWith('google-return.')||relative.startsWith('florabyss-login.')||relative.startsWith('pc-login.'))continue;
   if(coreData.has(relative)||/\.(?:js|css|svg)$/.test(relative))offline.push(relative+'?v='+digest.slice(0,12));
  }
  const arcadeAssets=['conservatory.png','pixel.woff'].map(name=>'assets/arcade/'+name);
  const fixed=['fallback.svg','manifest.webmanifest',...arcadeAssets,...['c01','c10','c12','c17'].map(id=>'assets/'+id+'.png'),...['180','192','512'].map(size=>'assets/brand/manor-v-'+size+'.png')];
  const files=[...offline,'index.html',...fixed].sort();
  const index=path.join(dist,'index.html');
  // Normalize both generated markers so the same build always has the same ID.
  const html=fs.readFileSync(index,'utf8').replace(/data-manor-build="[^"]+"/,'data-manor-build="pending"');
  const script=fs.readFileSync(worker,'utf8').replace(/offline-files\.js\?v=[\w.-]+/,'offline-files.js?v=pending');
  assert.ok(html.includes('data-manor-build="pending"') && script.includes('offline-files.js?v=pending'));
  const revision=hash(JSON.stringify([files,fixed.map(file=>visit(path.join(dist,file))),hash(html),hash(script)])).slice(0,16);
  const entry=html.replace('data-manor-build="pending"',`data-manor-build="${revision}"`);
  fs.writeFileSync(index,entry);
  fs.writeFileSync(worker,script.replace('offline-files.js?v=pending','offline-files.js?v='+revision));
  fs.writeFileSync(path.join(dist,'offline-files.js'),'// Generated by npm run release.\nself.MANOR_OFFLINE = '+JSON.stringify({revision,files},null,2)+';\n');
 }
 const files=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{cwd:root,encoding:'utf8'}).split('\0'))].filter(file=>file&&!['SHA256SUMS.txt','qa-summary.json'].includes(file)&&fs.existsSync(path.join(root,file))).sort();
 fs.writeFileSync(path.join(root,'SHA256SUMS.txt'),files.map(file=>hash(fs.readFileSync(path.join(root,file)))+'  '+file+'\n').join(''));
 return files.length;
}
