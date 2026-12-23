import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {applyMetadata,parseProjects,selectProjects,safeUrl} from '../assets/catalog.js';
import {categories,routeIds,getRoute} from '../assets/categories.js';
import {counts,total} from '../assets/counts.js';
import {validateCatalog} from '../../scripts/validate-catalog.mjs';
const {files,text,projects}=await validateCatalog();
const {errors}=parseProjects(text);
test('all records parse; public aggregate counts are accurate',()=>{assert.deepEqual(errors,[]);assert.equal(projects.length,total);for(const cat of categories)assert.equal(projects.filter(p=>p.category===cat.name).length,counts[cat.id]);assert.ok(projects.every(p=>Number.isSafeInteger(p.contributors)&&p.contributors>=0));assert.ok(projects.some(p=>p.contributors<10));assert.ok(projects.some(p=>p.contributors>=10))});
test('actual static pages and prefix-preserving route resolution',()=>{for(const r of routeIds){const f=new URL('../'+(r?r+'/':'')+'index.html',import.meta.url);assert.ok(existsSync(f));const p=readFileSync(f,'utf8');assert.match(p,new RegExp((r?'\\.\\./':'\\./')+'assets/app\\.js'));assert.equal(getRoute('/en/'+(r?r+'/':''),'/en/'),r);assert.equal(getRoute('/en/'+(r?r+'/':'')+'index.html','/en/'),r)}assert.equal(getRoute('/unrelated/','/en/'),'not-found')});
test('landing page never starts authentication from a cached session hint',()=>{const source=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');assert.doesNotMatch(source,/route===['"]{2}.*sessionHint/);assert.match(source,/if\(isProtected\(route\)\|\|route==='signin'\)/)});
test('deployed frontend ships and loads repository metadata independently of the API',()=>{const app=readFileSync(new URL('../assets/app.js',import.meta.url),'utf8');const workflow=readFileSync(new URL('../../.github/workflows/pages.yml',import.meta.url),'utf8');assert.match(app,/import\(new URL\('assets\/repository-metadata\.js',base\)\)/);assert.match(workflow,/cp backend\/data\/repository-metadata\.js \.pages-output\/assets\/repository-metadata\.js/)});
test('search, scope, language and sorting compose',()=>{const list=selectProjects(projects,{category:'Web3 & Blockchain',query:'ethereum',language:'TypeScript',scope:'active',sort:'stars'});assert.ok(list.some(p=>p.name==='WhatsABI'));assert.ok(list.every(p=>p.scope==='active'&&p.tech.includes('TypeScript')));assert.equal(safeUrl('javascript:alert(1)'),null);assert.ok(parseProjects(text+'\n'+text).errors.length>0)});
test('repository metadata adds only trusted GitHub avatars',()=>{const sample=projects.slice(0,2);const result=applyMetadata(sample,{[sample[0].id]:{avatar:'https://avatars.githubusercontent.com/u/1?v=4'},[sample[1].id]:{avatar:'https://example.com/avatar.png'}});assert.equal(result[0].avatar,'https://avatars.githubusercontent.com/u/1?v=4');assert.equal(result[1].avatar,undefined)});

test('one separately maintained file per category with independent numbering',()=>{assert.equal(files.length,categories.length);for(const file of files){const c=categories.find(c=>c.id===file.id);assert.ok(c);assert.match(file.text,/^1\. /);assert.ok(parseProjects(file.text).projects.every(p=>p.category===c.name));}const headings=[...text.matchAll(/^(\d+)\. /gm)].map(m=>Number(m[1]));assert.deepEqual(headings,Array.from({length:projects.length},(_,i)=>i+1));});
