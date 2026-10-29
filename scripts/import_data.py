"""Build MoneyFeel's reproducible, attributed official-data snapshot.

Requires Python 3.9+ and xlrd for Japan's legacy .xls file.
Run: python3 scripts/import_data.py --input-dir /path/to/downloads
Run with --fetch to download/refresh the documented upstream files first.
No prices are inferred from a city's name, population, or proximity.
"""
import argparse
import csv
import hashlib
import io
import json
import pathlib
import re
import subprocess
import unicodedata
import zipfile
from datetime import datetime, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]
URLS = {
    'geonames.zip': 'https://download.geonames.org/export/dump/cities15000.zip',
    'countries.txt': 'https://download.geonames.org/export/dump/countryInfo.txt',
    'admin1.txt': 'https://download.geonames.org/export/dump/admin1CodesASCII.txt',
    'worldbank-2025.json': 'https://api.worldbank.org/v2/country/all/indicator/PA.NUS.PRVT.PLI?format=json&date=2025&per_page=1000',
    'worldbank-2024.json': 'https://api.worldbank.org/v2/country/all/indicator/PA.NUS.PRVT.PLI?format=json&date=2024&per_page=1000',
    'worldbank-2021.json': 'https://api.worldbank.org/v2/country/all/indicator/PA.NUS.PRVT.PLI?format=json&date=2021&per_page=1000',
    'oecd.csv': 'https://sdmx.oecd.org/public/rest/v1/data/OECD.SDD.TPS,DSD_PPP_M@DF_PP_CPL_M,1.0/.M....?startPeriod=2026-01&format=csvfile',
    'bea.zip': 'https://apps.bea.gov/regional/zip/MARPP.zip',
    'japan.xls': 'https://www.e-stat.go.jp/en/stat-search/file-download?fileKind=4&statInfId=000040506879',
}

SOURCES = {
    'worldbank': {'name': 'World Bank · household consumption price levels', 'url': 'https://data.worldbank.org/indicator/PA.NUS.PRVT.PLI', 'license': 'CC BY 4.0', 'licenseUrl': 'https://www.worldbank.org/ext/en/legal/terms-conditions/datasets', 'scope': 'country', 'note': 'Annual consumer price levels, US = 100. National estimates include housing. These are not city surveys.'},
    'oecd': {'name': 'OECD · monthly comparative price levels', 'url': 'https://www.oecd.org/en/data/datasets/purchasing-power-parities.html', 'license': 'OECD data terms · attribution required', 'licenseUrl': 'https://www.oecd.org/en/about/terms-conditions.html', 'scope': 'country', 'note': 'Estimated monthly private-consumption price levels including exchange rates, US = 100. Used instead of, not averaged with, World Bank data when both countries are covered.'},
    'bea': {'name': 'US Bureau of Economic Analysis · regional price parities', 'url': 'https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area', 'license': 'Public domain · US Government', 'licenseUrl': 'https://www.bea.gov/help/faq/147', 'scope': 'metro', 'note': '2024 all-items metro price levels, US = 100. Only named principal cities are matched; nearby cities are not assigned a metro by guesswork. Metro boundaries differ from city boundaries.'},
    'japan': {'name': 'Statistics Bureau of Japan · regional price differences', 'url': 'https://www.stat.go.jp/english/data/kouri/kouzou/k_kekka.htm', 'license': 'Japan Public Data License 1.0 / CC BY 4.0 compatible', 'licenseUrl': 'https://www.stat.go.jp/english/info/riyou.html', 'scope': 'city', 'note': '2025 city indices, Japan = 100. Includes a separately published all-items-less-rent series. Tokyo refers to the Tokyo ward area. The Japanese survey excludes imputed owner-occupied rents.'},
    'geonames': {'name': 'GeoNames · city names and administrative areas', 'url': 'https://download.geonames.org/export/dump/', 'license': 'CC BY 4.0', 'licenseUrl': 'https://creativecommons.org/licenses/by/4.0/', 'scope': 'geography', 'note': 'City catalogue, not a cost-of-living dataset. A listed location does not imply a local price survey. City names, coordinates and population are used only for identification and selection.'},
}

