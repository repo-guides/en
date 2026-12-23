import {readdir,readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

export const defaultCatalogDirectory = new URL('../data/categories/',import.meta.url);

// Only regular .txt files with route-compatible category IDs are catalog inputs.
// No request parameter controls filesystem access.
export async function readCatalogFiles(directory=defaultCatalogDirectory) {
 const path=directory instanceof URL?fileURLToPath(directory):directory;
 const entries=await readdir(path,{withFileTypes:true});
 const files=entries.filter(e=>e.isFile()&&/^[a-z0-9]+(?:-[a-z0-9]+)*\.txt$/.test(e.name)).sort((a,b)=>a.name.localeCompare(b.name));
 if(!files.length)throw Error('No category catalog files found.');
 return Promise.all(files.map(async file=>({id:file.name.slice(0,-4),text:(await readFile(join(path,file.name),'utf8')).trim()})));
}

// Each file has independent numbering. Preserve the original API text format
// while supplying continuous numbers in the combined response.
export function combineCatalog(files) {
 let number=0;
 return files.map(({text})=>text.replace(/^[ \t]*\d+\.[ \t]+/gm,()=>String(++number)+'. ')).join('\n\n')+'\n';
}
export async function readCatalog(directory=defaultCatalogDirectory) {
 return combineCatalog(await readCatalogFiles(directory));
}
