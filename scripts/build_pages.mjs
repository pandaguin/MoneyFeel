import {cp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {refreshCatalog} from '../worker/refresh.js';
import baseline from '../web/catalog.js';
let catalog=baseline;
// Recover the last successful public snapshot so failed sources cannot roll data back.
if(process.env.PAGES_CATALOG_URL){
 try{
  const response=await fetch(process.env.PAGES_CATALOG_URL,{signal:AbortSignal.timeout(20000)});
  if(response.ok){
   const text=await response.text();
   const saved=JSON.parse(text.replace(/^export default\s*/, '').replace(/;\s*$/,''));
   if(saved.schemaVersion===baseline.schemaVersion&&saved.countries?.length===baseline.countries.length&&saved.builtAt>=baseline.builtAt)catalog=saved;
  }
 }catch(error){console.warn('Previous Pages snapshot unavailable:',error.message);}
}
if(process.env.REFRESH_DATA==='1'){
 const updated=await refreshCatalog(catalog);catalog=updated.catalog;
 console.log(JSON.stringify(updated.report,null,2));
}
await rm('dist/pages',{recursive:true,force:true});
await mkdir('dist/pages',{recursive:true});
await cp('web','dist/pages',{recursive:true});
await writeFile('dist/pages/catalog.js','export default '+JSON.stringify(catalog)+';\n');
await writeFile('dist/pages/.nojekyll','');
console.log('GitHub Pages build ready: dist/pages');
