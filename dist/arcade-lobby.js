export function mountArcade(root){
 const doc=root.ownerDocument,win=doc.defaultView;
 doc.documentElement.dataset.arcade='on';
 const wipe=doc.createElement('div');
 wipe.className='px-wipe';wipe.setAttribute('aria-hidden','true');wipe.innerHTML='<i></i>'.repeat(5);
 doc.body.append(wipe);
 const timer=win.setTimeout(()=>wipe.remove(),530);
 root.innerHTML=`<section class="px-arcade px-lobby">
  <header class="px-heading"><h1><span class="px-pad" aria-hidden="true"></span>아케이드 <span class="beta-badge">BETA</span></h1></header>
  <section class="px-guide-panel" aria-labelledby="thornhouse-title">
   <div class="px-guide-banner"><span class="px-cover" aria-hidden="true"></span><div><small>Florabyss · 탐험 로그라이크</small><h2 id="thornhouse-title">심연화원</h2></div></div>
   <div class="px-guide-copy">
    <strong class="px-beta">비공개 베타</strong>
    <p>청부업자 루언 벨스크와 함께 화원을 탐사하세요.<br>입장하려면 다음 화면에서 발급받은 베타 코드를 입력하세요.</p>
    <a class="px-button px-menu-start" href="./arcade/thornhouse/">심연화원 입장</a>
   </div>
  </section></section>`;
 return ()=>{win.clearTimeout(timer);wipe.remove();delete doc.documentElement.dataset.arcade};
}
