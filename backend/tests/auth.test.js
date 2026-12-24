import test from 'node:test';
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createApp} from '../src/server.js';
import {createStore} from '../src/db.js';
import {random,hash,challenge,configFrom} from '../src/security.js';
import {githubClient} from '../src/github.js';
const config={frontend:'https://repo-guides.github.io/en/signin/',origin:'https://repo-guides.github.io',api:'https://api.example.com',secure:true,clientId:'test',clientSecret:'test-secret',days:30,dbPath:':memory:'};
const mockGithub={
 authorize(state,verifier){return 'https://github.com/login/oauth/authorize?'+new URLSearchParams({state,code_challenge:challenge(verifier)})},
 async identity(code){return {id:code==='second'?2:1,login:code==='second'?'second':'first',name:'Example',avatar:'https://avatars.githubusercontent.com/u/1'}}
};
async function fixture(t, signInEnabled=true){
 let time=Date.now();const store=createStore(':memory:');const server=createApp({...config,signInEnabled},{store,github:mockGithub,now:()=>time});server.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(r=>server.close(r)));
 const base='http://127.0.0.1:'+server.address().port;
 const request=(path,{method='GET',body,cookie,token,origin=config.origin}={})=>fetch(base+path,{method,redirect:'manual',headers:{...(origin?{Origin:origin}:{}),...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...(token?{Authorization:'Bearer '+token}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const start=async(mode,cookie)=>{const verifier=random(),flow=random();const response=await request('/auth/start?'+new URLSearchParams({mode,challenge:challenge(verifier),flow}),{cookie});return {response,verifier,flow}};
 const exchange=async(handoff,verifier)=>request('/api/exchange',{method:'POST',body:{code:handoff,verifier}});
 const signIn=async(code='first')=>{
  const {response,verifier,flow}=await start('signin');assert.equal(response.status,303);
  const state=new URL(response.headers.get('location')).searchParams.get('state');
  const oauthCookie=response.headers.get('set-cookie').split(';')[0];
  assert.match(response.headers.get('set-cookie'),/HttpOnly; SameSite=Lax; Max-Age=600; Secure/);
  const callback=await request('/auth/callback?'+new URLSearchParams({state,code}),{cookie:oauthCookie});
  assert.equal(callback.status,303);const target=new URL(callback.headers.get('location'));assert.equal(target.origin+target.pathname,config.frontend);
  const p=new URLSearchParams(target.hash.slice(1));assert.equal(p.get('flow'),flow);
  const sessionCookie=callback.headers.getSetCookie().find(c=>c.startsWith('__Host-rg_session=')).split(';')[0];
  const handoff=p.get('code');const result=await exchange(handoff,verifier);assert.equal(result.status,200);
  const token=(await result.json()).accessToken;
  return {token,sessionCookie,handoff,verifier};
 };
 return {request,start,exchange,signIn,store,advance:ms=>time+=ms};
}
test('GitHub OAuth sign-in stores identity, hashed credentials and protected catalog',async t=>{
 const f=await fixture(t);assert.equal((await f.request('/api/catalog')).status,401);
 const s=await f.signIn();const me=await f.request('/api/me',{token:s.token});assert.equal((await me.json()).login,'first');
 const data=await f.request('/api/catalog',{token:s.token});assert.match((await data.json()).text,/Bitcoin Core/);
 const rawCookie=s.sessionCookie.split('=')[1];assert.equal(f.store.db.prepare('SELECT token_hash FROM sessions').get().token_hash,hash(rawCookie));
 assert.equal(f.store.db.prepare('SELECT token_hash FROM api_tokens').get().token_hash,hash(s.token));
 assert.equal(f.store.db.prepare('SELECT count(*) AS n FROM oauth_attempts').get().n,0);
 assert.equal((await f.exchange(s.handoff,s.verifier)).status,401);
});
test('automatic session restoration works after access token expires, without GitHub redirect',async t=>{
 const f=await fixture(t);const s=await f.signIn();f.advance(16*60*1000);
 assert.equal((await f.request('/api/me',{token:s.token})).status,401);
 const resume=await f.start('resume',s.sessionCookie);
 const url=new URL(resume.response.headers.get('location'));assert.equal(url.origin,config.origin);
 const handoff=new URLSearchParams(url.hash.slice(1)).get('code');
 assert.equal((await f.exchange(handoff,random())).status,401);
 const response=await f.exchange(handoff,resume.verifier);assert.equal(response.status,200);
 assert.equal((await f.request('/api/me',{token:(await response.json()).accessToken})).status,200);
});
test('invalid OAuth state, missing session and disallowed origins are rejected',async t=>{
 const f=await fixture(t);const noSession=await f.start('resume');
 assert.match(noSession.response.headers.get('location'),/auth=required/);
 assert.equal((await f.request('/auth/callback?state='+random()+'&code=fake')).status,400);
 assert.equal((await f.request('/api/me',{origin:'https://evil.example'})).status,403);
});
test('saved repositories are account-specific and logout revokes every token for that session',async t=>{
 const f=await fixture(t);const a=await f.signIn(),b=await f.signIn('second');
 const save=await f.request('/api/saved',{method:'PUT',body:{repo:'shazow/whatsabi'},token:a.token});assert.deepEqual((await save.json()).repos,['shazow/whatsabi']);
 assert.deepEqual((await (await f.request('/api/saved',{token:b.token})).json()).repos,[]);
 assert.equal((await f.request('/api/saved',{method:'PUT',body:{repo:'invalid'},token:a.token})).status,400);
 assert.equal((await f.request('/api/logout',{method:'POST',token:a.token})).status,200);
 assert.equal((await f.request('/api/me',{token:a.token})).status,401);
 const resume=await f.start('resume',a.sessionCookie);assert.match(resume.response.headers.get('location'),/auth=required/);
 assert.equal((await f.request('/api/me',{token:b.token})).status,200);
 const again=await f.signIn();assert.deepEqual((await (await f.request('/api/saved',{token:again.token})).json()).repos,['shazow/whatsabi']);
});
test('database persists across process restarts and expired sessions cannot resume',async t=>{
 const folder=mkdtempSync(join(tmpdir(),'rg-test-'));t.after(()=>rmSync(folder,{recursive:true,force:true}));
 const path=join(folder,'store.sqlite');let db=createStore(path);const now=Date.now(),token=random();
 db.user({id:42,login:'alice',name:'Alice',avatar:''},now);db.session('session',42,hash(token),now+1000,now);db.save(42,'owner/repo',now);db.close();
 db=createStore(path);assert.equal(db.findSession(hash(token),now).user_id,42);assert.deepEqual(db.listSaved(42),['owner/repo']);assert.equal(db.findSession(hash(token),now+1001),undefined);db.clean(now+2000);assert.equal(db.db.prepare('SELECT count(*) AS n FROM sessions').get().n,0);db.close();
});
test('GitHub adapter uses PKCE, profile-only scope, fixed callback and never calls arbitrary URLs',async()=>{
 const calls=[];const mockFetch=async(url,options)=>{calls.push([url,options]);return {ok:true,json:async()=>url.includes('access_token')?{access_token:'fake-token'}:{id:1,login:'tester',name:'Test',avatar_url:'https://avatars.githubusercontent.com/u/1'}}};
 const github=githubClient(config,mockFetch),verifier=random(),url=new URL(github.authorize(random(),verifier));
 assert.equal(url.hostname,'github.com');assert.equal(url.searchParams.get('code_challenge_method'),'S256');assert.equal(url.searchParams.get('scope'),'read:user');assert.equal(url.searchParams.get('redirect_uri'),config.api+'/auth/callback');
 const profile=await github.identity('fake-code',verifier);assert.equal(profile.login,'tester');assert.equal(calls[0][1].body.get('code_verifier'),verifier);assert.equal(calls[1][0],'https://api.github.com/user');assert.equal(calls[1][1].headers.Authorization,'Bearer fake-token');
});
test('production configuration requires HTTPS and fails closed without credentials when sign-in is enabled',()=>{
 assert.throws(()=>configFrom({GITHUB_CLIENT_ID:'a',GITHUB_CLIENT_SECRET:'b',PUBLIC_API_URL:'http://example.com'}),/HTTPS/);
 assert.throws(()=>configFrom({},true),/GITHUB_CLIENT_ID/);
 assert.equal(configFrom({},false).signInEnabled,false);
});
test('guest mode serves the catalog without a token and disables account endpoints',async t=>{
 const f=await fixture(t,false);
 const response=await f.request('/api/catalog');
 assert.equal(response.status,200);
 assert.match((await response.json()).text,/AkashChat/);
 for(const path of ['/auth/start','/auth/callback','/api/me','/api/saved'])assert.equal((await f.request(path)).status,404);
 assert.equal((await f.request('/api/exchange',{method:'POST',body:{}})).status,404);
 assert.equal((await f.request('/api/saved',{method:'PUT',body:{repo:'owner/repo'}})).status,404);
});
