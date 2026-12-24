import {createServer} from 'node:http';
import {resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {configFrom,random,hash,challenge,validToken,equal,cookies,cookie} from './security.js';
import {createStore} from './db.js';
import {githubClient} from './github.js';
import {repositoryMetadata} from '../data/repository-metadata.js';
import {readCatalog,defaultCatalogDirectory} from './catalog-files.js';
const TTL=15*60*1000, HANDOFF=120*1000, OAUTH=10*60*1000;
class HttpError extends Error{constructor(status,message){super(message);this.status=status}}
async function body(req){
 if(!req.headers['content-type']?.startsWith('application/json'))throw new HttpError(415,'Expected JSON.');
 let text='';
 for await(const chunk of req){text+=chunk.toString();if(Buffer.byteLength(text)>4096)throw new HttpError(413,'Request too large.')}
 try{const result=JSON.parse(text);if(!result||Array.isArray(result)||typeof result!=='object')throw Error();return result}catch{throw new HttpError(400,'Invalid JSON.')}
}
function json(res,status,value){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8'});res.end(JSON.stringify(value))}
function redirect(res,url,setCookie){if(setCookie)res.setHeader('Set-Cookie',setCookie);res.writeHead(303,{Location:url});res.end()}
const slugPattern=/^[\w.-]{1,100}\/[\w.-]{1,100}$/;
export function createApp(config,{store=createStore(config.dbPath),github=githubClient(config),catalogDirectory=defaultCatalogDirectory,now=Date.now}={}){
 const cookieName=(config.secure?'__Host-':'')+'rg_session';
 const oauthName=(config.secure?'__Host-':'')+'rg_oauth';
 const finish=(res,params,headers)=>{const target=new URL(config.frontend);target.hash=new URLSearchParams(params).toString();redirect(res,target.href,headers)};
 const makeHandoff=(res,sessionId,clientChallenge,flow,headers)=>{const code=random();store.handoff(hash(code),sessionId,clientChallenge,now()+HANDOFF);finish(res,{code,flow},headers)};
 const cleanup=setInterval(()=>{try{store.clean(now())}catch{console.error('Database cleanup failed.')}},60000);cleanup.unref();
 // Basic instance-wide safety limit for auth initiation. Apply production edge limits as well.
 let windowStart=0,authCount=0;
 const handler=async(req,res)=>{
  res.setHeader('Cache-Control','no-store');res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');res.setHeader('Content-Security-Policy',"default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  if(config.secure)res.setHeader('Strict-Transport-Security','max-age=31536000');
  res.setHeader('Vary','Origin');
  const origin=req.headers.origin;
  if(origin===config.origin){res.setHeader('Access-Control-Allow-Origin',origin);res.setHeader('Access-Control-Allow-Methods','GET, POST, PUT, DELETE, OPTIONS');res.setHeader('Access-Control-Allow-Headers','Authorization, Content-Type');res.setHeader('Access-Control-Max-Age','600')}
  try{
   const url=new URL(req.url,config.api),path=url.pathname,method=req.method;
   if(path==='/health'&&method==='GET')return json(res,200,{ok:true});
   if(method==='OPTIONS'){if(origin!==config.origin)throw new HttpError(403,'Origin not allowed.');res.writeHead(204);return res.end()}
   if(path.startsWith('/api/')&&origin!==config.origin)throw new HttpError(403,'Origin not allowed.');
   if(config.signInEnabled===false){
    if(path==='/api/catalog'&&method==='GET')return json(res,200,{text:await readCatalog(catalogDirectory),metadata:repositoryMetadata});
    if(path.startsWith('/auth/')||path.startsWith('/api/'))throw new HttpError(404,'Not found.');
   }
   if(path==='/auth/start'&&method==='GET'){
    const time=now();if(time-windowStart>=60000){windowStart=time;authCount=0}if(++authCount>1200)throw new HttpError(429,'Try again shortly.');
    const clientChallenge=url.searchParams.get('challenge'),flow=url.searchParams.get('flow'),mode=url.searchParams.get('mode');
    if(!validToken(clientChallenge)||!validToken(flow)||!['resume','signin'].includes(mode))throw new HttpError(400,'Invalid authentication request.');
    const jar=cookies(req.headers.cookie),sessionToken=jar[cookieName];
    if(validToken(sessionToken)){const session=store.findSession(hash(sessionToken),time);if(session)return makeHandoff(res,session.id,clientChallenge,flow)}
    if(mode==='resume')return finish(res,{auth:'required',flow});
    const state=random(),verifier=random();store.attempt(hash(state),verifier,clientChallenge,flow,time+OAUTH);
    return redirect(res,github.authorize(state,verifier),cookie(oauthName,state,OAUTH/1000,config.secure));
   }
   if(path==='/auth/callback'&&method==='GET'){
    const state=url.searchParams.get('state'),jar=cookies(req.headers.cookie);
    if(!validToken(state)||!equal(state,jar[oauthName]))throw new HttpError(400,'Invalid or expired sign-in request. Return to Repo Guides and try again.');
    const attempt=store.consumeAttempt(hash(state),now());
    if(!attempt)throw new HttpError(400,'Sign-in request already used or expired. Return to Repo Guides and try again.');
    const clear=cookie(oauthName,'',0,config.secure);
    if(url.searchParams.has('error'))return finish(res,{auth:'denied',flow:attempt.flow},clear);
    const code=url.searchParams.get('code');
    if(!code||code.length>1024)return finish(res,{auth:'failed',flow:attempt.flow},clear);
    let profile;try{profile=await github.identity(code,attempt.github_verifier)}catch{return finish(res,{auth:'failed',flow:attempt.flow},clear)}
    const time=now();store.user(profile,time);
    const token=random(),sessionId=random(),life=config.days*86400;
    store.session(sessionId,profile.id,hash(token),time+life*1000,time);
    return makeHandoff(res,sessionId,attempt.challenge,attempt.flow,[clear,cookie(cookieName,token,life,config.secure)]);
   }
   if(path==='/api/exchange'&&method==='POST'){
    const {code,verifier}=await body(req);
    if(!validToken(code)||!validToken(verifier))throw new HttpError(400,'Invalid exchange.');
    const token=random(),time=now();
    if(!store.exchange(hash(code),challenge(verifier),hash(token),time+TTL,time))throw new HttpError(401,'Expired or invalid sign-in exchange.');
    return json(res,200,{accessToken:token,expiresIn:TTL/1000});
   }
   if(path.startsWith('/api/')){
    const a=req.headers.authorization||'',token=a.startsWith('Bearer ')?a.slice(7):'';
    const who=validToken(token)?store.authenticate(hash(token),now()):null;
    if(!who)throw new HttpError(401,'Sign-in required.');
    const {id,login,name,avatar}=who;
    if(path==='/api/me'&&method==='GET')return json(res,200,{id,login,name,avatar});
    if(path==='/api/catalog'&&method==='GET')return json(res,200,{text:await readCatalog(catalogDirectory),metadata:repositoryMetadata});
    if(path==='/api/saved'&&method==='GET')return json(res,200,{repos:store.listSaved(id)});
    if(path==='/api/saved'&&['PUT','DELETE'].includes(method)){
     const data=await body(req),repo=typeof data.repo==='string'?data.repo.toLowerCase():'';
     if(!slugPattern.test(repo))throw new HttpError(400,'Invalid repository.');
     if(method==='PUT')store.save(id,repo,now());else store.unsave(id,repo);
     return json(res,200,{repos:store.listSaved(id)});
    }
    if(path==='/api/logout'&&method==='POST'){store.logout(who.session_id);return json(res,200,{ok:true})}
   }
   throw new HttpError(404,'Not found.');
  }catch(e){if(!res.headersSent){const status=e.status||500;if(status===500)console.error('API request failed.');json(res,status,{error:status===500?'Service temporarily unavailable.':e.message})}else res.end()}
 };
 const server=createServer(handler);server.requestTimeout=20000;server.headersTimeout=10000;server.maxHeadersCount=50;
 server.on('close',()=>{clearInterval(cleanup);store.close()});
 return server;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const config=configFrom(process.env);const server=createApp(config);server.listen(config.port,'0.0.0.0',()=>console.log('Repo Guides API listening on port '+config.port));
}
