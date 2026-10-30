import{readFile,mkdir,writeFile,rm}from'node:fs/promises';
const manifest=JSON.parse(await readFile('.openai/hosting.json','utf8'));if(manifest.static)throw Error('Remove static configuration before building the hosted updater');
const catalogText=await readFile('web/catalog.js','utf8');const baseline=JSON.parse(catalogText.split('export default ')[1].trim().replace(/;$/,''));
const types={html:'text/html; charset=utf-8',css:'text/css; charset=utf-8',js:'text/javascript; charset=utf-8',svg:'image/svg+xml'};const assets={};
for(const filename of ['index.html','styles.css','app.js','data.js','dial.js','favicon.svg'])assets['/'+filename]={type:types[filename.split('.').pop()],body:await readFile('web/'+filename,'utf8')};
const refresh=(await readFile('worker/refresh.js','utf8')).replace(/^export /gm,'');const runtime=(await readFile('worker/runtime.js','utf8')).replace(/^import .*;\n/,'');const instructions=await readFile('docs/automatic-updates.md','utf8');
const source=`const BASELINE=${JSON.stringify(baseline)};\nconst ASSETS=${JSON.stringify(assets)};\nconst UPDATE_INSTRUCTIONS=${JSON.stringify(instructions)};\n${refresh}\n${runtime}`;
await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});await writeFile('dist/server/index.js',source);await writeFile('dist/.openai/hosting.json',JSON.stringify(manifest,null,2)+'\n');console.log('Built hosted runtime with embedded frontend and baseline fallback');
