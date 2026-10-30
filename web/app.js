import {countries,cityLookup,compare,dialFraction,resolveCityId,sources,coverage,snapshotDate,refreshStatus} from './data.js?v=navy1';
import {dialColor,dialValue} from './dial.js?v=navy1';
const $=id=>document.getElementById(id);
const countryById=new Map(countries.map(c=>[c.id,c]));
const query=new URLSearchParams(location.search);
const state={home:resolveCityId(query.get('from'))??resolveCityId('sao-paulo'),destination:resolveCityId(query.get('to'))??resolveCityId('lisbon'),rent:query.get('rent')!=='0',amount:100,score:null,result:null,displayScore:0,custom:new Map(),animation:0};
const initialAmount=Number(query.get('amount'));if(initialAmount>0&&initialAmount<=1e12)state.amount=initialAmount;
$('include-rent').checked=state.rent;$('amount').value=state.amount;
const num=n=>n.toLocaleString('en-US');
$('coverage-summary').textContent=`${num(coverage.locations)} places · ${num(coverage.countries)} countries & territories · ${num(coverage.localLocations)} with city or metro data`;
$('coverage-count').textContent=`${num(coverage.locations)} places in ${num(coverage.countries)} countries & territories`;
$('local-count').textContent=`${num(coverage.officialLocalLocations)} locations with official city/metro observations, ${coverage.cityEstimates} published city estimates, and ${coverage.regionalLocations} regional locations (these groups overlap)`;
$('snapshot-date').textContent=snapshotDate;
const svgNS='http://www.w3.org/2000/svg';
function point(fraction,radius=174){const angle=(-225+270*fraction)*Math.PI/180;return {x:270+radius*Math.cos(angle),y:236+radius*Math.sin(angle)};}
function arc(fraction){const start=point(0),end=point(Math.max(.00001,fraction));return `M${start.x} ${start.y} A174 174 0 ${fraction>2/3?1:0} 1 ${end.x} ${end.y}`;}
function svgElement(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);return el;}
$('dial-track').setAttribute('d',arc(1));
for(let i=0;i<240;i++){const a=point(i/240),b=point((i+1)/240),d=`M${a.x} ${a.y} A174 174 0 0 1 ${b.x} ${b.y}`,color=dialColor(dialValue((i+.5)/240));for(const id of ['dial-spectrum','dial-colors'])$(id).append(svgElement('path',{d,fill:'none',stroke:color,'stroke-width':20,'stroke-linecap':'round'}));}
for(let i=0;i<=60;i++){const major=i%10===0,a=point(i/60,major?148:152),b=point(i/60,158);$('dial-ticks').append(svgElement('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:major?'#7396a6':'#3b5a70','stroke-width':major?1.3:.8}));}
for(const value of [0,50,100,200,300,400,500]){const p=point(dialFraction(value),210),text=svgElement('text',{x:p.x,y:p.y+4,'text-anchor':'middle',fill:value===100?'#c4a9e8':'#91b5bd','font-family':'DM Sans, sans-serif','font-size':value===100?13:11,'font-weight':value===100?600:400});text.textContent=value;$('dial-labels').append(text);}
const checked=refreshStatus.checkedAt;const checkedDate=checked?new Date(checked).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):snapshotDate;
$('last-checked').textContent=checked?`Data checked ${checkedDate}`:`Data snapshot ${checkedDate}`;
$('refresh-details').textContent=checked?`Last automatic source check: ${new Date(checked).toLocaleString('en-GB')}. ${refreshStatus.status==='partial'?'Some sources could not be refreshed; their last usable observations are retained.':'Observation dates remain shown for each source.'}`:'The current dataset is a verified snapshot. Automatic checks retain existing observations if a source is unavailable or incomplete.';
if(refreshStatus.status==='partial')document.querySelector('.freshness').classList.add('needs-review');
for(const [id,report] of Object.entries(refreshStatus.providers??{})){const item=document.createElement('li');item.textContent=`${sources[id]?.name??id}: ${report.status==='ok'?'checked':report.status==='unchanged'?'no newer verified data':report.status==='needs-review'?'review needed':'check failed'}${report.period?' · '+report.period:''}${report.notes?' — '+report.notes:''}${report.error?' — '+report.error:''}`;$('source-checks').append(item);}

function cityLabel(city){const normalize=t=>t.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();return `${city.name}${city.region&&normalize(city.region)!==normalize(city.name)?', '+city.region:''}`;}
for(const prefix of ['origin','destination'])for(const c of countries)$(prefix+'-country').add(new Option(c.name,c.id));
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
function paintDial(value){state.displayScore=value;const fraction=dialFraction(value);$('dial-fill').setAttribute('d',arc(fraction));const p=point(fraction);$('dial-marker').setAttribute('cx',p.x);$('dial-marker').setAttribute('cy',p.y);const color=dialColor(value);$('dial-marker').setAttribute('stroke',color);$('result-panel').style.setProperty('--score-color',color);$('score').textContent=value<10?value.toLocaleString('en-US',{maximumFractionDigits:1}):Math.round(value).toLocaleString('en-US');$('score').style.fontSize=value>=10000?'42px':value>=1000?'52px':'';}
function animateDial(to){cancelAnimationFrame(state.animation);$('dial-fill').style.visibility='';$('dial-colors').style.visibility='';$('dial-marker').style.visibility='';const from=state.displayScore,start=performance.now(),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;function tick(now){const progress=reduced?1:Math.min(1,(now-start)/850);paintDial(from+(to-from)*(1-(1-progress)**3));if(progress<1)state.animation=requestAnimationFrame(tick);else $('result-panel').setAttribute('aria-busy','false');}state.animation=requestAnimationFrame(tick);}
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
  summary.textContent=result.kind==='unavailable'?'No comparable data':result.kind==='custom'?'Your monthly budget':result.kind==='identity'?'Same-location reference':`${side.scope==='country'?side.country+' average':side.label} · ${side.period??'—'}`;card.append(city,summary);$('evidence-cards').append(card);
  const section=document.createElement('section');section.className='route-source-detail';const title=document.createElement('h3');title.textContent=`${index?'Destination':'Home'}: ${side.city}`;section.append(title);
  if(['unavailable','custom','identity'].includes(result.kind)){const p=document.createElement('p');p.textContent=result.kind==='unavailable'?'No compatible source pair is used for this housing setting. No score is calculated.':result.kind==='custom'?'Your own matched budget and exchange rate; no published prices are used.':'Same-location comparison: 100 by definition.';section.append(p);}
  else for(const observation of side.details){const p=document.createElement('p');addLink(p,sources[observation.source].name,sources[observation.source].url);p.append(document.createTextNode(` · ${observation.period}. ${observation.area}. ${observation.value.toLocaleString('en-US',{maximumFractionDigits:3})} ${observation.unit} (${observation.baseline}). ${observation.note}`));section.append(p);}
  $('route-source-details').append(section);
 }
 const without=compare(cityLookup.get(state.home),cityLookup.get(state.destination),false,state.custom.get(`${state.home}|${state.destination}|false`));
 $('rent-availability').textContent=!state.rent&&without.score===null?'Rent-free data is unavailable for this route.':'';
 $('restore-rent').hidden=state.rent||state.score!==null;
}

