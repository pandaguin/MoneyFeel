import json,hashlib,unicodedata,argparse
from pathlib import Path
import openpyxl
parser=argparse.ArgumentParser(description='Extract official Vietnam SCOLI 2025, with regional geography and provenance.')
parser.add_argument('--input', type=Path, default=Path('/private/tmp/moneyfeel-vietnam-2025.xlsx'))
parser.add_argument('--output', type=Path, default=Path('/private/tmp/moneyfeel-vietnam.json'))
args=parser.parse_args()
FILE=args.input
SOURCE='https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/04/thong-cao-bao-chi-chi-so-gia-sinh-hoat-theo-khong-gian-nam-2025/'
XLSX='https://www.nso.gov.vn/wp-content/uploads/2026/04/Bieu-SCOLI-nam-2025.xlsx'
# The XLSX names its 34 localities; admin codes below are explicit GeoNames matches,
# not extra price observations. GeoNames has already adopted these 2025 boundaries.
codes={'Hà Nội':'01','Cao Bằng':'04','Tuyên Quang':'08','Điện Biên':'11','Lai Châu':'12','Sơn La':'14','Lào Cai':'15','Thái Nguyên':'19','Lạng Sơn':'20','Quảng Ninh':'22','Bắc Ninh':'24','Phú Thọ':'25','Hải Phòng':'31','Hưng Yên':'33','Ninh Bình':'37','Thanh Hóa':'38','Nghệ An':'40','Hà Tĩnh':'42','Quảng Trị':'44','Huế':'46','Đà Nẵng':'48','Quảng Ngãi':'51','Gia Lai':'52','Khánh Hòa':'56','Đắk Lắk':'66','Lâm Đồng':'68','Đồng Nai':'75','TP Hồ Chí Minh':'79','Tây Ninh':'80','Đồng Tháp':'82','Vĩnh Long':'86','An Giang':'91','Cần Thơ':'92','Cà Mau':'96'}
municipalities={'Hà Nội','Hải Phòng','Huế','Đà Nẵng','TP Hồ Chí Minh','Cần Thơ'}
english={'Hà Nội':'Hanoi','Hải Phòng':'Hai Phong','TP Hồ Chí Minh':'Ho Chi Minh City','Đà Nẵng':'Da Nang','Huế':'Hue','Cần Thơ':'Can Tho'}
records=[]
for i,row in enumerate(openpyxl.load_workbook(FILE,data_only=True)['Tỉnh'].values,1):
 name=row[1]
 if name and isinstance(row[2],(int,float)):
  name=name.strip();display=english.get(name,name)
  records.append({'name':display,'sourceName':name,'country':'VN','geonamesAdmin1':codes[name],'areaId':'VN-'+codes[name],'source':'vietnam','period':'2025','all':row[2],'withoutRent':None,'rank':int(row[3]),'scope':'region','areaType':'centrally governed municipality' if name in municipalities else 'province','area':display+(' municipality' if name in municipalities else ' province'),'baseline':'Hanoi = 100','sheet':'Tỉnh','row':i})
assert len(records)==34
assert len({r['geonamesAdmin1'] for r in records})==34
assert set(r['rank'] for r in records)==set(range(1,35))
assert all(90<r['all']<=100 for r in records)
out={'source':{'id':'vietnam','name':'Vietnam National Statistics Office · spatial cost of living index','url':SOURCE,'dataUrl':XLSX,'publishedAt':'2026-04-04','period':'2025','license':'Official published statistics · source attribution required','licenseUrl':'https://www.nso.gov.vn/wp-content/uploads/2023/02/Luat-thongke.pdf','attribution':'Source: National Statistics Office of Vietnam (www.nso.gov.vn), SCOLI 2025. MoneyFeel matches official provincial/municipal observations to GeoNames administrative areas.','scope':'region','note':'2025 prices for 34 provinces and centrally governed municipalities, Hanoi = 100. Applied to cities only as a labeled regional proxy. These are new merged 2025 administrative boundaries, not 34 city-proper surveys. No rent-free series or national-to-Hanoi baseline is supplied.'},'file':{'path':str(FILE),'url':XLSX,'sha256':hashlib.sha256(FILE.read_bytes()).hexdigest(),'bytes':FILE.stat().st_size},'baseline':{'name':'Hanoi','value':100,'nationalValue':None},'records':records}
args.output.write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('Extracted',len(records),'localities, source range',min(r['all'] for r in records),max(r['all'] for r in records))