def normalized(s):
    s = unicodedata.normalize('NFKD', s).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input-dir', type=pathlib.Path, default=ROOT/'data'/'raw')
    parser.add_argument('--fetch', action='store_true')
    args = parser.parse_args()
    folder = args.input_dir
    folder.mkdir(parents=True, exist_ok=True)
    if args.fetch:
        for filename, url in URLS.items():
            # curl provides a total deadline, unlike a per-read socket timeout.
            subprocess.run(['curl', '--fail', '--location', '--silent', '--show-error', '--retry', '2', '--max-time', '120', url, '--output', str(folder/filename)], check=True)
    missing = [name for name in URLS if not (folder/name).is_file()]
    if missing:
        raise SystemExit('Missing source files: '+', '.join(missing)+'. Use --fetch or supply the files.')

    # Country codes/currencies and administrative labels are geography, never price evidence.
    country_info = {}
    for line in (folder/'countries.txt').read_text().splitlines():
        if not line or line.startswith('#'):
            continue
        row = line.split('\t')
        if len(row) > 11:
            country_info[row[0]] = {'id': row[0], 'iso3': row[1], 'name': row[4], 'currency': row[10], 'capital': row[5]}
    admins = {}
    for line in (folder/'admin1.txt').read_text().splitlines():
        row = line.split('\t')
        if len(row) >= 3:
            admins[row[0]] = row[2]

    countries = {}
    for year in (2025, 2024, 2021):
        payload = json.loads((folder/f'worldbank-{year}.json').read_text())
        assert payload[0]['pages'] == 1, 'World Bank data was truncated by pagination'
        if year == 2025:
            SOURCES['worldbank']['updated'] = payload[0]['lastupdated']
        for row in payload[1]:
            cc = next((c for c in country_info if country_info[c]['iso3'] == row['countryiso3code']), None)
            value = row['value']
            if cc and isinstance(value, (int, float)) and value > 0:
                item = countries.setdefault(cc, {**country_info[cc], 'worldbank': {}, 'cities': []})
                item['worldbank'][str(year)] = value

    oecd = list(csv.DictReader((folder/'oecd.csv').open()))
    periods = sorted({r['TIME_PERIOD'] for r in oecd})
    latest = periods[-1]
    for row in oecd:
        if row['COUNTERPART_AREA'] == 'USA' and row['CURRENCY'] == 'USD' and row['TIME_PERIOD'] == latest:
            cc = next((c for c in countries if countries[c]['iso3'] == row['REF_AREA']), None)
            if cc:
                countries[cc]['oecd'] = {'value': float(row['OBS_VALUE']), 'period': latest}
    SOURCES['oecd']['period'] = latest

    geonames = zipfile.ZipFile(folder/'geonames.zip').read('cities15000.txt').decode().splitlines()
    for line in geonames:
        row = line.split('\t')
        cc = row[8]
        if cc not in countries or row[6] != 'P':
            continue
        city = {'id': 'gn-'+row[0], 'name': row[1], 'ascii': row[2], 'region': admins.get(cc+'.'+row[10], row[10]), 'admin': row[10], 'population': int(row[14] or 0)}
        # A name is not a pricing observation. Local price records are attached below.
        countries[cc]['cities'].append(city)
    for cc, country in countries.items():
        if not country['cities'] and country['capital']:
            country['cities'].append({'id': 'capital-'+cc, 'name': country['capital'], 'ascii': country['capital'], 'region': '', 'admin': '', 'population': 0})

    # Match only a named BEA principal city in a documented metro and matching US state.
    bea_rows = list(csv.DictReader(io.StringIO(zipfile.ZipFile(folder/'bea.zip').read('MARPP_MSA_2008_2024.csv').decode('utf-8-sig')), skipinitialspace=True))
    metros = [r for r in bea_rows if r.get('LineCode') == '1' and '(Metropolitan Statistical Area)' in r.get('GeoName', '') and r.get('2024') not in ('', '(NA)', None)]
    us = countries.get('US', {}).get('cities', [])
    name_alias = {'new-york-city': 'new-york', 'st-louis': 'st-louis', 'saint-louis': 'st-louis', 'saint-paul': 'st-paul', 'washington-d-c': 'washington', 'urban-honolulu': 'honolulu'}
    metro_used = set()
    for row in metros:
        title, states = row['GeoName'].split(',', 1)
        state_set = states.strip().split(' ')[0].split('-')
        tokens = '-'+normalized(title)+'-'
        candidates = []
        for city in us:
            name = name_alias.get(normalized(city['ascii']), normalized(city['ascii']))
            if city['admin'] in state_set and '-'+name+'-' in tokens:
                candidates.append(city)
        # GeoNames may contain a city and a similarly named suburb. Keep the largest matching
        # populated place per principal name/state, never every duplicate name.
        seen = set()
        for city in sorted(candidates, key=lambda c: -c['population']):
            identity = (normalized(city['ascii']), city['admin'])
            if identity in seen:
                continue
            seen.add(identity)
            if city.get('local'):
                raise ValueError('Ambiguous metro assignment for '+city['id'])
            city['local'] = {'source': 'bea', 'period': '2024', 'area': row['GeoName'], 'areaId': row['GeoFIPS'], 'all': float(row['2024']), 'withoutRent': None, 'scope': 'metro'}
            metro_used.add(row['GeoFIPS'])
        if not candidates:
            # Also offer the source's exact metro geography when the city catalogue lacks its
            # principal name; the option is explicitly a metro area, not an invented city.
            countries['US']['cities'].append({'id': 'bea-'+row['GeoFIPS'], 'name': title+' (metro)', 'ascii': title, 'region': ', '.join(state_set), 'admin': state_set[0], 'population': 0, 'local': {'source': 'bea', 'period': '2024', 'area': row['GeoName'], 'areaId': row['GeoFIPS'], 'all': float(row['2024']), 'withoutRent': None, 'scope': 'metro'}})
            metro_used.add(row['GeoFIPS'])

    import xlrd
    sheet = xlrd.open_workbook(str(folder/'japan.xls')).sheet_by_index(0)
    jp = countries['JP']['cities']
    japan_count = 0
    for index in range(81, sheet.nrows):
        row = sheet.row_values(index)
        english = str(row[27]).strip()
        if not english or not isinstance(row[14], (int, float)):
            continue
        name = 'Tokyo' if english == 'Ku-area of Tokyo' else english.removesuffix('-shi')
        matches = [c for c in jp if normalized(c['ascii']).removesuffix('-shi') == normalized(name)]
        if not matches:
            # The official survey row remains accessible under its exact English place name.
            city = {'id': 'jp-'+str(row[8]), 'name': name, 'ascii': name, 'region': '', 'admin': '', 'population': 0}
            jp.append(city)
        else:
            city = max(matches, key=lambda c: c['population'])
        city['local'] = {'source': 'japan', 'period': '2025', 'area': 'Tokyo ward area' if name == 'Tokyo' else name, 'areaId': str(row[8]), 'all': float(row[14]), 'withoutRent': float(row[15]), 'scope': 'city'}
        japan_count += 1
    assert japan_count == 52, f'Japan table structure changed: found {japan_count} rows'

    # Preserve all existing shared comparison links, avoiding fuzzy cross-country matches.
    aliases = {}
    for old in json.loads((ROOT/'data'/'legacy-cities.json').read_text()):
        cc = old['country']
        if cc not in countries:
            continue
        names = {normalized(old['id']), normalized(old['name'])}
        overrides = {'aarhus': 'arhus', 'bali': 'denpasar', 'penang': 'george-town', 'cebu': 'cebu-city', 'bengaluru': 'bangalore', 'new-york': 'new-york-city', 'marrakesh': 'marrakech', 'ho-chi-minh-city': 'ho-chi-minh-city', 'seoul': 'seoul', 'kyoto': 'kyoto', 'osaka': 'osaka'}
        names.add(overrides.get(old['id'], old['id']))
        matches = [c for c in countries[cc]['cities'] if normalized(c['name']) in names or normalized(c['ascii']) in names]
        if matches:
            aliases[old['id']] = max(matches, key=lambda c: c['population'])['id']
        else:
            raise ValueError('Legacy city needs an explicit mapping: '+old['id'])

    for country in countries.values():
        # Keep capitals/largest places near the top; the interface also provides city search.
        country['cities'].sort(key=lambda c: (-c['population'], c['name']))
    countries = sorted((c for c in countries.values() if c['cities']), key=lambda c: c['name'])
    cities = [city for country in countries for city in country['cities']]
    assert len({c['id'] for c in cities}) == len(cities), 'Duplicate location IDs'
    for city in cities:
        if city.get('local'):
            assert city['local']['all'] > 0
    built = datetime.now(timezone.utc).isoformat(timespec='seconds')
    snapshot = {'schemaVersion': 1, 'builtAt': built, 'sources': SOURCES, 'counts': {'countries': len(countries), 'locations': len(cities), 'localLocations': sum(bool(c.get('local')) for c in cities), 'metroAreas': len(metro_used), 'japanCities': japan_count}, 'aliases': aliases, 'countries': countries}
    output = ROOT/'dist'/'catalog.js'
    output.write_text('// Generated by scripts/import_data.py. Official observations; never sample prices.\nexport default '+json.dumps(snapshot, ensure_ascii=False, separators=(',', ':'))+';\n')
    evidence = {'builtAt': built, 'counts': snapshot['counts'], 'files': {name: {'url': url, 'sha256': hashlib.sha256((folder/name).read_bytes()).hexdigest(), 'bytes': (folder/name).stat().st_size} for name, url in URLS.items()}}
    (ROOT/'data'/'source-manifest.json').write_text(json.dumps(evidence, indent=2)+'\n')
    print(json.dumps(snapshot['counts']))

if __name__ == '__main__':
    main()
    import sys
    subprocess.run([sys.executable, str(ROOT/'scripts'/'expand_data.py')], check=True)
