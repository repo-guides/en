import {writeFileSync} from 'node:fs';
const raw=process.env.API_BASE;
if(!raw)throw Error('Set the public API_BASE repository Actions variable.');
const url=new URL(raw);
if(url.protocol!=='https:'||url.pathname!=='/'||url.username||url.password||url.search||url.hash)throw Error('API_BASE must be an HTTPS origin.');
writeFileSync(new URL('../frontend/assets/config.js',import.meta.url),'export const API_BASE = '+JSON.stringify(url.origin)+';\n');