function calculate(animate=true){
 const home=cityLookup.get(state.home),destination=cityLookup.get(state.destination);state.result=compare(home,destination,state.rent,currentCustom());state.score=state.result.score;$('result-panel').setAttribute('aria-busy',String(animate&&state.score!==null));
 const route=$('route-label');route.replaceChildren();for(const [index,city] of [home,destination].entries()){if(index){const arrow=document.createElement('span');arrow.textContent='→';arrow.className='route-arrow';route.append(arrow);}const flag=document.createElement('span');flag.textContent=city.country.flag;flag.setAttribute('aria-hidden','true');const name=document.createElement('strong');name.textContent=city.name;route.append(flag,name);}
 $('amount-symbol').textContent=home.country.symbol;$('amount-code').textContent=home.country.currency;$('amount').setAttribute('aria-label',`Amount in ${home.country.currency}, your home currency`);$('destination-short').textContent=destination.name.toUpperCase();
 const positive=state.score!==null&&state.score>100.05,neutral=state.score!==null&&Math.abs(state.score-100)<.05;$('score-badge').textContent=scoreLabel(state.score);$('score-badge').className=`score-badge ${positive?'positive':neutral?'neutral':''}`;$('feels-amount').classList.toggle('positive',positive);

 $('gauge').setAttribute('aria-label',state.score===null?state.result.label:`Estimated MoneyFeel Index ${state.score.toFixed(1)}. ${scoreLabel(state.score)}. ${state.result.label}.`);
 $('data-badge').textContent='Sources & dates ↗';$('share-status').replaceChildren();renderEvidence();updateAmount();
 if(state.score===null){cancelAnimationFrame(state.animation);$('score').textContent='—';$('dial-fill').style.visibility='hidden';$('dial-colors').style.visibility='hidden';$('dial-marker').style.visibility='hidden';}else if(animate)animateDial(state.score);else{$('dial-fill').style.visibility='';$('dial-colors').style.visibility='';$('dial-marker').style.visibility='';paintDial(state.score);}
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
for(const source of Object.values(sources)){const item=document.createElement('section');item.className='source-item';const heading=document.createElement('h3');addLink(heading,source.name,source.url);const p=document.createElement('p');p.textContent=source.note+(source.attribution?' '+source.attribution:'');const license=document.createElement('p');license.className='small-print';addLink(license,source.license,source.licenseUrl);item.append(heading,p,license);if(source.upstreams){for(const upstream of source.upstreams){const line=document.createElement('p');line.className='small-print';line.textContent=upstream.attribution+' · '+upstream.license.name;addLink(line,' Upstream source ↗',upstream.url);item.append(line);}}$('source-register').append(item);}
calculate();
