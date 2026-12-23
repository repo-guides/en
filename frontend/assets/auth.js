import {API_BASE} from './config.js';
const flowKey='rg.auth.flow',logoutKey='rg.auth.logout';
const local=['localhost','127.0.0.1'].includes(location.hostname);
const base=API_BASE||(local?'http://localhost:8787':'');
let accessToken=null;
function apiOrigin(){
 if(!base)throw new Error('Backend is not configured. Set API_BASE in config.js.');
 const url=new URL(base);
 if(url.pathname!=='/'||url.search||url.hash||url.username||url.password||!(url.protocol==='https:'||(local&&url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname))))throw new Error('Set API_BASE to a valid HTTPS backend origin.');
 return url.origin;
}
const toBase64Url=bytes=>btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
const random=()=>toBase64Url(crypto.getRandomValues(new Uint8Array(32)));
const digest=async value=>toBase64Url(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value))));
export async function startAuth(mode='signin', destination='repositories'){
 const origin=apiOrigin(),verifier=random(),flow=random();
 // Fail on the sign-in page rather than redirecting to an unavailable API.
 await api('/health',{signal:AbortSignal.timeout(20000)});
 sessionStorage.setItem(flowKey,JSON.stringify({verifier,flow,destination,created:Date.now()}));
 const target=new URL('/auth/start',origin);
 target.search=new URLSearchParams({mode,challenge:await digest(verifier),flow});
 location.replace(target.href);
}
export class ApiError extends Error{constructor(message,status){super(message);this.status=status}}
export async function api(path,options={}){
 const result=await fetch(new URL(path,apiOrigin()),{...options,credentials:'omit',cache:'no-store',headers:{...(options.body?{'Content-Type':'application/json'}:{}),...(accessToken?{Authorization:'Bearer '+accessToken}:{}),...options.headers}});
 let payload;try{payload=await result.json()}catch{throw new ApiError('The backend returned an unexpected response.',result.status)}
 if(!result.ok)throw new ApiError(payload.error||'Request failed.',result.status);
 return payload;
}
export async function restoreAuth(destination='repositories'){
 const origin=apiOrigin(),params=new URLSearchParams(location.hash.slice(1));
 if(!params.has('flow')&&!params.has('code')&&!params.has('auth')){
  await startAuth('resume',destination);return {status:'redirecting'};
 }
 // Remove the one-time handoff immediately; never store the backend access token.
 history.replaceState(null,'',location.pathname+location.search);
 const raw=sessionStorage.getItem(flowKey);sessionStorage.removeItem(flowKey);
 let pending;try{pending=JSON.parse(raw)}catch{}
 if(!pending||pending.flow!==params.get('flow')||Date.now()-pending.created>15*60*1000)return {status:'required',message:'Sign-in request expired. Please try again.'};
 if(params.has('auth')){
  sessionStorage.removeItem(logoutKey);
  return {status:'required',destination:pending.destination,message:params.get('auth')==='denied'?'GitHub authorization was cancelled.':params.get('auth')==='failed'?'GitHub sign-in failed. Please try again.':''};
 }
 const code=params.get('code');
 const result=await api('/api/exchange',{method:'POST',body:JSON.stringify({code,verifier:pending.verifier})});
 accessToken=result.accessToken;
 if(sessionStorage.getItem(logoutKey)==='1'){await signOut();return {status:'required',message:'You have signed out.'}}
 return {status:'signed-in',profile:await api('/api/me'),destination:pending.destination};
}
export async function signOut(){
 try{await api('/api/logout',{method:'POST'});accessToken=null;sessionStorage.removeItem(logoutKey);return true}
 catch(e){if(e.status===401){sessionStorage.setItem(logoutKey,'1');accessToken=null;await startAuth('resume');return false}throw e}
}
