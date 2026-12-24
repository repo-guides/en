import {mkdirSync,writeFileSync} from 'node:fs';
import {validateCatalog} from './validate-catalog.mjs';
import {categories,routeIds,legacyRoutes} from '../frontend/assets/categories.js';
const root=new URL('../frontend/',import.meta.url);
const {projects}=await validateCatalog();
const counts=Object.fromEntries(categories.map(c=>[c.id,projects.filter(p=>p.category===c.name).length]));
if(Object.values(counts).reduce((a,b)=>a+b,0)!==projects.length)throw Error('Unknown category in catalog');
writeFileSync(new URL('assets/counts.js',root),'// Public aggregate counts; no repository records.\nexport const counts = '+JSON.stringify(counts)+';\nexport const total = '+projects.length+';\n');
const titles={'':'Discover Web3 projects',signin:'Sign in',repositories:'All repositories',saved:'Saved repositories',about:'About',privacy:'Privacy',...Object.fromEntries(categories.map(c=>[c.id,c.name]))};
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
for(const r of [...routeIds,...Object.keys(legacyRoutes)]){const directory=new URL(r?r+'/':'',root);mkdirSync(directory,{recursive:true});const prefix=r?'../':'./';writeFileSync(new URL('index.html',directory),`<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' https://avatars.githubusercontent.com; connect-src 'self' https: http://localhost:8787 http://127.0.0.1:8787; object-src 'none'; base-uri 'none'; form-action 'none'">
<title>${escape(titles[legacyRoutes[r]||r])} · Repo Guides</title>
<meta name="description" content="Discover open-source Web3 projects by technical expertise, ecosystem and documented contributor reward pathways.">
<link rel="icon" href="${prefix}assets/logo.svg" type="image/svg+xml">
<link rel="stylesheet" href="${prefix}assets/styles.css">
<script type="module" src="${prefix}assets/app.js"></script>
</head><body><a class="skip" href="#main">Skip to content</a><div id="app"><main><p>Loading Repo Guides…</p></main></div><noscript>Repo Guides requires JavaScript for sign-in and browsing.</noscript></body></html>`);}
writeFileSync(new URL('.nojekyll',root),'');
