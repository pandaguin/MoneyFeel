"""Refresh Nostos cost-only rows and pinned Eurostat July2025 city comparisons.
Usage: python3 scripts/refresh_city_sources.py --fetch --input-dir data/raw
Malaysia/Vietnam curated inputs use their separate extractors and source audits.
"""
import argparse, hashlib, json, pathlib, subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
URLS={'nostos.json':'https://nostos.navoy.io/data/nomad-cities-2026.json','eurostat-intra.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_colc_tot?lang=en&sinceTimePeriod=2025','eurostat-extra.json':'https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/prc_colc_extm?lang=en&sinceTimePeriod=2025'}
def main():
 parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--fetch',action='store_true');parser.add_argument('--input-dir',type=pathlib.Path,default=ROOT/'data'/'raw');args=parser.parse_args();args.input_dir.mkdir(parents=True,exist_ok=True)
 if args.fetch:
  for name,url in URLS.items():subprocess.run(['curl','--fail','--location','--silent','--show-error','--max-time','120',url,'--output',str(args.input_dir/name)],check=True)
 target=ROOT/'data'/'sources';p=json.loads((args.input_dir/'nostos.json').read_text());records=[]
 for c in p['cities']:
  cost=c['metrics']['cost'];m=cost['monthlyTotalUsd']
  if m['level']!='city':continue
  assert m['unit']=='USD/month' and m['value']>0
  records.append({k:c[k] for k in ['slug','name','country','currency','lat','lng']}|{'cost':cost})
 sourceids={r['cost']['monthlyTotalUsd']['sourceId'] for r in records}|{'wherenext-col-2026','ecb-frankfurter'};output={k:p[k] for k in ['version','publishedAt','license','citation','url']};output.update({'sources':[s for s in p['sources'] if s['id'] in sourceids],'rawSha256':hashlib.sha256((args.input_dir/'nostos.json').read_bytes()).hexdigest(),'records':records});(target/'nostos-city-costs.json').write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
 result={'sources':['prc_colc_tot','prc_colc_extm'],'period':'2025-07','records':[],'downloads':[]}
 for kind in ['intra','extra']:
  path=args.input_dir/('eurostat-'+kind+'.json');p=json.loads(path.read_text());dims=p['id'];sizes=p['size'];order={d:sorted(p['dimension'][d]['category']['index'],key=p['dimension'][d]['category']['index'].get) for d in dims};values={}
  for flat,value in p['value'].items():
   n=int(flat);pos=[]
   for size in reversed(sizes):pos.insert(0,n%size);n//=size
   row={d:order[d][pos[i]] for i,d in enumerate(dims)}
   if row['time']!=('2025-S2' if kind=='intra' else '2025-07'):continue
   if kind=='extra' and row['geo'][:2] not in ['IS','NO','CH']:continue
   if row['geo']=='LU_CAP':continue
   v=values.setdefault(row['geo'],{'areaId':row['geo'],'name':p['dimension']['geo']['category']['label'][row['geo']],'country':row['geo'][:2].replace('EL','GR'),'source':'eurostat','period':'2025-07','series':'eurostat-staff','scope':'city','all':None,'withoutRent':None,'nationalReference':None,'baseline':'Brussels = 100','dataset':'prc_colc_tot' if kind=='intra' else 'prc_colc_extm'})
   v['all' if row['coicop']=='TOTAL' else 'withoutRent']=value
  result['records'].extend(values.values());result['downloads'].append({'url':URLS['eurostat-'+kind+'.json'],'sha256':hashlib.sha256(path.read_bytes()).hexdigest(),'updated':p['updated']})
 assert len(result['records'])==32,'Review changed Eurostat coverage or release period before adoption'
 (target/'eurostat-duty-stations.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
 print('Refreshed',len(records),'city budget estimates and',len(result['records']),'Eurostat city coefficients. Run import_data.py to rebuild.')
if __name__=='__main__':main()
