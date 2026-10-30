import {refreshCatalog,applyProviderPatch,updateContext} from './refresh.js';
// BASELINE, ASSETS and UPDATE_INSTRUCTIONS are embedded by build_runtime.mjs.
const LIVE_KEY='moneyfeel/catalog-v1.json';
const apiJson=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
async function readLive(env){if(!env.BUCKET)throw new Error('Persistent data storage is unavailable');const saved=await env.BUCKET.get(LIVE_KEY);return {data:saved?await saved.json():structuredClone(BASELINE),etag:saved?.etag??null};}
async function commitLive(env,previous,next){
 const condition=previous.etag?{etagMatches:previous.etag}:new Headers({'If-None-Match':'*'});
 const saved=await env.BUCKET.put(LIVE_KEY,JSON.stringify(next),{onlyIf:condition,httpMetadata:{contentType:'application/json'}});if(!saved)throw new Error('Another update completed first. Read the latest state and retry.');
 await env.BUCKET.put('moneyfeel/previous-v1.json',JSON.stringify(previous.data),{httpMetadata:{contentType:'application/json'}});
 return saved.etag;
}
function statusOf(data){return {workflowRevision:'moneyfeel-refresh-v1',dataVersion:data.builtAt,coverage:data.counts,...data.refreshStatus,providers:data.refreshStatus?.providers??{}};}
async function performRefresh(env,args={}){const previous=await readLive(env);const updated=await refreshCatalog(previous.data,{nostosUrl:args.nostosUrl});const etag=await commitLive(env,previous,updated.catalog);return {...updated.report,revision:etag};}
async function publishObservations(env,args){const previous=await readLive(env),next=structuredClone(previous.data),now=new Date().toISOString();const result=applyProviderPatch(next,args,now);if(args.dryRun)return {validated:true,...result};next.refreshStatus??={providers:{}};next.refreshStatus.providers??={};next.refreshStatus.providers[args.source]={...result,status:'ok',checkedAt:now,notes:args.notes??''};next.refreshStatus.status=Object.values(next.refreshStatus.providers).some(r=>['error','needs-review'].includes(r.status))?'partial':'ok';if(result.changed)next.builtAt=now;const etag=await commitLive(env,previous,next);return {...result,revision:etag};}
async function recordSourceCheck(env,args){if(!['bea','japan','malaysia','vietnam'].includes(args.source)||!['unchanged','needs-review','error'].includes(args.status))throw new Error('Unsupported source check');const previous=await readLive(env),next=structuredClone(previous.data),now=new Date().toISOString();next.refreshStatus??={providers:{}};next.refreshStatus.providers??={};next.refreshStatus.providers[args.source]={...next.refreshStatus.providers[args.source],status:args.status,checkedAt:now,url:next.sources[args.source].url,notes:String(args.notes??'').slice(0,1200)};next.refreshStatus.status=Object.values(next.refreshStatus.providers).some(r=>['error','needs-review'].includes(r.status))?'partial':'ok';await commitLive(env,previous,next);return statusOf(next);}
const toolsList=[
 {name:'refresh_moneyfeel_prices',description:'Fetch and validate the latest Nostos, World Bank, OECD and complete Eurostat price observations. Persist valid changes and retain previous data for failed sources. Owner-private shared dataset only.',inputSchema:{type:'object',properties:{nostosUrl:{type:'string',description:'Optional newly discovered Nostos JSON URL on nostos.navoy.io/data/.'}},additionalProperties:false}},
 {name:'moneyfeel_update_context',description:'Read saved refresh instructions, current observation periods and exact official source-area IDs for annual data updates.',inputSchema:{type:'object',properties:{},additionalProperties:false}},
 {name:'publish_moneyfeel_observations',description:'Validate and atomically publish one complete annual official provider series after checking its primary source, geography, period and basket. Missing or invalid series are rejected. Read update context first.',inputSchema:{type:'object',properties:{source:{type:'string',enum:['bea','japan','malaysia','vietnam']},period:{type:'string'},sourceUrl:{type:'string'},sha256:{type:'string'},geographyVerified:{type:'boolean'},nationalReference:{type:'number'},notes:{type:'string'},dryRun:{type:'boolean'},records:{type:'array',items:{type:'object',properties:{areaId:{type:'string'},all:{type:'number'},withoutRent:{type:['number','null']}},required:['areaId','all'],additionalProperties:false}}},required:['source','period','sourceUrl','sha256','geographyVerified','records'],additionalProperties:false}},
 {name:'record_moneyfeel_source_check',description:'Record that an annual primary source has no verified newer data, needs review, or failed. A landing page date or cover-only PDF is not evidence of a new statistical release.',inputSchema:{type:'object',properties:{source:{type:'string',enum:['bea','japan','malaysia','vietnam']},status:{type:'string',enum:['unchanged','needs-review','error']},notes:{type:'string'}},required:['source','status','notes'],additionalProperties:false}},
 {name:'moneyfeel_data_status',description:'Read persisted refresh outcomes, observation periods and data version.',inputSchema:{type:'object',properties:{},additionalProperties:false}}
];
async function executeTool(name,args,env){switch(name){case'refresh_moneyfeel_prices':return performRefresh(env,args);case'moneyfeel_update_context':return {instructions:UPDATE_INSTRUCTIONS,...updateContext((await readLive(env)).data)};case'publish_moneyfeel_observations':return publishObservations(env,args);case'record_moneyfeel_source_check':return recordSourceCheck(env,args);case'moneyfeel_data_status':return statusOf((await readLive(env)).data);default:throw new Error('Unknown tool');}}
export default {async fetch(request,env){
 const url=new URL(request.url),path=url.pathname;
 try{
  if(request.method==='POST'){
   // The Site remains owner-private. Sites validates visitor/service access before dispatch.
   // Do not make this Site public without adding separate owner authorization for writers.
   if(request.headers.has('Origin')&&request.headers.get('Origin')!==url.origin)return apiJson({error:'Cross-origin writes are not allowed'},403);
   if(!request.headers.get('content-type')?.includes('application/json'))return apiJson({error:'JSON body required'},415);
   const text=await request.text();if(text.length>2000000)return apiJson({error:'Request is too large'},413);const body=JSON.parse(text);
   if(path==='/mcp'){
    const id=body.id??null;
    if(body.method==='server/discover')return apiJson({jsonrpc:'2.0',id,result:{supportedVersions:['2026-07-28'],capabilities:{tools:{}}}});
    if(body.method==='initialize')return apiJson({jsonrpc:'2.0',id,result:{protocolVersion:'2026-07-28',capabilities:{tools:{}},serverInfo:{name:'MoneyFeel',version:'1.0.0'}}});
    if(body.method==='tools/list')return apiJson({jsonrpc:'2.0',id,result:{tools:toolsList}});
    if(body.method==='tools/call'){try{const result=await executeTool(body.params.name,body.params.arguments??{},env);return apiJson({jsonrpc:'2.0',id,result:{content:[{type:'text',text:JSON.stringify(result)}]}});}catch(error){return apiJson({jsonrpc:'2.0',id,result:{isError:true,content:[{type:'text',text:String(error.message)}]}});}}
    if(body.method?.startsWith('notifications/'))return new Response(null,{status:202});
    return apiJson({jsonrpc:'2.0',id,error:{code:-32601,message:'Method not found'}});
   }
   if(path==='/api/refresh')return apiJson(await performRefresh(env,body));
   if(path==='/api/price-update')return apiJson(await publishObservations(env,body));
   if(path==='/api/source-check')return apiJson(await recordSourceCheck(env,body));
   return apiJson({error:'Not found'},404);
  }
  if(!['GET','HEAD'].includes(request.method))return apiJson({error:'Method not allowed'},405);
  if(path==='/api/data-status')return apiJson(statusOf((await readLive(env)).data));
  if(path==='/api/update-context')return apiJson(updateContext((await readLive(env)).data));
  if(path==='/api/update-instructions')return new Response(UPDATE_INSTRUCTIONS,{headers:{'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}});
  if(path==='/catalog.js'){
   let data;try{data=(await readLive(env)).data;}catch{data=BASELINE;}
   return new Response(request.method==='HEAD'?null:'export default '+JSON.stringify(data)+';\n',{headers:{'content-type':'text/javascript; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'}});
  }
  const asset=ASSETS[path==='/'?'/index.html':path];if(!asset)return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:asset.body,{headers:{'content-type':asset.type,'cache-control':'no-cache','x-content-type-options':'nosniff','referrer-policy':'strict-origin-when-cross-origin'}});
 }catch(error){return apiJson({error:String(error.message).slice(0,400)},500);}
}};
