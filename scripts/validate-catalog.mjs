import {readCatalogFiles,combineCatalog} from '../backend/src/catalog-files.js';
import {parseProjects,rewardModels,returnTypes} from '../frontend/assets/catalog.js';
import {categories} from '../frontend/assets/categories.js';

export async function validateCatalog(directory) {
 const files=await readCatalogFiles(directory);
 const fileIds=new Set(files.map(f=>f.id));
 for(const c of categories)if(!fileIds.has(c.id))throw Error('Missing category file: '+c.id+'.txt');
 for(const f of files){
  const c=categories.find(c=>c.id===f.id);
  if(!c)throw Error('Unknown category file: '+f.id+'.txt');
  if(!f.text.trim())continue;
  const {projects,errors}=parseProjects(f.text);
  if(errors.length)throw Error(f.id+'.txt: '+errors.join('\n'));
  for(const p of projects){
   if(p.category!==c.name)throw Error(f.id+'.txt: '+p.name+' has incorrect Category: '+p.category);
   if(!p.ecosystem||!p.rewardModel||!p.rewardStatus||!p.opportunity)throw Error(f.id+'.txt: '+p.name+' is missing reward pathway information.');
   if(!rewardModels.includes(p.rewardModel))throw Error(f.id+'.txt: '+p.name+' has an unsupported reward model.');
   if(!p.returns.length)throw Error(f.id+'.txt: '+p.name+' is missing contribution return information.');
   if(p.returns.some(type=>type!==returnTypes[0])&&!p.returnDetails)throw Error(f.id+'.txt: '+p.name+' is missing non-financial return evidence.');
  }
 }
 const text=combineCatalog(files);
 const {projects,errors}=parseProjects(text);
 if(errors.length)throw Error(errors.join('\n'));
 return {files,text,projects};
}
