"""Merge reviewed local observations and Nostos city budgets into the base snapshot.
Run after import_data.py. Inputs in data/sources preserve per-provider scopes and rights.
No unrelated price levels or normalized relocation scores are averaged together.
"""
import json, pathlib, re, unicodedata, hashlib
from datetime import datetime, timezone
ROOT=pathlib.Path(__file__).resolve().parents[1]
DIR=ROOT/'data'/'sources'
def norm(s):return re.sub(r'[^a-z0-9]+','-',unicodedata.normalize('NFKD',s).encode('ascii','ignore').decode().lower()).strip('-')
def read(name):return json.loads((DIR/name).read_text())
def main():
 path=ROOT/'dist'/'catalog.js';text=path.read_text();p=json.loads(text.split('export default ',1)[1].rstrip().removesuffix(';'));cs={c['id']:c for c in p['countries']}
 def match(cc,name,slug=None):
  if slug in p['aliases']:
   return next((c for c in cs[cc]['cities'] if c['id']==p['aliases'][slug]),None)
  found=[c for c in cs[cc]['cities'] if not c['id'].startswith('dosm-') and {norm(name),norm(slug or name)} & {norm(c['name']),norm(c['ascii'])}]
  return found[0] if len(found)==1 else None
 def attach(city,observation):
  obs=city.setdefault('observations',[]);obs[:]=[o for o in obs if o['source']!=observation['source']];obs.append(observation)
 nostos=read('nostos-city-costs.json');upstreams={s['id']:s for s in nostos['sources']};p['sources']['nostos']={'name':'Nostos / Navoy · published city budget estimates','url':'https://nostos.navoy.io/data','license':'CC BY 4.0 · cost fields and compilation; upstream attribution retained','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','scope':'city-estimate','note':'Single-person published monthly budget estimates in USD, not official city price surveys. Only cost records labeled city-level are imported; Nostos country proxies and normalized ranking scores are excluded. WhereNext-derived budgets include basket scaling and sometimes a rent floor. Housing-free budgets subtract the published outside-centre one-bedroom rent only where available.','attribution':nostos['citation'],'upstreams':list(upstreams.values())}
 for row in nostos['records']:
  cc=row['country']['iso2']
  if cc not in cs:
   cs[cc]={'id':cc,'iso3':row['country']['iso3'],'name':row['country']['name'],'currency':row['currency'],'capital':'','worldbank':{},'cities':[]};p['countries'].append(cs[cc])
  city=match(cc,row['name'],row['slug'])
  if not city:
   id='nostos-'+row['slug'];city=next((c for c in cs[cc]['cities'] if c['id']==id),None)
   if not city:city={'id':id,'name':row['name'],'ascii':row['name'],'region':'','admin':'','population':0};cs[cc]['cities'].append(city)
  metric=row['cost']['monthlyTotalUsd'];rent=row['cost']['rentOutskirts1brUsd']['value'];total=metric['value'];without=total-rent if isinstance(rent,(int,float)) and 0<rent<total else None
  city['budget']={'source':'nostos','upstream':metric['sourceId'],'period':metric['asOf'],'all':total,'withoutRent':without,'rentOutskirts':rent,'area':row['name'],'scope':'city-estimate','unit':'USD/month','upstreamName':upstreams[metric['sourceId']]['publisher'],'note':upstreams[metric['sourceId']].get('notes','')}
  # Non-US legacy links keep working; new source slugs provide stable share routes too.
  p['aliases'].setdefault(row['slug'],city['id'])
 euro=read('eurostat-duty-stations.json');p['sources']['eurostat']={'name':'Eurostat · international-staff city price comparisons','url':'https://ec.europa.eu/eurostat/web/civil-servants-remuneration/methodology','license':'Eurostat reuse with attribution · EU/EFTA records only','licenseUrl':'https://ec.europa.eu/eurostat/help/copyright-notice','scope':'city','note':'July 2025 correction coefficients, Brussels = 100. International-official spending basket, not an average resident budget. EU series has a published rent-free total; EFTA rows have headline totals only. Statutory Luxembourg=100 and non-EU/EFTA records are excluded. Eurostat is not responsible for MoneyFeel calculations.'}
 aliases={'BE_CAP':'brussels','CZ_CAP':'prague','DK_CAP':'copenhagen','DE_CAP':'berlin','DE_DEL2':'munich','EL_CAP':'athens','FR_CAP':'paris','IT_CAP':'rome','CY_CAP':'nicosia','NL_DEL':'the-hague','AT_CAP':'vienna','PT_CAP':'lisbon','RO_CAP':'bucharest','FI_CAP':'helsinki','CH_DEL':'geneva','CH_CAP':'bern'}
 for row in euro['records']:
  city=match(row['country'],row['name'],aliases.get(row['areaId']))
  if not city:
   id='eurostat-'+row['areaId'].lower();city=next((c for c in cs[row['country']]['cities'] if c['id']==id),None)
   if not city:city={'id':id,'name':row['name'],'ascii':row['name'],'region':'','admin':'','population':0};cs[row['country']]['cities'].append(city)
  attach(city,{**row,'area':row['name']})
 malaysia=read('malaysia-pakw-2024.json');national=malaysia['nationalReference']['singlePerson'];p['sources']['malaysia']={'name':'Department of Statistics Malaysia · decent-living expenditure','url':malaysia['url'],'license':malaysia['license'],'licenseUrl':malaysia['licenseUrl'],'attribution':malaysia['attribution'],'scope':'city/region','note':'2024 PAKW for single-person Malaysian citizen households. Kuala Lumpur = 100; published national reference = 71.8. Measures the expenditure needed for decent living, not a pure identical-goods price index. City rows and district rows are kept separate. No rent-free total.'}
 for row in malaysia['capitalCities']:
  name={'Bandaraya Melaka':'Malacca','Georgetown':'George Town'}.get(row['name'],row['name']);city=match('MY',name,'kuala-lumpur' if name=='Kuala Lumpur' else None);assert city, name
  attach(city,{'source':'malaysia','period':'2024','area':row['name'],'areaId':'MY-city-'+norm(row['name']),'scope':'region' if row['name']=='Kuala Lumpur' else 'city','all':row['singlePerson'],'withoutRent':None,'nationalReference':national,'baseline':'Kuala Lumpur = 100','profile':'Single-person decent-living basket'})
 for row in malaysia['districts']:
  # Exact source geographies get their own options, without guessing city boundaries.
  id='dosm-'+norm(row['state']+'-'+row['name']);city=next((c for c in cs['MY']['cities'] if c['id']==id),None)
  if not city:city={'id':id,'name':row['name']+' (district)' if row['scope']=='administrative-district' else row['name']+' (territory)','ascii':row['name'],'region':row['state'],'admin':'','population':0};cs['MY']['cities'].append(city)
  attach(city,{'source':'malaysia','period':'2024','area':row['name']+', '+row['state'],'areaId':id,'scope':'region','all':row['singlePerson'],'withoutRent':None,'nationalReference':national,'baseline':'Kuala Lumpur = 100','profile':'Single-person decent-living basket'})
 vietnam=read('vietnam-scoli-2025.json');p['sources']['vietnam']=vietnam['source'];vrows={r['geonamesAdmin1']:r for r in vietnam['records']}
 for city in cs['VN']['cities']:
  if city['admin'] in vrows:attach(city,{**vrows[city['admin']],'nationalReference':None})
 p['countries'].sort(key=lambda c:c['name']);cities=[city for c in p['countries'] for city in c['cities']]
 for c in p['countries']:c['cities'].sort(key=lambda x:(-x['population'],x['name']))
 has_official=lambda c:bool(c.get('local') or any(o['scope']=='city' for o in c.get('observations',[])))
 has_region=lambda c:any(o['scope']=='region' for o in c.get('observations',[]))
 p['counts'].update({'countries':len(p['countries']),'locations':len(cities),'officialLocalLocations':sum(has_official(c) for c in cities),'cityEstimates':sum(bool(c.get('budget')) for c in cities),'regionalLocations':sum(has_region(c) for c in cities),'localLocations':sum(has_official(c) or c.get('budget') is not None for c in cities),'vietnamRegions':34,'malaysiaDistricts':len(malaysia['districts']),'malaysiaCities':len(malaysia['capitalCities']),'eurostatCities':len(euro['records'])})
 p['builtAt']=datetime.now(timezone.utc).isoformat(timespec='seconds');path.write_text('// Generated from attributed observations by scripts/import_data.py and scripts/expand_data.py.\nexport default '+json.dumps(p,ensure_ascii=False,separators=(',',':'))+';\n')
 manifest=json.loads((ROOT/'data'/'source-manifest.json').read_text());manifest['builtAt']=p['builtAt'];manifest['counts']=p['counts'];manifest['reviewedInputs']={f.name:{'sha256':hashlib.sha256(f.read_bytes()).hexdigest(),'bytes':f.stat().st_size} for f in DIR.glob('*.json')};manifest['excludedSources']={'germany':'IW digital redistribution rights unresolved; research-only extraction, not published.','icsc':'Published terms restrict redistribution and derivative works; no imported observations.','eurostat-other':'Non-EU/EFTA rows excluded due commercial-reuse exception.'};(ROOT/'data'/'source-manifest.json').write_text(json.dumps(manifest,indent=2)+'\n');print(json.dumps(p['counts']))
if __name__=='__main__':main()
