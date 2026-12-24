import {createHash, randomBytes, timingSafeEqual} from 'node:crypto';
import {SIGN_IN_ENABLED} from './features.js';
export const random=()=>randomBytes(32).toString('base64url');
export const hash=value=>createHash('sha256').update(value).digest('hex');
export const challenge=value=>createHash('sha256').update(value).digest('base64url');
export const validToken=value=>typeof value==='string'&&/^[A-Za-z0-9_-]{43}$/.test(value);
export function equal(a,b){return validToken(a)&&validToken(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))}
export function cookies(header=''){const result=Object.create(null);for(const part of header.split(';')){const i=part.indexOf('=');if(i<0)continue;const k=part.slice(0,i).trim();const v=part.slice(i+1).trim();if(!(k in result))result[k]=v}return result}
export function cookie(name,value,maxAge,secure){return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(0,Math.floor(maxAge))}${secure?'; Secure':''}`}
export function configFrom(env, signInEnabled=SIGN_IN_ENABLED){
 const front=new URL(env.FRONTEND_URL||'http://localhost:8000/signin/');
 const api=new URL(env.PUBLIC_API_URL||'http://localhost:8787');
 for(const u of [front,api]){
  if(u.username||u.password||u.search||u.hash)throw Error('Use absolute URLs without credentials, query or fragment.');
  if(u.protocol!=='https:'&&!(u.protocol==='http:'&&['localhost','127.0.0.1'].includes(u.hostname)))throw Error('HTTPS is required outside localhost.');
 }
 if(api.pathname!=='/')throw Error('PUBLIC_API_URL must be the API origin, without a path.');
 if(!front.pathname.endsWith('/'))throw Error('FRONTEND_URL must end with /.');
 if(signInEnabled)for(const k of ['GITHUB_CLIENT_ID','GITHUB_CLIENT_SECRET'])if(!env[k]||env[k]==='replace-me')throw Error('Set '+k+' in the backend environment.');
 const days=Number(env.SESSION_DAYS||30);if(!Number.isInteger(days)||days<1||days>90)throw Error('SESSION_DAYS must be 1–90.');
 const port=Number(env.PORT||8787);if(!Number.isInteger(port)||port<1||port>65535)throw Error('Invalid PORT.');
 return {signInEnabled,frontend:front.href,origin:front.origin,api:api.origin,secure:api.protocol==='https:',clientId:env.GITHUB_CLIENT_ID,clientSecret:env.GITHUB_CLIENT_SECRET,days,port,dbPath:env.DATABASE_PATH||'./storage/repo-guides.sqlite'};
}
export function safeProfile(profile){
 if(!Number.isSafeInteger(profile?.id)||profile.id<=0||typeof profile.login!=='string'||!/^[-A-Za-z0-9]{1,39}$/.test(profile.login))throw Error('Invalid GitHub identity.');
 let avatar='';try{const u=new URL(profile.avatar_url);if(u.protocol==='https:'&&u.hostname==='avatars.githubusercontent.com'&&!u.username&&!u.password)avatar=u.href}catch{}
 return {id:profile.id,login:profile.login,name:typeof profile.name==='string'?profile.name.slice(0,160):'',avatar};
}
