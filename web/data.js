import catalog from './catalog.js?v=navy1';
export const sources=catalog.sources,coverage=catalog.counts,snapshotDate=catalog.builtAt.slice(0,10),refreshStatus=catalog.refreshStatus??{};
export const countries=catalog.countries.map(country=>({...country,flag:String.fromCodePoint(...[...country.id].map(c=>127397+c.charCodeAt())),symbol:new Intl.NumberFormat('en-US',{style:'currency',currency:country.currency,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(p=>p.type==='currency')?.value??country.currency}));
export const cityLookup=new Map(countries.flatMap(country=>country.cities.map(city=>[city.id,{...city,country}])));
export function resolveCityId(id){return catalog.aliases[id]??(cityLookup.has(id)?id:null);}
export const findCity=id=>cityLookup.get(resolveCityId(id));
const positive=n=>Number.isFinite(n)&&n>0;
const observations=city=>[...(city.local?[{nationalReference:100,baseline:'National average = 100',...city.local}]:[]),...(city.observations??[])];
const scopeLabel=scope=>({city:'City index',metro:'Metro index',region:'Regional proxy','city-estimate':'Published city estimate',country:'Country average'})[scope]??'Reference';
function detail(o,field='all'){return {source:o.source,period:o.period,area:o.area,value:o[field],unit:o.unit??'index',baseline:o.baseline??'National average = 100',note:o.profile??o.note??''};}
function evidence(city,{observation=null,baseline=null,budget=null,field='all'}={}){
 const details=[];if(baseline)details.push({source:baseline.source,period:baseline.period,area:city.country.name,value:baseline.value,unit:'index',baseline:'US = 100',note:'National consumer price level'});
 if(observation)details.push(detail(observation,field));if(budget)details.push(...budget.details);
 const scope=observation?.scope??budget?.scope??(baseline?'country':'reference');
 return {city:city.name,country:city.country.name,source:details[0]?.source??null,period:observation?.period??budget?.period??baseline?.period??null,countryValue:baseline?.value??null,local:observation,label:scopeLabel(scope),scope,details};
}
function countryBaselines(a,b){
 if(a.oecd&&b.oecd&&a.oecd.period===b.oecd.period)return [a,b].map(c=>({source:'oecd',value:c.oecd.value,period:c.oecd.period}));
 const periods=Object.keys(a.worldbank??{}).filter(year=>positive(b.worldbank?.[year])).sort().reverse();
 if(!periods.length)return null;const period=periods[0];return [a,b].map(c=>({source:'worldbank',value:c.worldbank[period],period}));
}
const providerNotes={
 bea:'Both locations use the same official US metro-area price survey. Metro boundaries cover more than the named city.',
 japan:'Both locations use the same official Japanese city price survey. Tokyo represents the ward area; imputed owner-occupied rents are excluded.',
 eurostat:'Official city comparison for an international-staff spending basket, with Brussels as reference. It is not an average resident budget. Eurostat is not responsible for MoneyFeel calculations.',
 malaysia:'Published single-person decent-living expenditure requirements for Malaysian citizen households. This is a living-standard basket, not a pure identical-goods price index. City and district observations have different boundaries.',
 vietnam:'Official province/municipality price indices, Hanoi = 100. These are regional proxies for cities, using the merged 2025 boundaries.'
};
function budgetFor(city,includeRent){
 const field=includeRent?'all':'withoutRent';
 if(positive(city.budget?.[field])){const b=city.budget;return {value:b[field],scope:'city-estimate',period:b.period,model:false,details:[{...detail(b,field),baseline:'Published single-person budget in USD',note:`${b.upstreamName} via Nostos. ${includeRent?'Includes housing.':'Estimated by subtracting the published outside-centre one-bedroom rent from the monthly total.'} ${b.note}`} ]};}
 const regional=observations(city).find(o=>o.source==='vietnam');
 const anchor=findCity('hanoi')?.budget;
 if(includeRent&&regional&&positive(anchor?.all))return {value:anchor.all*regional.all/100,scope:'region',period:regional.period,model:true,details:[detail(regional),{...detail(anchor),baseline:'Hanoi budget in USD',note:'MoneyFeel anchor model: Hanoi monthly estimate × regional SCOLI ÷ 100. A regional proxy, not an observed city budget.'}]};
 return null;
}
export function compare(home,destination,includeRent=true,custom=null){
 const pair=[home,destination],field=includeRent?'all':'withoutRent';
 const unavailable=(label,note)=>({score:null,kind:'unavailable',label,notes:[note],sides:pair.filter(Boolean).map(c=>evidence(c)),includeRent});
 if(!home||!destination)return unavailable('Data unavailable','Choose two supported locations.');
 if(custom){if(![custom.homeCost,custom.destinationCost,custom.rate].every(positive))throw new RangeError('Costs and exchange rate must be positive.');return {score:home.id===destination.id?100:custom.homeCost*custom.rate/custom.destinationCost*100,kind:'custom',label:'Your own costs',notes:['Calculated from the matched budgets and exchange rate you entered. These costs are private to this tab.'],sides:pair.map(c=>evidence(c)),includeRent};}
 if(home.id===destination.id)return {score:100,kind:'identity',label:'Same location',notes:['The same location is always 100. This is an identity, not a separate price survey.'],sides:pair.map(c=>evidence(c)),includeRent};
 // Prefer a compatible official survey shared by both locations; retain every alternative.
 for(const a of observations(home)){
  const b=observations(destination).find(o=>o.source===a.source&&o.period===a.period&&positive(o[field]));
  if(!b||!positive(a[field]))continue;
  const regional=a.scope==='region'||b.scope==='region';const label=regional?'Regional proxy comparison':a.source==='malaysia'?'Local living-cost comparison':a.scope==='metro'?'Metro price comparison':a.source==='eurostat'?'City comparison · staff basket':'City price comparison';
  return {score:a[field]/b[field]*100,kind:regional?'regional':'local',label,notes:[providerNotes[a.source]],sides:pair.map((c,i)=>evidence(c,{observation:i?b:a,field})),includeRent};
 }
 const budgets=pair.map(c=>budgetFor(c,includeRent));
 if(budgets.every(Boolean)){
  const regional=budgets.some(b=>b.model);const notes=['Published single-person city budgets from Nostos, with each upstream source and date retained. These are estimates, not official city price surveys. Source baskets and dates may differ; WhereNext-derived budgets are scaled by Nostos and may use a rent floor.'];
  if(regional)notes.push('A location without a city budget uses its Vietnamese regional index anchored to Nostos’s Hanoi budget. This combines a regional observation with a modeled city estimate.');
  if(!includeRent)notes.push('Rent-free totals are estimated by subtracting published outside-centre one-bedroom rents. Missing rents are never guessed.');
  return {score:budgets[0].value/budgets[1].value*100,kind:regional?'regional-estimate':'published',label:regional?'Regional / city estimate':'Published city estimate',notes,sides:pair.map((c,i)=>evidence(c,{budget:budgets[i]})),includeRent};
 }
 if(!includeRent)return unavailable('Rent-free data unavailable','No compatible rent-free comparison is available for both locations. Include rent, or enter your own comparable rent-free budgets.');
 const baselines=countryBaselines(home.country,destination.country);
 if(!baselines)return unavailable('No compatible source pair','No compatible local budgets or shared national reference period are available. Enter your own comparable budgets.');
 const local=pair.map(c=>observations(c).find(o=>positive(o.nationalReference)&&positive(o.all))??null);
 const adjusted=local.some(Boolean);const values=pair.map((c,i)=>baselines[i].value*(local[i]?local[i].all/local[i].nationalReference:1));
 const notes=[];
 if(adjusted)notes.push('MoneyFeel estimate: national consumer price levels adjusted with a published local-to-national factor. Survey baskets and dates can differ. This combined index is not an official international city index.');
 if(local.some(o=>o?.source==='malaysia'))notes.push('Malaysian factors describe single-person decent-living expenditure requirements, rather than a pure identical-goods price index.');
 if(local.some(o=>!o))notes.push(adjusted?'The location without a compatible local factor uses its country average.':'Both locations use country averages. Local prices may differ; two cities in the same country share the same estimate.');
 if(pair.some((c,i)=>!local[i]&&(c.budget||observations(c).length)))notes.push('Other local data exists for this route but cannot be combined into a compatible pair for this calculation.');
 if(baselines[0].period==='2021')notes.push('Older reference: both countries use the 2021 benchmark. It does not represent current prices.');
 return {score:values[0]/values[1]*100,kind:adjusted?'estimate':'country',label:adjusted?(local.some(o=>o?.scope==='region')?'Region-adjusted estimate':'City-adjusted estimate'):'Country average estimate',notes,sides:pair.map((c,i)=>evidence(c,{observation:local[i],baseline:baselines[i]})),includeRent};
}
export const getScore=(home,destination,includeRent=true,custom=null)=>compare(home,destination,includeRent,custom).score;
export function dialFraction(score){return score<=100?Math.max(0,score)/200:Math.min(1,.5+(score-100)/800);}
