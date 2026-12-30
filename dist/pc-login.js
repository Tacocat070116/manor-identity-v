// This page runs only in the system browser. The app keeps the challenge proof.
// Never accept a caller-supplied server, OAuth client, redirect URI, or account.
const entry = 'https://tacocat070116.github.io/manor-identity-v/pc-login.html';
const configURL = 'https://manor-feedback.tacocat070116.chatgpt.site/api/auth/config';
const isHex = s => typeof s==='string' && /^[a-f0-9]{64}$/.test(s);
const age = 8*60*1000;

export function parseStart(href, now=Date.now()) {
  if (typeof href!=='string' || href.length>480 || !href.startsWith(entry+'#')) return null;
  const p=new URLSearchParams(href.slice(entry.length+1));
  if (p.size!==5||p.get('v')!=='1'||!isHex(p.get('state'))||!isHex(p.get('nonce'))) return null;
  const port=p.get('port'), at=Number(p.get('at'));
  if (!/^[1-9]\d{3,4}$/.test(port)||Number(port)<1024||Number(port)>65535 ||
      !/^\d{13}$/.test(p.get('at')) || !Number.isSafeInteger(at)||now-at>=age||now-at< -5000) return null;
  return {port, at, state:p.get('state'), nonce:p.get('nonce')};
}

export async function launch({win=window, doc=document, load=fetch, clock=Date.now}={}) {
  const start=parseStart(win.location.href, clock());
  win.history.replaceState(null,'',win.location.pathname);
  const status=doc.getElementById('status'), slot=doc.getElementById('google');
  const cancel=doc.getElementById('cancel'), notice=doc.getElementById('notice');
  let done=false, timer, timeout;
  function stop(message) {
    if(done)return;
    done=true;
    clearTimeout(timer); clearTimeout(timeout);
    slot.replaceChildren(); cancel.hidden=notice.hidden=true;
    doc.getElementById('home').hidden=false;
    status.textContent=message;
    status.classList.add('is-error');
  }
  const expired=()=>stop('로그인 요청이 만료됐습니다. MANOR PC 앱에서 다시 시작해 주세요.');
  if (win.top!==win||!start) return expired();
  function finish(field, value) {
    if(done)return;
    if(clock()-start.at>=age)return expired();
    done=true;
    clearTimeout(timer); clearTimeout(timeout);
    slot.replaceChildren(); cancel.hidden=notice.hidden=true;
    status.textContent='MANOR PC 앱으로 돌아갑니다.';
    // Top-level form navigation needs no third-party cookies or LAN access.
    // The credential is a POST body, never a query, browser URL or stored value.
    const form=doc.createElement('form');
    form.method='post';
    form.action='http://127.0.0.1:'+start.port+'/manor/complete';
    form.hidden=true;
    for(const [name,text] of [['state',start.state],[field,value]]) {
      const input=doc.createElement('input');
      input.type='hidden';input.name=name;input.value=text;form.append(input);
    }
    doc.body.append(form);
    form.submit();
    setTimeout(()=>form.remove(),0);
  }
  cancel.hidden=notice.hidden=false;
  cancel.addEventListener('click',()=>finish('cancel','1'),{once:true});
  timer=setTimeout(expired,Math.max(0,start.at+age-clock()));
  win.addEventListener('pagehide',()=>{done=true;clearTimeout(timer);clearTimeout(timeout);slot.replaceChildren();},{once:true});
  win.addEventListener('pageshow',e=>{if(e.persisted)win.location.reload();});
  try {
    const res=await load(configURL,{credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!res.ok||res.redirected||!res.headers.get('content-type')?.includes('application/json'))throw Error();
    const {enabled,clientId}=await res.json();
    if(!enabled||typeof clientId!=='string'||!/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(clientId))throw Error();
    if(done)return;
    const id=await new Promise((resolve,reject)=>{
      const script=doc.createElement('script');
      timeout=setTimeout(()=>reject(Error()),15000);
      script.onload=()=>{clearTimeout(timeout);resolve(win.google?.accounts?.id);};
      script.onerror=()=>{clearTimeout(timeout);reject(Error());};
      script.src='https://accounts.google.com/gsi/client';script.async=true;
      doc.head.append(script);
    });
    if(done)return;
    id.initialize({client_id:clientId,nonce:start.nonce,ux_mode:'popup',auto_select:false,callback:result=>{
      if(typeof result?.credential!=='string'||result.credential.length>16000||
         !/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(result.credential))return stop('Google 응답을 확인하지 못했습니다. 앱에서 다시 시도해 주세요.');
      finish('credential',result.credential);
    }});
    status.textContent='글과 댓글, 테마와 즐겨찾기를 이어서 사용할 Google 계정을 선택하세요.';
    id.renderButton(slot,{type:'standard',theme:'outline',size:'large',shape:'pill',locale:'ko',text:'continue_with',width:Math.max(200,Math.min(320,Math.floor(slot.getBoundingClientRect().width)))});
  } catch { stop('Google 로그인을 불러오지 못했습니다. 인터넷 연결을 확인한 뒤 앱에서 다시 시도해 주세요.'); }
}
if(globalThis.document && globalThis.window) launch();
