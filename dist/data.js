import catalog from './catalog.js';
export const sources = catalog.sources;
export const coverage = catalog.counts;
export const snapshotDate = catalog.builtAt.slice(0,10);
export const countries = catalog.countries.map(country=>({...country,flag:String.fromCodePoint(...[...country.id].map(c=>127397+c.charCodeAt())),symbol:new Intl.NumberFormat('en-US',{style:'currency',currency:country.currency,currencyDisplay:'narrowSymbol'}).formatToParts(0).find(p=>p.type==='currency')?.value??country.currency}));
export const cityLookup = new Map(countries.flatMap(country=>country.cities.map(city=>[city.id,{...city,country}])));
export function resolveCityId(id){return catalog.aliases[id]??(cityLookup.has(id)?id:null);}
export const findCity=id=>cityLookup.get(resolveCityId(id));
function evidence(city,baseline=null){return {city:city.name,country:city.country.name,source:baseline?.source??null,period:baseline?.period??null,countryValue:baseline?.value??null,local:city.local??null,label:city.local?(city.local.scope==='metro'?'Metro price data':'City price data'):'Country average'};}
function countryBaselines(home,destination){
 const a=home.country,b=destination.country;
 // Cooperating PPP publishers are not independent samples to average. Use a matched pair.
 if(a.oecd&&b.oecd&&a.oecd.period===b.oecd.period)return [a,b].map(c=>({source:'oecd',value:c.oecd.value,period:c.oecd.period}));
 const periods=Object.keys(a.worldbank).filter(year=>Number.isFinite(b.worldbank[year])).sort().reverse();
 if(!periods.length)return null;const period=periods[0];return [a,b].map(c=>({source:'worldbank',value:c.worldbank[period],period}));
}
export function compare(home,destination,includeRent=true,custom=null){
 if(!home||!destination)return {score:null,kind:'unavailable',label:'Data unavailable',notes:['Choose two supported locations.'],sides:[]};
 if(custom){if(![custom.homeCost,custom.destinationCost,custom.rate].every(n=>Number.isFinite(n)&&n>0))throw new RangeError('Costs and exchange rate must be positive.');return {score:home.id===destination.id?100:custom.homeCost*custom.rate/custom.destinationCost*100,kind:'custom',label:'Your own costs',notes:['Calculated from the matched budgets and exchange rate you entered. These costs are private to this tab.'],sides:[evidence(home),evidence(destination)],includeRent};}
 if(home.id===destination.id)return {score:100,kind:'identity',label:'Same location',notes:['The same location is always 100. This is an identity, not a separate price survey.'],sides:[evidence(home),evidence(destination)],includeRent};
 if(home.local&&destination.local&&home.local.source===destination.local.source&&home.local.period===destination.local.period){
  const field=includeRent?'all':'withoutRent',a=home.local[field],b=destination.local[field];
  if(Number.isFinite(a)&&a>0&&Number.isFinite(b)&&b>0)return {score:a/b*100,kind:'local',label:home.local.scope==='metro'?'Metro price comparison':'City price comparison',notes:[home.local.scope==='metro'?'Both locations use the same official metro-area price survey. Metro boundaries cover more than the named city.':'Both locations use the same official Japanese city price survey. Tokyo represents the ward area; the Japanese survey excludes imputed owner-occupied rents.'],sides:[home,destination].map(c=>({...evidence(c),source:c.local.source,period:c.local.period})),includeRent};
 }
 if(!includeRent)return {score:null,kind:'unavailable',label:'Rent-free data unavailable',notes:['The official headline indices for this route include housing. A reliable rent-free basket is not available for both locations. Include rent, or enter your own comparable rent-free budgets.'],sides:[evidence(home),evidence(destination)],includeRent};
 const baselines=countryBaselines(home,destination);
 if(!baselines)return {score:null,kind:'unavailable',label:'No matching reference period',notes:['No common official source and observation period is available. Enter your own comparable budgets to calculate this route.'],sides:[evidence(home),evidence(destination)],includeRent};
 const sides=[home,destination].map((city,i)=>evidence(city,baselines[i]));
 const adjusted=Boolean(home.local||destination.local);
 const values=[home,destination].map((city,i)=>baselines[i].value*(city.local?city.local.all/100:1));
 const notes=[];
 if(adjusted)notes.push('Estimated by combining national consumer price levels with the published city-to-national or metro-to-national price factor. Survey baskets and dates can differ; this combined index is a MoneyFeel model, not an official international city index.');
 if(sides.some(s=>!s.local))notes.push(adjusted?'The location without a local price index uses its country average.':'Both locations use country averages. Local prices may differ; two cities in the same country will share the same estimate.');
 if(baselines[0].period==='2021')notes.push('Older reference: this route uses the 2021 benchmark for both countries. It does not represent current prices.');
 return {score:values[0]/values[1]*100,kind:adjusted?'estimate':'country',label:adjusted?'City-adjusted estimate':'Country average estimate',notes,sides,includeRent};
}
export function getScore(home,destination,includeRent=true,custom=null){return compare(home,destination,includeRent,custom).score;}
export function dialFraction(score){return score<=100?Math.max(0,score)/200:Math.min(1,.5+(score-100)/800);}
