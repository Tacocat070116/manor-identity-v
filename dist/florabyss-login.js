// This page uses MANOR's public Google app configuration, never its accounts.
// The game verifies the Google signature, audience, nonce and browser challenge.
const page='https://tacocat070116.github.io/manor-identity-v/florabyss-login.html';
const config='https://manor-feedback.tacocat070116.chatgpt.site/api/auth/config';
const destination='https://manor-thornhouse-arcade-beta.tacocat070116.chatgpt.site/google/return';
const callback='https://tacocat070116.github.io/manor-identity-v/google-return.html';
const storageKey='florabyss.redirect.v1';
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

// Remember only a short-lived correlation value in this tab. Google sends
// the ID token to the registered return page, never to persistent storage.
export async function openFlorabyssLogin({view=window,fetcher=fetch}={}){
 const {location,history,document}=view;
 const el=id=>document.getElementById(id);
 const status=el('status'),cancel=el('cancel'),retry=el('retry');
 let request;
 try{
  if(view.top===view&&location.origin+location.pathname===page&&!location.search)request=challenge(location,history);
 }catch{/* Fail closed if history cannot be cleared. */}
 if(!request){
  status.textContent='심연화원에서 로그인을 다시 시작해 주세요.';
  return;
 }
 let done=false,attempt=0;
 cancel.hidden=false;
 cancel.onclick=()=>{
  if(done)return;
  done=true;
  location.replace(destination+'#'+new URLSearchParams({error:'cancelled',state:request.state}));
 };
 async function prepare(){
  if(done)return;
  const current=++attempt;
  retry.hidden=true;
  status.textContent='Google 로그인을 준비하고 있어요.';
  try{
   const id=await clientId(fetcher);
   if(done||current!==attempt)return;
   const state='fb1_'+Array.from(crypto.getRandomValues(new Uint8Array(32)),b=>b.toString(16).padStart(2,'0')).join('');
   const data=JSON.stringify({state,gameState:request.state,at:Date.now()});
   view.sessionStorage.setItem(storageKey,data);
   if(view.sessionStorage.getItem(storageKey)!==data)throw Error();
   const auth=new URL('https://accounts.google.com/o/oauth2/v2/auth');
   auth.search=new URLSearchParams({client_id:id,redirect_uri:callback,response_type:'id_token',
    response_mode:'fragment',scope:'openid',state,nonce:request.nonce,prompt:'select_account'}).toString();
   status.textContent='Google 계정 선택 화면으로 이동합니다.';
   location.replace(auth.href);
   done=true;
  }catch{
   if(done||current!==attempt)return;
   retry.hidden=false;
   status.textContent='연결 상태와 브라우저의 사이트 데이터 허용 여부를 확인한 뒤 다시 시도해 주세요.';
  }
 }
 retry.onclick=prepare;
 await prepare();
}
if(globalThis.document&&globalThis.window)openFlorabyssLogin();
