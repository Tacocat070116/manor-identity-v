// This page uses MANOR's public Google app configuration, never its accounts.
// The game verifies the Google signature, audience, nonce and browser challenge.
const page='https://tacocat070116.github.io/manor-identity-v/florabyss-login.html';
const config='https://manor-feedback.tacocat070116.chatgpt.site/api/auth/config';
const destination='https://manor-thornhouse-arcade-beta.tacocat070116.chatgpt.site/google/return';
const token=value=>typeof value==='string'&&/^[a-f0-9]{64}$/.test(value);

function challenge(location,history){
 const fragment=location.hash;
 // Neither Google nor any API request needs the original URL fragment.
 history.replaceState(null,'',location.pathname);
 if(fragment.length!==142)return null;
 const params=new URLSearchParams(fragment.slice(1)),nonce=params.get('nonce'),state=params.get('state');
 if([...params].length!==2||!token(nonce)||!token(state))return null;
 return {nonce,state};
}

async function clientId(fetcher){
 const response=await fetcher(config,{credentials:'omit',cache:'no-store',redirect:'error',headers:{Accept:'application/json'},signal:AbortSignal.timeout(10000)});
 if(!response.ok||response.redirected||!response.headers.get('content-type')?.includes('application/json'))throw Error();
 const data=await response.json();
 if(data.enabled!==true||typeof data.clientId!=='string'||!/^\d+-[a-zA-Z0-9_-]+\.apps\.googleusercontent\.com$/.test(data.clientId))throw Error();
 return data.clientId;
}

function googleLibrary(){
 if(globalThis.google?.accounts?.id)return Promise.resolve(globalThis.google.accounts.id);
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='https://accounts.google.com/gsi/client';
  script.referrerPolicy='strict-origin-when-cross-origin';
  const timer=setTimeout(failed,12000);
  function failed(){clearTimeout(timer);script.remove();reject(Error());}
  script.onerror=failed;
  script.onload=()=>{
   clearTimeout(timer);
   if(!globalThis.google?.accounts?.id)return failed();
   resolve(globalThis.google.accounts.id);
  };
  document.head.append(script);
 });
}

export async function openFlorabyssLogin({view=window,fetcher=fetch,load=googleLibrary}={}){
 const {location,history,document}=view;
 const el=id=>document.getElementById(id);
 const status=el('status'),button=el('google'),cancel=el('cancel'),retry=el('retry'),help=el('help');
 let request;
 try{
  if(view.top===view&&location.origin+location.pathname===page&&!location.search)request=challenge(location,history);
 }catch{/* Fail closed if history cannot be cleared. */}
 if(!request){
  status.textContent='심연화원에서 로그인을 다시 시작해 주세요.';
  return;
 }

 let done=false,attempt=0;
 function finish(result){
  if(done)return;
  done=true;
  button.replaceChildren();
  cancel.hidden=retry.hidden=help.hidden=true;
  status.textContent='심연화원으로 돌아갑니다.';
  const fragment=new URLSearchParams({...result,state:request.state});
  location.replace(destination+'#'+fragment);
 }
 cancel.hidden=false;
 cancel.onclick=()=>finish({error:'cancelled'});

 async function prepare(){
  if(done)return;
  const current=++attempt;
  const active=()=>!done&&attempt===current;
  function failed(){
   if(!active())return;
   ++attempt;
   button.replaceChildren();
   help.hidden=true;
   retry.hidden=false;
   status.textContent='Google에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.';
  }
  retry.hidden=help.hidden=true;
  status.textContent='Google 로그인을 준비하고 있어요.';
  try{
   const id=await clientId(fetcher);
   if(!active())return;
   const google=await load();
   if(!active())return;
   google.initialize({
    client_id:id,nonce:request.nonce,auto_select:false,ux_mode:'popup',
    callback(response){
     if(!active())return;
     const credential=response?.credential;
     if(typeof credential!=='string'||credential.length>8192||!/^[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+$/.test(credential))return failed();
     finish({credential});
    }
   });
   status.textContent='탐사 기록을 저장할 Google 계정을 선택하세요.';
   help.hidden=false;
   google.renderButton(button,{
    type:'standard',theme:'outline',text:'signin_with',shape:'rectangular',size:'large',locale:'ko',
    width:Math.min(320,Math.floor(button.getBoundingClientRect().width)||280)
   });
  }catch{failed();}
 }
 retry.onclick=prepare;
 await prepare();
}

if(globalThis.document&&globalThis.window)openFlorabyssLogin();
