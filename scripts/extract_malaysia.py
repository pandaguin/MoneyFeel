import pdfplumber,json,re,pathlib,hashlib,argparse
parser=argparse.ArgumentParser(description="Extract reviewed DOSM PAKW 2024 tables")
parser.add_argument("--input",type=pathlib.Path,required=True)
parser.add_argument("--output",type=pathlib.Path,required=True)
args=parser.parse_args()
pdfpath=args.input
p=pdfplumber.open(pdfpath)
state_names=['Johor','Kedah','Kelantan','Melaka','Negeri Sembilan','Pahang','Pulau Pinang','Perak','Perlis','Selangor','Terengganu','Sabah','Sarawak']
rows=[];state=None
for i in range(76,80):
 for line in (p.pages[i].extract_text() or '').splitlines():
  m=re.fullmatch(r'(.+?)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)',line)
  if not m:continue
  name=m[1];vals=list(map(float,m.groups()[1:]))
  if name in state_names:state=name;continue
  scope='federal-territory' if name.startswith('W.P.') else 'administrative-district'
  currentstate=name if scope=='federal-territory' else state
  rows.append({'name':name,'state':currentstate,'scope':scope,'singlePerson':vals[0],'householdSizes':dict(zip(['1','2','3','4'],vals)),'period':'2024','printedPage':i-23,'pdfPage':i+1})
city_rows=[];national=None
for line in p.pages[80].extract_text().splitlines():
 m=re.fullmatch(r'(.+?)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)\s+(\d+\.\d)',line)
 if not m:continue
 name=m[1];vals=list(map(float,m.groups()[1:]))
 if name=='Malaysia':national={'name':name,'singlePerson':vals[0],'householdSizes':dict(zip(['1','2','3','4'],vals))};continue
 name,state=name.rsplit(', ',1)
 city_rows.append({'name':name,'state':state,'scope':'capital-city','singlePerson':vals[0],'householdSizes':dict(zip(['1','2','3','4'],vals)),'period':'2024','printedPage':57,'pdfPage':81})
assert len(city_rows)==13 and national['singlePerson']==71.8
kl=next(r for r in rows if r['name']=='W.P. Kuala Lumpur')
city_rows.append({**kl,'scope':'federal-territory','name':'Kuala Lumpur','note':'Kuala Lumpur is the published federal-territory reference, not a separate city-proper survey row.'})
assert len(rows)==165,len(rows)

output={'name':'DOSM PAKW 2024 single-person living-cost index','country':'MY','period':'2024','reference':{'area':'W.P. Kuala Lumpur','value':100},'nationalReference':national,'url':'https://www.dosm.gov.my/portal-main/release-content/cost-of-living-indicators-2024','downloadUrl':'https://www.dosm.gov.my/uploads/release-content/file_20260327171253.pdf','downloadSha256':hashlib.sha256(pdfpath.read_bytes()).hexdigest(),'license':'Government Open Data Terms of Use 1.0','licenseUrl':'https://www.dosm.gov.my/portal-main/article/term-of-use','attribution':'Data source: Department of Statistics Malaysia','termsUrl':'https://www.dosm.gov.my/assets/img/article/Terms-of-Use-Government-Open-Data-1-Appendix-B.pdf','notes':['PAKW is Basic Expenditure of Decent Living, using Malaysian citizen household spending needs. It is not a pure identical-goods spatial price survey or an expatriate basket.','One-person household rows are used consistently. A published Malaysia one-person reference of 71.8 on the Kuala Lumpur=100 scale is available; do not substitute an unweighted mean of cities.','An international normalization cityIndex/nationalReference is a MoneyFeel estimate combining different baskets; a direct domestic PAKW ratio is a comparison of published decent-living expenditure requirements.','District figures cover administrative districts, not city proper. Do not attach them to every same-named city without labeling a district proxy; offering exact named district locations is safer.','No reliable rent-free total is extracted.','13 state-capital city rows are from table1.3; Kuala Lumpur reference and 165 administrative district/federal-territory rows are from table1.2.'],'capitalCities':city_rows,'districts':rows}
args.output.write_text(json.dumps(output,ensure_ascii=False,indent=2)+'\n')
print({'cityEntries':len(city_rows),'districtEntries':len(rows),'nationalReference':national})
