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
    <strong class="px-renewal">리뉴얼 중</strong>
    <p>전투 시스템과 캐릭터를 전면 개편하고 있습니다.<br>리뉴얼 기간에는 심연화원에 입장할 수 없습니다.</p>
   </div>
  </section></section>`;
 return ()=>{win.clearTimeout(timer);wipe.remove();delete doc.documentElement.dataset.arcade};
}
