# MoneyFeel

A responsive purchasing power calculator using attributed official observations and published city estimates. HTML, CSS and JavaScript frontend with a hosted data updater. No frontend dependencies or paid data API keys.

Run `npm start` and open http://127.0.0.1:4231. `npm run build` packages the hosted runtime. Run `npm test` for calculations, source selection, geography, coverage and missing-data behavior.

## Coverage

The catalog contains **33,771 locations in 207 countries and territories**: 670 locations with official city/metro observations, 317 Nostos city estimates, and 479 regional locations. These groups overlap. Most other places use labeled national averages. GeoNames provides geography, not prices.

Local inputs include 386 US metro areas, 52 Japanese survey cities, 32 Eurostat city entries, 14 Malaysian capital/reference entries, 165 Malaysian district/federal entries, and 34 Vietnamese provincial/municipal observations mapped to 313 locations. The Kuala Lumpur reference applies to its federal territory.

## Choosing compatible data

1. Prefer a compatible official local series shared by both places: BEA, Japan, Eurostat, Malaysian PAKW or Vietnamese SCOLI. Preserve boundaries and spending profiles.
2. Otherwise compare Nostos city-level monthly budgets in USD, retaining upstream sources and dates. A Vietnamese regional proxy can be anchored to Nostos’s Hanoi budget, explicitly labeled as a model.
3. Otherwise use a shared national reference: OECD August 2026, then World Bank household-consumption PLI in a common 2025, 2024 or 2021 period. Apply published local-to-national factors only where known (BEA/Japan reference 100; Malaysia reference 71.8).

Sources are pooled as alternatives. Overlapping inputs are not averaged as independent observations. International price levels and USD budgets already account for currencies, so no second exchange rate is applied.

Rent-free series exist for Japan and Eurostat EU cities. Nostos rent-free budgets subtract published outside-centre one-bedroom rents and are labeled as estimates. Missing rents or compatible baskets produce an unavailable state. “Without housing” is not silently treated as “without rent”.

Custom budgets use home cost × destination currency units per home unit ÷ destination cost × 100. They stay in this tab; share links include only route, amount and rent setting. Results always use home currency. Scores are uncapped; the dial stops at 500, with 100 at noon.

## Provenance and refresh

`web/catalog.js` is generated. `data/source-manifest.json` records raw and reviewed-input hashes, source URLs, coverage and excluded sources. `data/sources/` stores reviewed inputs. Licenses and attribution appear in the data dialog. See [expanded source audit](docs/expanded-sources.md) for methods and limitations.

The base importer needs Python 3.9+ and xlrd. Country extractors use pdfplumber (Malaysia) and openpyxl (Vietnam). Run:

```
python3 scripts/refresh_city_sources.py --fetch --input-dir data/raw
python3 scripts/import_data.py --fetch --input-dir data/raw
```

The second command builds the base and merges reviewed city inputs. To replace Malaysia or Vietnam inputs, download the pinned edition and run its extractor with `--input FILE --output data/sources/FILE.json`, then review its source audit. Dataset editions and table layouts are pinned; review before adopting a new release. Do not treat a retrieval date as a survey date. Automatic updates use the saved hosted workflow in `docs/automatic-updates.md`. A linked cloud schedule calls authenticated Site tools, persists validated prices in R2, and reads back the result. Routine refreshes do not republish. Source dates remain distinct from check dates; failures retain the last usable observations.

Germany IW and UN ICSC observations were researched but are not published because digital redistribution rights are unresolved or restricted. No Numbeo data is included. Numbeo combines user submissions and manually collected prices; its source links do not identify a single reusable global free database. See its [methodology](https://www.numbeo.com/common/motivation_and_methodology.jsp).

## Deployment

Frontend source is in `web/`, updater adapters and HTTP/MCP endpoints in `worker/`. The build embeds frontend assets and the baseline fallback into `dist/server/index.js`. `.openai/hosting.json` declares the existing private Site, R2 binding and MCP capability.

Writers rely on the existing owner-private Sites access boundary. Do not change this Site to public without adding independent owner authorization to its write operations. Site service tokens are acquired at run time and are never stored in source, prompts or browser code.

## GitHub Pages

Public site: https://pandaguin.github.io/MoneyFeel/

`npm run build:pages` copies the calculator into `dist/pages`. Relative asset paths support the repository subdirectory. GitHub Actions tests and publishes every push to `main`, on manual runs, and Mondays at 06:00 UTC. Set `REFRESH_DATA=1` to refresh Nostos, World Bank, OECD and Eurostat during the build. The workflow loads the last published catalog first, retaining usable observations when sources fail. Dates and partial-refresh status remain visible.

GitHub Pages serves static files only. The Worker and its private write/MCP routes are retained in source for the original Sites deployment, but are not included in the Pages artifact. Annual official series that require reviewed geography and basket checks still require reviewed source updates; the weekly Pages job does not claim to verify those annual releases.
