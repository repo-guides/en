import {challenge,safeProfile} from './security.js';
export function githubClient(config,fetcher=fetch){
 const redirect=config.api+'/auth/callback';
 return {
  authorize(state,verifier){const url=new URL('https://github.com/login/oauth/authorize');url.search=new URLSearchParams({client_id:config.clientId,redirect_uri:redirect,state,code_challenge:challenge(verifier),code_challenge_method:'S256',scope:'read:user'});return url.href},
  async identity(code,verifier){
   const result=await fetcher('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json','Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({client_id:config.clientId,client_secret:config.clientSecret,code,redirect_uri:redirect,code_verifier:verifier}),signal:AbortSignal.timeout(12000)});
   const token=await result.json();
   if(!result.ok||typeof token.access_token!=='string'||token.error)throw Error('GitHub authorization failed.');
   const response=await fetcher('https://api.github.com/user',{headers:{Authorization:'Bearer '+token.access_token,Accept:'application/vnd.github+json','User-Agent':'Repo-Guides'},signal:AbortSignal.timeout(12000)});
   if(!response.ok)throw Error('GitHub profile unavailable.');
   return safeProfile(await response.json());
   // The GitHub access token is used only for identity lookup and is never persisted.
  }
 };
}
