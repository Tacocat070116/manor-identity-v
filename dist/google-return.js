// Clear the credential before loading dependencies, including when they fail.
// No analytics or third-party scripts run on this callback page.
export async function completeGoogleReturn({view=globalThis,location=globalThis.location,history=globalThis.history,document=globalThis.document,load=()=>Promise.all([import('./google-redirect.js?v=ed402332fa0c'),import('./participation.js?v=8a4b3087a8ed'),import('./google-account.js?v=d8f8d27ca539')])}={}){
 const status=document.getElementById('login-status');
 try{
  const fragment=location.hash;
  history.replaceState(null,'',location.pathname);
  // The two applications share only Google's registered return address.
  // Never load MANOR account code for a Florabyss response.
  const params=new URLSearchParams(fragment.slice(1));
  const states=params.getAll('state');
  if(states.some(s=>s.startsWith('fb1_'))){
   const game='https://manor-thornhouse-arcade-beta.tacocat070116.chatgpt.site';
   const key='florabyss.redirect.v1';
   document.title='로그인 확인 · 심연화원';
   const brand=document.querySelector('.brand'),back=document.querySelector('.return-link');
   if(brand){brand.href=game+'/game/';brand.textContent='FLORABYSS';brand.setAttribute('aria-label','심연화원으로 돌아가기');}
   if(back){back.href=game+'/game/';back.textContent='심연화원으로 돌아가기';}
   status.textContent='심연화원으로 돌아갑니다.';
   try{
    if(view.top!==view||location.origin+location.pathname!=='https://tacocat070116.github.io/manor-identity-v/google-return.html'||
       location.search||fragment.length>12000||states.length!==1||!/^fb1_[a-f0-9]{64}$/.test(states[0]))throw Error();
    const saved=JSON.parse(view.sessionStorage.getItem(key)||'null');
    if(!saved||saved.state!==states[0]||!Number.isSafeInteger(saved.at)||saved.at>Date.now()||
       Date.now()-saved.at>300000||typeof saved.gameState!=='string'||!/^[a-f0-9]{64}$/.test(saved.gameState))throw Error();
    view.sessionStorage.removeItem(key);
    if(view.sessionStorage.getItem(key)!==null)throw Error();
    const result=new URLSearchParams({state:saved.gameState});
    const credential=params.get('id_token');
    if(params.getAll('iss').length>1||params.has('iss')&&params.get('iss')!=='https://accounts.google.com'||
       params.has('access_token')||params.has('code')||params.getAll('error').length>1)throw Error();
    if(params.has('error')&&!params.has('id_token')){
     result.set('error',params.get('error')==='access_denied'?'cancelled':'failed');
    }else{
     if(params.has('error')||params.getAll('id_token').length!==1||credential.length>8192||
        !/^[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+\.[-_a-zA-Z0-9]+$/.test(credential))throw Error();
     result.set('credential',credential);
    }
    location.replace(game+'/google/return#'+result);
   }catch{
    status.textContent='심연화원 로그인 요청을 확인하지 못했어요. 게임에서 다시 시도해 주세요.';
   }
   return;
  }
  const [{finishGoogleRedirect},{participation,PARTICIPATION_ORIGIN},{authRequest,googleConfig,ACCOUNT_KEY}]=await load();
  const config=await googleConfig(PARTICIPATION_ORIGIN);
  if(!config.enabled)throw Error('Google 로그인을 일시적으로 사용할 수 없습니다. 잠시 후 다시 시도해 주세요.');
  const destination=await finishGoogleRedirect({fragment,origin:PARTICIPATION_ORIGIN,clientId:config.clientId,store:participation,request:authRequest,accountKey:ACCOUNT_KEY,signal:AbortSignal.timeout(15000)});
  status.textContent='로그인이 완료되었습니다. MANOR로 돌아갑니다.';
  location.replace(destination);
 }catch(error){
  status.textContent=error.name==='AbortError'?'로그인 연결이 지연됩니다. MANOR에서 다시 시도해 주세요.':error instanceof TypeError?'로그인 화면을 불러오지 못했습니다. MANOR에서 다시 시도해 주세요.':error.message||'로그인을 완료하지 못했습니다. MANOR에서 다시 시도해 주세요.';
  status.classList.add('is-error');
 }
}
if(globalThis.document&&globalThis.location)completeGoogleReturn();
