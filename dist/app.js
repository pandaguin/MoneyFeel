import {countries,cityLookup,compare,dialFraction,resolveCityId,sources,coverage,snapshotDate} from './data.js';
const $=id=>document.getElementById(id);
const countryById=new Map(countries.map(c=>[c.id,c]));
const query=new URLSearchParams(location.search);
const state={home:resolveCityId(query.get('from'))??resolveCityId('sao-paulo'),destination:resolveCityId(query.get('to'))??resolveCityId('lisbon'),rent:query.get('rent')!=='0',amount:100,score:null,result:null,displayScore:0,custom:new Map(),animation:0};
const initialAmount=Number(query.get('amount'));if(initialAmount>0&&initialAmount<=1e12)state.amount=initialAmount;
$('include-rent').checked=state.rent;$('amount').value=state.amount;
const num=n=>n.toLocaleString('en-US');
$('coverage-summary').textContent=`${num(coverage.locations)} places · ${num(coverage.countries)} countries & territories · ${num(coverage.localLocations)} places with city or metro indices`;
$('coverage-count').textContent=`${num(coverage.locations)} places in ${num(coverage.countries)} countries & territories`;
$('local-count').textContent=`${num(coverage.localLocations)} locations with local indices (${coverage.metroAreas} US metro areas and ${coverage.japanCities} Japanese city survey areas)`;
$('snapshot-date').textContent=snapshotDate;
const svgNS='http://www.w3.org/2000/svg';
function point(fraction,radius=174){const angle=(-225+270*fraction)*Math.PI/180;return {x:270+radius*Math.cos(angle),y:236+radius*Math.sin(angle)};}
function arc(fraction){const start=point(0),end=point(Math.max(.00001,fraction));return `M${start.x} ${start.y} A174 174 0 ${fraction>2/3?1:0} 1 ${end.x} ${end.y}`;}
function svgElement(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);return el;}
$('dial-track').setAttribute('d',arc(1));
for(let i=0;i<=60;i++){const major=i%15===0,a=point(i/60,major?147:152),b=point(i/60,major?158:157);$('dial-ticks').append(svgElement('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:major?'#a6a398':'#d4d2cc','stroke-width':major?1.3:.8}));}
for(const value of [0,50,100,300,500]){const p=point(dialFraction(value),209),text=svgElement('text',{x:p.x,y:p.y+4,'text-anchor':'middle',fill:value===100?'#6e775c':'#a5a598','font-family':'DM Sans, sans-serif','font-size':value===100?12:11,'font-weight':value===100?600:400});text.textContent=value;$('dial-labels').append(text);}
function cityLabel(city){return `${city.name}${city.region?', '+city.region:''}${city.local?' · local data':''}`;}
for(const prefix of ['origin','destination'])for(const c of countries)$(prefix+'-country').add(new Option(`${c.name} (${num(c.cities.length)})`,c.id));
function populateCities(prefix,selectedId,clearSearch=true){
 const city=cityLookup.get(selectedId),country=city.country;$(prefix+'-country').value=country.id;$(prefix+'-flag').textContent=country.flag;
 if(clearSearch)$(prefix+'-search').value='';
 const input=$(prefix+'-search');input.placeholder=`Find a city in ${country.name}`;input.setAttribute('aria-label',`Filter ${prefix==='origin'?'home':'destination'} cities in ${country.name}`);
 const term=input.value.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 const matches=country.cities.filter(c=>`${c.name} ${c.ascii} ${c.region}`.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes(term));
 const select=$(prefix+'-city');select.replaceChildren(...matches.map(c=>new Option(cityLabel(c),c.id)));
 if(matches.some(c=>c.id===selectedId))select.value=selectedId;else if(matches.length)select.selectedIndex=0;else{select.add(new Option(cityLabel(city),city.id));}
 $(prefix+'-search-status').textContent=term?(matches.length?`${num(matches.length)} matching ${matches.length===1?'place':'places'}`:'No matches. Current city kept.') :'';return matches;
}
populateCities('origin',state.home);populateCities('destination',state.destination);
function key(home=state.home,destination=state.destination){return `${home}|${destination}|${state.rent}`;}
function currentCustom(){return state.custom.get(key());}
function money(amount,currency){return new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'narrowSymbol',maximumFractionDigits:amount>=1e6?0:2,minimumFractionDigits:0}).format(amount);}
function scoreLabel(score){if(score===null)return 'No reliable comparison';if(Math.abs(score-100)<.05)return 'Same estimated buying power';return `${Math.abs(score-100).toLocaleString('en-US',{maximumFractionDigits:0})}% ${score>100?'more':'less'} purchasing power`;}
function updateURL(){history.replaceState(null,'',`${location.pathname}?${new URLSearchParams({from:state.home,to:state.destination,amount:String(state.amount),rent:state.rent?'1':'0'})}`);}
function paintDial(value){state.displayScore=value;const fraction=dialFraction(value);$('dial-fill').setAttribute('d',arc(fraction));const p=point(fraction);$('dial-marker').setAttribute('cx',p.x);$('dial-marker').setAttribute('cy',p.y);$('score').textContent=value<10?value.toLocaleString('en-US',{maximumFractionDigits:1}):Math.round(value).toLocaleString('en-US');$('score').style.fontSize=value>=10000?'42px':value>=1000?'52px':'';}
function animateDial(to){cancelAnimationFrame(state.animation);$('dial-fill').style.visibility='';$('dial-marker').style.visibility='';const from=state.displayScore,start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;function tick(now){const progress=reduced?1:Math.min(1,(now-start)/850);paintDial(from+(to-from)*(1-(1-progress)**3));if(progress<1)state.animation=requestAnimationFrame(tick);else $('result-panel').setAttribute('aria-busy','false');}state.animation=requestAnimationFrame(tick);}
function appendText(el,...parts){el.replaceChildren();for(const part of parts){if(typeof part==='string')el.append(document.createTextNode(part));else{const strong=document.createElement('strong');strong.textContent=part.bold;el.append(strong);}}}
function updateAmount(){
 const home=cityLookup.get(state.home),destination=cityLookup.get(state.destination),input=$('amount'),amount=Number(input.value);
 const valid=input.value!==''&&Number.isFinite(amount)&&amount>0&&amount<=1e12;$('amount-error').textContent=valid?'':'Enter an amount greater than 0 and no more than 1 trillion.';input.setAttribute('aria-invalid',String(!valid));
 if(!valid){$('feels-amount').textContent='—';$('result-description').textContent='Enter an amount to see the equivalent feeling in your home currency.';return;}
 state.amount=amount;updateURL();if(state.score===null){$('feels-amount').textContent='Unavailable';$('result-description').textContent=state.result.notes[0];return;}
 $('feels-amount').textContent=money(amount*state.score/100,home.country.currency);
 appendText($('result-description'),{bold:money(amount,home.country.currency)},' in ',destination.name,' has the estimated buying power of ',{bold:money(amount*state.score/100,home.country.currency)},' back home in ',home.name,'.');
}
function addLink(parent,name,url){const a=document.createElement('a');a.textContent=name;a.href=url;a.target='_blank';a.rel='noopener noreferrer';parent.append(a);}
function renderEvidence(){
 const result=state.result;$('comparison-kind').textContent=result.label;$('comparison-kind').className=`comparison-kind ${result.kind}`;$('comparison-note').textContent=result.notes.join(' ');
 $('evidence-cards').replaceChildren();$('route-source-details').replaceChildren();
 for(const [index,side] of result.sides.entries()){
  const card=document.createElement('div');card.className='evidence-card';const city=document.createElement('strong');city.textContent=side.city;const summary=document.createElement('span');
  summary.textContent=result.kind==='unavailable'?'No comparable data':result.kind==='custom'?'Your monthly budget':result.kind==='identity'?'Same-location reference':side.local?`${side.local.scope==='metro'?'Metro':'City'} index · ${side.local.period}`:`${side.country} average · ${side.period??'—'}`;card.append(city,summary);$('evidence-cards').append(card);
  const detail=document.createElement('section');detail.className='route-source-detail';const title=document.createElement('h3');title.textContent=`${index?'Destination':'Home'}: ${side.city}`;detail.append(title);const p=document.createElement('p');
  if(result.kind==='unavailable')p.textContent='No compatible price data is used for this housing setting. No score is calculated. Include rent or supply your own comparable budgets.';
  else if(result.kind==='custom')p.textContent='Your own matched budget and exchange rate. No published prices are used.';
  else if(result.kind==='identity')p.textContent='Same-location comparison: the score is 100 by definition.';
  else{if(side.source){addLink(p,sources[side.source].name,sources[side.source].url);p.append(document.createTextNode(` · ${side.period}. `));}
   if(side.local){if(side.source!==side.local.source){p.append(document.createTextNode('Local adjustment: '));addLink(p,sources[side.local.source].name,sources[side.local.source].url);}p.append(document.createTextNode(` ${side.local.area} · ${side.local.period}. Official local index ${side.local[state.rent?'all':'withoutRent']} (national average = 100). `));}
   else p.append(document.createTextNode('No city price survey is applied. The selected city uses its national average. '));
   if(side.countryValue!==null)p.append(document.createTextNode(`National consumer price level: ${side.countryValue.toFixed(2)} (US = 100). `));
  }detail.append(p);$('route-source-details').append(detail);
 }
 $('rent-availability').textContent=result.kind==='custom'?'Using your own budgets for the selected housing setting.':!state.rent&&state.score===null?'Rent-free figures are missing for this route.':state.home===state.destination||(cityLookup.get(state.home).local?.source==='japan'&&cityLookup.get(state.destination).local?.source==='japan')?'A rent-free comparison is available for this route.':'Rent-free figures may be unavailable. No housing share is guessed.';
 $('restore-rent').hidden=state.rent||state.score!==null;
}
function calculate(animate=true){
 const home=cityLookup.get(state.home),destination=cityLookup.get(state.destination);state.result=compare(home,destination,state.rent,currentCustom());state.score=state.result.score;$('result-panel').setAttribute('aria-busy',String(animate&&state.score!==null));
 const route=$('route-label');route.replaceChildren();for(const [index,city] of [home,destination].entries()){if(index){const arrow=document.createElement('span');arrow.textContent='→';arrow.className='route-arrow';route.append(arrow);}const flag=document.createElement('span');flag.textContent=city.country.flag;flag.setAttribute('aria-hidden','true');const name=document.createElement('strong');name.textContent=city.name;route.append(flag,name);}
 $('amount-symbol').textContent=home.country.symbol;$('amount-code').textContent=home.country.currency;$('amount').setAttribute('aria-label',`Amount in ${home.country.currency}, your home currency`);$('destination-short').textContent=destination.name.toUpperCase();
 const positive=state.score!==null&&state.score>100.05,neutral=state.score!==null&&Math.abs(state.score-100)<.05;$('score-badge').textContent=scoreLabel(state.score);$('score-badge').className=`score-badge ${positive?'positive':neutral?'neutral':''}`;$('feels-amount').classList.toggle('positive',positive);
 $('result-heading').textContent=state.score===null?'We need a little more data.':state.result.kind==='country'&&neutral?'The same national estimate.':state.result.kind==='identity'?'Same city. Same feeling.':neutral?'A similar estimated feeling.':positive?'A little further. A little freer.':'Same money. A little less stretch.';
 $('gauge').setAttribute('aria-label',state.score===null?state.result.label:`Estimated MoneyFeel Index ${state.score.toFixed(1)}. ${scoreLabel(state.score)}. ${state.result.label}.`);
 $('data-badge').textContent='Sources & dates ↗';$('share-status').replaceChildren();renderEvidence();updateAmount();
 if(state.score===null){cancelAnimationFrame(state.animation);$('score').textContent='—';$('dial-fill').style.visibility='hidden';$('dial-marker').style.visibility='hidden';}else if(animate)animateDial(state.score);else{$('dial-fill').style.visibility='';$('dial-marker').style.visibility='';paintDial(state.score);}
}
for(const [prefix,prop] of [['origin','home'],['destination','destination']]){
 $(prefix+'-country').addEventListener('change',()=>{state[prop]=countryById.get($(prefix+'-country').value).cities[0].id;populateCities(prefix,state[prop]);calculate();});
 $(prefix+'-city').addEventListener('change',()=>{if(cityLookup.has($(prefix+'-city').value)){state[prop]=$(prefix+'-city').value;calculate();}});
 $(prefix+'-search').addEventListener('input',()=>{const matches=populateCities(prefix,state[prop],false);if(matches.length){state[prop]=$(prefix+'-city').value;calculate();}});
}
$('include-rent').addEventListener('change',()=>{state.rent=$('include-rent').checked;calculate();});
$('restore-rent').addEventListener('click',()=>{state.rent=true;$('include-rent').checked=true;calculate();});
$('swap-button').addEventListener('click',()=>{[state.home,state.destination]=[state.destination,state.home];populateCities('origin',state.home);populateCities('destination',state.destination);calculate();});
$('comparison-form').addEventListener('submit',event=>{event.preventDefault();if(!$('origin-city').value||!$('destination-city').value)return;paintDial(0);calculate();});
$('amount').addEventListener('input',updateAmount);
function setupCustomForm(){const home=cityLookup.get(state.home),destination=cityLookup.get(state.destination),custom=currentCustom();$('custom-origin-label').textContent=`${home.name} monthly cost (${home.country.currency})`;$('custom-destination-label').textContent=`${destination.name} monthly cost (${destination.country.currency})`;$('custom-fx-label').textContent=`1 ${home.country.currency} = how many ${destination.country.currency}?`;$('custom-rent-note').textContent=`Match the same lifestyle in both budgets. This route ${state.rent?'includes':'excludes'} rent. Your costs remain private to this tab.`;$('custom-origin').value=custom?.homeCost??'';$('custom-destination').value=custom?.destinationCost??'';$('custom-fx').value=home.country.currency===destination.country.currency?1:custom?.rate??'';$('custom-fx').readOnly=home.country.currency===destination.country.currency;}
function openDialog(id){for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();if(id==='data-dialog')setupCustomForm();$(id).showModal();}
document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>openDialog(button.dataset.dialog)));
document.querySelectorAll('dialog').forEach(dialog=>{dialog.querySelector('.close-button').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});});
$('custom-form').addEventListener('submit',event=>{event.preventDefault();const custom={homeCost:Number($('custom-origin').value),destinationCost:Number($('custom-destination').value),rate:Number($('custom-fx').value)};if(![custom.homeCost,custom.destinationCost,custom.rate].every(n=>Number.isFinite(n)&&n>0))return;state.custom.set(key(),custom);state.custom.set(key(state.destination,state.home),{homeCost:custom.destinationCost,destinationCost:custom.homeCost,rate:1/custom.rate});$('data-dialog').close();calculate();});
$('reset-data').addEventListener('click',()=>{state.custom.delete(key());state.custom.delete(key(state.destination,state.home));$('data-dialog').close();calculate();});
$('share-button').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('share-status').textContent=currentCustom()?'Link copied. Shared links use published data, not your private budgets.':'Comparison link copied.';}catch{const label=document.createElement('label');label.textContent='Copy this comparison link:';const input=document.createElement('input');input.value=location.href;input.readOnly=true;input.setAttribute('aria-label','Comparison link');label.append(input);$('share-status').replaceChildren(label);input.focus();input.select();}});
document.querySelectorAll('[data-route]').forEach(button=>button.addEventListener('click',()=>{const [home,destination]=button.dataset.route.split(',').map(resolveCityId);if(!home||!destination)return;state.home=home;state.destination=destination;state.rent=true;$('include-rent').checked=true;populateCities('origin',state.home);populateCities('destination',state.destination);calculate();document.querySelector('.calculator').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}));
for(const source of Object.values(sources)){const item=document.createElement('section');item.className='source-item';const heading=document.createElement('h3');addLink(heading,source.name,source.url);const p=document.createElement('p');p.textContent=source.note;const license=document.createElement('p');license.className='small-print';addLink(license,source.license,source.licenseUrl);item.append(heading,p,license);$('source-register').append(item);}
calculate();
