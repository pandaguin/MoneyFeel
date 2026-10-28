import { countries, cityLookup, getScore, dialFraction } from './data.js';

const $ = id => document.getElementById(id);
const countryById = new Map(countries.map(c=>[c.id,c]));
const state = {home:'sao-paulo',destination:'lisbon',rent:true,amount:100,score:100,displayScore:0,custom:new Map(),animation:0};
const query = new URLSearchParams(location.search);
if(cityLookup.has(query.get('from')))state.home=query.get('from');
if(cityLookup.has(query.get('to')))state.destination=query.get('to');
if(query.get('rent')==='0')state.rent=false;
const initialAmount=Number(query.get('amount'));
if(initialAmount>0&&initialAmount<=1e12)state.amount=initialAmount;
$('include-rent').checked=state.rent;
$('amount').value=state.amount;

const svgNS='http://www.w3.org/2000/svg';
function point(fraction,radius=174){const angle=(-225+270*fraction)*Math.PI/180;return {x:270+radius*Math.cos(angle),y:236+radius*Math.sin(angle)};}
function arc(fraction){const start=point(0);const end=point(Math.max(.00001,fraction));return `M${start.x} ${start.y} A174 174 0 ${fraction>2/3?1:0} 1 ${end.x} ${end.y}`;}
function svgElement(tag,attrs){const el=document.createElementNS(svgNS,tag);for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value);return el;}
$('dial-track').setAttribute('d',arc(1));
for(let i=0;i<=60;i++){
  const major=i%15===0;const a=point(i/60,major?147:152);const b=point(i/60,major?158:157);
  $('dial-ticks').append(svgElement('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,stroke:major?'#a6a398':'#d4d2cc','stroke-width':major?1.3:.8}));
}
for(const value of [0,50,100,300,500]){
  const p=point(dialFraction(value),209);const text=svgElement('text',{x:p.x,y:p.y+4,'text-anchor':'middle',fill:value===100?'#6e775c':'#a5a598','font-family':'DM Sans, sans-serif','font-size':value===100?12:11,'font-weight':value===100?600:400});text.textContent=value;$('dial-labels').append(text);
}

function populateCountries(){for(const prefix of ['origin','destination'])for(const c of countries){$(prefix+'-country').add(new Option(c.name,c.id));}}
function populateCities(prefix,selectedCity){const city=cityLookup.get(selectedCity);const country=city.country;$(prefix+'-country').value=country.id;const select=$(prefix+'-city');select.replaceChildren(...country.cities.map(c=>new Option(c.name,c.id)));select.value=selectedCity;$(prefix+'-flag').textContent=country.flag;}
populateCountries();populateCities('origin',state.home);populateCities('destination',state.destination);

function key(home=state.home,destination=state.destination){return `${home}|${destination}|${state.rent}`;}
function currentCustom(){return state.custom.get(key());}
function money(amount,currency){return new Intl.NumberFormat('en-US',{style:'currency',currency,currencyDisplay:'narrowSymbol',maximumFractionDigits:amount>=1000000?0:2,minimumFractionDigits:0}).format(amount);}
function scoreLabel(score){if(Math.abs(score-100)<.05)return 'Same purchasing power';return `${Math.abs(score-100).toLocaleString('en-US',{maximumFractionDigits:0})}% ${score>100?'more':'less'} purchasing power`;}
function updateURL(){const params=new URLSearchParams({from:state.home,to:state.destination,amount:String(state.amount),rent:state.rent?'1':'0'});history.replaceState(null,'',`${location.pathname}?${params}`);}
function paintDial(value){state.displayScore=value;const fraction=dialFraction(value);$('dial-fill').setAttribute('d',arc(fraction));const p=point(fraction);$('dial-marker').setAttribute('cx',p.x);$('dial-marker').setAttribute('cy',p.y);$('score').textContent=value<10?value.toLocaleString('en-US',{maximumFractionDigits:1}):Math.round(value).toLocaleString('en-US');if(value>=10000)$('score').style.fontSize='45px';else if(value>=1000)$('score').style.fontSize='61px';else $('score').style.fontSize='';}
function animateDial(to){cancelAnimationFrame(state.animation);const from=state.displayScore;const start=performance.now();const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;function tick(now){const progress=reduced?1:Math.min(1,(now-start)/850);const ease=1-(1-progress)**3;paintDial(from+(to-from)*ease);if(progress<1)state.animation=requestAnimationFrame(tick);else{$('result-panel').setAttribute('aria-busy','false');}}state.animation=requestAnimationFrame(tick);}
function appendText(el,...parts){el.replaceChildren();for(const part of parts){if(typeof part==='string')el.append(document.createTextNode(part));else{const strong=document.createElement('strong');strong.textContent=part.bold;el.append(strong);}}}
function updateAmount(){const home=cityLookup.get(state.home);const destination=cityLookup.get(state.destination);const input=$('amount');const amount=Number(input.value);const valid=input.value!==''&&Number.isFinite(amount)&&amount>0&&amount<=1e12;
  $('amount-error').textContent=valid?'':'Enter an amount greater than 0 and no more than 1 trillion.';input.setAttribute('aria-invalid',String(!valid));
  if(!valid){$('feels-amount').textContent='—';$('result-description').textContent='Enter an amount to see the equivalent feeling in your home currency.';return;}
  state.amount=amount;
  $('feels-amount').textContent=money(amount*state.score/100,home.country.currency);
  appendText($('result-description'),{bold:money(amount,home.country.currency)},' in ',destination.name,' buys about as much as ',{bold:money(amount*state.score/100,home.country.currency)},' does back home in ',home.name,'.');
  updateURL();
}
function calculate(animate=true){
  const home=cityLookup.get(state.home);const destination=cityLookup.get(state.destination);const custom=currentCustom();state.score=getScore(home,destination,state.rent,custom);
  $('result-panel').setAttribute('aria-busy',String(animate));
  const route=$('route-label');route.replaceChildren();for(const [index,city] of [home,destination].entries()){if(index){const arrow=document.createElement('span');arrow.textContent='→';arrow.className='route-arrow';route.append(arrow);}const flag=document.createElement('span');flag.textContent=city.country.flag;flag.setAttribute('aria-hidden','true');const name=document.createElement('strong');name.textContent=city.name;route.append(flag,name);}
  $('amount-symbol').textContent=home.country.symbol;$('amount-code').textContent=home.country.currency;$('amount').setAttribute('aria-label',`Amount in ${home.country.currency}, your home currency`);$('destination-short').textContent=destination.name.toUpperCase();
  const positive=state.score>100.05;const neutral=Math.abs(state.score-100)<.05;
  $('score-badge').textContent=scoreLabel(state.score);$('score-badge').className=`score-badge ${positive?'positive':neutral?'neutral':''}`;
  $('feels-amount').classList.toggle('positive',positive);
  $('result-heading').textContent=neutral?'A familiar feeling.':positive?'A little further. A little freer.':'Same money. A little less stretch.';
  $('gauge').setAttribute('aria-label',`MoneyFeel Index ${state.score.toFixed(1)}. ${scoreLabel(state.score)}. 100 means equal purchasing power. ${custom?'Your own costs.':'Illustrative sample data.'}`);
  $('data-badge').replaceChildren();const dot=document.createElement('span');dot.className='tiny-dot';$('data-badge').append(dot,document.createTextNode(custom?'Your costs · this tab ↗':'Sample data · not live ↗'));
  $('share-status').replaceChildren();updateAmount();if(animate)animateDial(state.score);else paintDial(state.score);
}

for(const [prefix,prop] of [['origin','home'],['destination','destination']]){
  $(prefix+'-country').addEventListener('change',()=>{state[prop]=countryById.get($(prefix+'-country').value).cities[0].id;populateCities(prefix,state[prop]);calculate();});
  $(prefix+'-city').addEventListener('change',()=>{state[prop]=$(prefix+'-city').value;calculate();});
}
$('include-rent').addEventListener('change',()=>{state.rent=$('include-rent').checked;calculate();});
$('swap-button').addEventListener('click',()=>{[state.home,state.destination]=[state.destination,state.home];populateCities('origin',state.home);populateCities('destination',state.destination);calculate();});
$('comparison-form').addEventListener('submit',event=>{event.preventDefault();paintDial(0);calculate();});
$('amount').addEventListener('input',updateAmount);

function setupCustomForm(){const home=cityLookup.get(state.home),destination=cityLookup.get(state.destination),custom=currentCustom();$('custom-origin-label').textContent=`${home.name} monthly cost (${home.country.currency})`;$('custom-destination-label').textContent=`${destination.name} monthly cost (${destination.country.currency})`;$('custom-fx-label').textContent=`1 ${home.country.currency} = how many ${destination.country.currency}?`;$('custom-rent-note').textContent=`This route currently ${state.rent?'includes':'excludes'} rent. ${home.id===destination.id?'The same city always scores 100.':''}`;$('custom-origin').value=custom?.homeCost??'';$('custom-destination').value=custom?.destinationCost??'';$('custom-fx').value=home.country.currency===destination.country.currency?1:custom?.rate??'';$('custom-fx').readOnly=home.country.currency===destination.country.currency;}
function openDialog(id){for(const dialog of document.querySelectorAll('dialog[open]'))dialog.close();if(id==='data-dialog')setupCustomForm();$(id).showModal();}
document.querySelectorAll('[data-dialog]').forEach(button=>button.addEventListener('click',()=>openDialog(button.dataset.dialog)));
document.querySelectorAll('dialog').forEach(dialog=>{dialog.querySelector('.close-button').addEventListener('click',()=>dialog.close());dialog.addEventListener('click',event=>{if(event.target!==dialog)return;const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();});});
$('coverage-count').textContent=`${cityLookup.size} cities across ${countries.length} countries`;
$('custom-form').addEventListener('submit',event=>{event.preventDefault();const custom={homeCost:Number($('custom-origin').value),destinationCost:Number($('custom-destination').value),rate:Number($('custom-fx').value)};if(![custom.homeCost,custom.destinationCost,custom.rate].every(n=>Number.isFinite(n)&&n>0))return;state.custom.set(key(),custom);state.custom.set(key(state.destination,state.home),{homeCost:custom.destinationCost,destinationCost:custom.homeCost,rate:1/custom.rate});$('data-dialog').close();calculate();});
$('reset-data').addEventListener('click',()=>{state.custom.delete(key());state.custom.delete(key(state.destination,state.home));$('data-dialog').close();calculate();});
$('share-button').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(location.href);$('share-status').textContent=currentCustom()?'Link copied. Shared comparisons use sample costs.':'Comparison link copied.';}catch{const label=document.createElement('label');label.textContent='Copy this comparison link:';const input=document.createElement('input');input.value=location.href;input.readOnly=true;input.setAttribute('aria-label','Comparison link');label.append(input);$('share-status').replaceChildren(label);input.focus();input.select();}});
document.querySelectorAll('[data-route]').forEach(button=>button.addEventListener('click',()=>{[state.home,state.destination]=button.dataset.route.split(',');populateCities('origin',state.home);populateCities('destination',state.destination);calculate();document.querySelector('.calculator').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});}));
calculate();
