# MoneyFeel

A responsive purchasing power calculator using free official price-level observations. Buildless HTML, CSS and JavaScript; no API keys or client dependencies.

Run `npm start` and open http://127.0.0.1:4173. Run `npm test` for calculation, coverage, provenance and missing-data checks.

## Published snapshot

33,580 locations in 206 countries and territories. Most locations use national averages, visibly labeled. The 625 locally adjusted location records cover 386 US metro areas and 52 Japanese survey cities; several principal cities can share the same metro observation. GeoNames provides geography, not prices.

- World Bank `PA.NUS.PRVT.PLI`: household consumption price-level ratios (US = 100), 2025, 2024 and 2021 common-year fallbacks.
- OECD monthly comparative private-consumption price levels: August 2026, US reference column. Used when both countries have the same observation period, instead of averaging related PPP sources.
- US BEA MARPP: all-items metro regional price parities, 2024.
- Japan Statistics Bureau: 2025 regional price differences, all-items and published all-items-less-rent series. Tokyo is the ward area; imputed owner-occupied rents are excluded by this survey.
- GeoNames city names, population (for disambiguation), administrative labels and country currencies, CC BY 4.0.

`dist/catalog.js` contains the generated observations and attribution. `data/source-manifest.json` records download URLs, source file SHA-256 hashes, bytes and snapshot assembly time. The page shows observation periods separately from assembly time. Data does not automatically refresh.

## Calculation and limits

MoneyFeel = home price level / destination price level × 100. Two cities in the same compatible local survey use the official indices directly. Other pairs use a shared national source and period; published local-to-national factors are applied where available. These international combinations are MoneyFeel estimates, because survey dates, baskets and housing definitions can differ. Country averages are not city surveys; unadjusted cities in the same country will return 100. 2021 fallbacks are explicitly marked as old benchmarks.

International price levels already incorporate currency exchange. Applying another exchange rate would double count it. These are consumer prices, not CPI inflation changes, local salaries, tax calculations or Numbeo scores.

Headline indices include housing. Rent-free results are available only for matched Japanese surveys, same-location identity, or user-entered comparable budgets. Missing observations return an unavailable state; no housing weight or city premium is invented.

For custom budgets: home budget × destination currency units per home unit / destination budget × 100. Budgets stay in memory, have reversible routes, and are separate for each rent setting. Sharing includes only location IDs, amount and rent setting, never private budgets. Old city slugs remain supported.

The result explanation always uses the home currency. Scores are uncapped; only the dial stops at 500, with 100 at noon.

## Refreshing and extending

Python 3.9+ and `xlrd` are required for the importer (Japan publishes legacy XLS). Install xlrd in your preferred isolated environment. Run:

```
python3 scripts/import_data.py --fetch --input-dir data/raw
```

The importer downloads documented source files and regenerates the catalog and source manifest. Raw downloads are ignored. This edition deliberately pins BEA 2024, Japan 2025, and World Bank years; review URLs and table layouts before adopting new releases. Keep source observations and dates separate when adding providers. Require compatible geography, basket and comparison period; do not average dependent sources or infer city prices from population/proximity.

## Numbeo investigation

Numbeo collects user submissions and manually gathered supermarket, taxi and government information; its filtering is proprietary. Its [methodology](https://www.numbeo.com/common/motivation_and_methodology.jsp) and [source-reference explanation](https://www.numbeo.com/common/sources_and_references.jsp) do not identify a single reusable global free database. Primary government and tariff sources can be assessed independently; a public link alone does not establish a reuse license. No Numbeo dataset or scraped prices are included.

## Deployment

Static assets are in `dist/`. Site identity and asset directory are declared in `.openai/hosting.json`.
