// Illustrative demonstration inputs, NOT observed or current prices.
// All costs use a common reference unit, so exchange rates must not be applied again.
// Replace this provider with licensed comparable city indices for live use.
const rows = [
  ['AR','Argentina','ARS','AR$',[['buenos-aires','Buenos Aires',750,400],['cordoba','Córdoba',610,280]]],
  ['AU','Australia','AUD','A$',[['sydney','Sydney',1900,1900],['melbourne','Melbourne',1750,1450],['brisbane','Brisbane',1650,1350]]],
  ['AT','Austria','EUR','€',[['vienna','Vienna',1500,1100]]],
  ['BE','Belgium','EUR','€',[['brussels','Brussels',1500,1200]]],
  ['BR','Brazil','BRL','R$',[['sao-paulo','São Paulo',900,650],['rio-de-janeiro','Rio de Janeiro',850,600],['curitiba','Curitiba',700,420],['florianopolis','Florianópolis',800,500]]],
  ['CA','Canada','CAD','CA$',[['toronto','Toronto',1600,1750],['vancouver','Vancouver',1650,1850],['montreal','Montreal',1400,1100]]],
  ['CL','Chile','CLP','CL$',[['santiago','Santiago',850,550]]],
  ['CN','China','CNY','¥',[['shanghai','Shanghai',900,950],['beijing','Beijing',850,850]]],
  ['CO','Colombia','COP','CO$',[['bogota','Bogotá',600,380],['medellin','Medellín',650,450]]],
  ['CZ','Czechia','CZK','Kč',[['prague','Prague',1050,900]]],
  ['DK','Denmark','DKK','kr',[['copenhagen','Copenhagen',1900,1525],['aarhus','Aarhus',1650,1100]]],
  ['EG','Egypt','EGP','E£',[['cairo','Cairo',450,250]]],
  ['FI','Finland','EUR','€',[['helsinki','Helsinki',1600,1100]]],
  ['FR','France','EUR','€',[['paris','Paris',1750,1500],['lyon','Lyon',1400,900],['marseille','Marseille',1300,800]]],
  ['DE','Germany','EUR','€',[['berlin','Berlin',1450,1200],['munich','Munich',1600,1500],['hamburg','Hamburg',1500,1150]]],
  ['GR','Greece','EUR','€',[['athens','Athens',950,650]]],
  ['HU','Hungary','HUF','Ft',[['budapest','Budapest',850,600]]],
  ['IN','India','INR','₹',[['mumbai','Mumbai',500,600],['bengaluru','Bengaluru',430,350],['new-delhi','New Delhi',400,300]]],
  ['ID','Indonesia','IDR','Rp',[['jakarta','Jakarta',550,400],['bali','Bali',650,550]]],
  ['IE','Ireland','EUR','€',[['dublin','Dublin',1650,1900]]],
  ['IT','Italy','EUR','€',[['rome','Rome',1300,1100],['milan','Milan',1500,1300],['florence','Florence',1250,950]]],
  ['JP','Japan','JPY','¥',[['tokyo','Tokyo',1250,1100],['osaka','Osaka',1050,650],['kyoto','Kyoto',1000,700]]],
  ['MY','Malaysia','MYR','RM',[['kuala-lumpur','Kuala Lumpur',600,450],['penang','Penang',500,350]]],
  ['MX','Mexico','MXN','MX$',[['mexico-city','Mexico City',800,700],['guadalajara','Guadalajara',650,450]]],
  ['MA','Morocco','MAD','DH',[['marrakesh','Marrakesh',550,350],['casablanca','Casablanca',600,400]]],
  ['NL','Netherlands','EUR','€',[['amsterdam','Amsterdam',1700,1850],['rotterdam','Rotterdam',1500,1300]]],
  ['NZ','New Zealand','NZD','NZ$',[['auckland','Auckland',1600,1400]]],
  ['NO','Norway','NOK','kr',[['oslo','Oslo',1950,1500]]],
  ['PH','Philippines','PHP','₱',[['manila','Manila',600,500],['cebu','Cebu',500,350]]],
  ['PL','Poland','PLN','zł',[['warsaw','Warsaw',850,800],['krakow','Kraków',800,650]]],
  ['PT','Portugal','EUR','€',[['lisbon','Lisbon',1100,1250],['porto','Porto',950,950],['funchal','Funchal',1000,1000],['braga','Braga',800,650]]],
  ['SG','Singapore','SGD','S$',[['singapore','Singapore',1800,2500]]],
  ['ZA','South Africa','ZAR','R',[['cape-town','Cape Town',750,650],['johannesburg','Johannesburg',700,450]]],
  ['KR','South Korea','KRW','₩',[['seoul','Seoul',1300,950],['busan','Busan',1050,600]]],
  ['ES','Spain','EUR','€',[['barcelona','Barcelona',1200,1250],['madrid','Madrid',1150,1150],['valencia','Valencia',950,850]]],
  ['SE','Sweden','SEK','kr',[['stockholm','Stockholm',1600,1250]]],
  ['CH','Switzerland','CHF','CHF',[['zurich','Zurich',2500,2400],['geneva','Geneva',2400,2300]]],
  ['TH','Thailand','THB','฿',[['bangkok','Bangkok',650,550],['chiang-mai','Chiang Mai',450,300],['phuket','Phuket',700,650]]],
  ['TR','Türkiye','TRY','₺',[['istanbul','Istanbul',700,600],['ankara','Ankara',550,350]]],
  ['AE','United Arab Emirates','AED','د.إ',[['dubai','Dubai',1400,1600],['abu-dhabi','Abu Dhabi',1300,1350]]],
  ['GB','United Kingdom','GBP','£',[['london','London',1850,2300],['manchester','Manchester',1300,1100],['edinburgh','Edinburgh',1400,1250]]],
  ['US','United States','USD','$',[['new-york','New York',2200,3300],['san-francisco','San Francisco',2250,3100],['los-angeles','Los Angeles',2000,2500],['chicago','Chicago',1750,1800],['austin','Austin',1600,1600],['miami','Miami',1900,2300]]],
  ['VN','Vietnam','VND','₫',[['ho-chi-minh-city','Ho Chi Minh City',480,400],['hanoi','Hanoi',430,330],['da-nang','Da Nang',400,300]]],
];
export const countries = rows.map(([id,name,currency,symbol,cityRows])=>({id,name,currency,symbol,flag:String.fromCodePoint(...[...id].map(c=>127397+c.charCodeAt())),cities:cityRows.map(([id,name,living,rent])=>({id,name,living,rent}))}));
export const cityLookup = new Map(countries.flatMap(country=>country.cities.map(city=>[city.id,{...city,country}])));
export function getScore(home,destination,includeRent=true,custom=null){
  if(home.id===destination.id)return 100;
  if(custom){const {homeCost,destinationCost,rate}=custom;if(![homeCost,destinationCost,rate].every(n=>Number.isFinite(n)&&n>0))throw new RangeError('Costs and exchange rate must be positive.');return homeCost*rate/destinationCost*100;}
  return (home.living+(includeRent?home.rent:0))/(destination.living+(includeRent?destination.rent:0))*100;
}
export function dialFraction(score){return score<=100?Math.max(0,score)/200:Math.min(1,.5+(score-100)/800);}
