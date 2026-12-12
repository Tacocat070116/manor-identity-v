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
   <div class="px-guide-banner"><span class="px-cover" aria-hidden="true"></span><div><small>MANOR 대표 게임 · 탐험 로그라이크</small><h2 id="thornhouse-title">가시온실</h2></div></div>
   <div class="px-guide-copy"><p>매번 달라지는 온실에서 유물을 모으고, 지하 깊은 곳의 수문장을 쓰러뜨리세요.</p>
    <a class="px-button px-menu-start" href="./arcade/thornhouse/">가시온실 입장</a>
    <dl><div><dt>생존자 선택</dt><dd>정원사, 조향사, 용병, 기사, 무언극 아티스트, 바텐더 중 한 명을 골라 탐사를 시작하세요.</dd></div>
     <div><dt>탐험과 성장</dt><dd>적을 처치해 경험치를 얻고, 장애물을 부숴 코인과 유물 조각을 모으세요.</dd></div>
     <div><dt>유물 조합</dt><dd>유물을 조합해 공격 방식을 바꾸고, 대장장이에게 코인을 주고 장비를 강화하세요.</dd></div></dl>
   </div>
  </section></section>`;
 return ()=>{win.clearTimeout(timer);wipe.remove();delete doc.documentElement.dataset.arcade};
}
