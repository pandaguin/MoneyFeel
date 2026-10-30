# MoneyFeel automatic data updates — workflow v1

This is the saved workflow for the linked, owner-private MoneyFeel Site. Routine runs write its persistent price snapshot; they do not edit source code, change site access, or republish the website. No user budgets are stored or changed. Do not import restricted German IW or UN ICSC data.

## Access and readback

Use the linked Site's MoneyFeel tools when available. Start with `moneyfeel_update_context`, then `refresh_moneyfeel_prices`. Read `moneyfeel_data_status` afterward. Sites authenticates the owner-private tool connection.

A supported alternative is Site service access: call Sites get_site for the linked project, obtain its current siwc_bypass_bearer_token in memory, and send it only to that Site in `OAI-Sites-Authorization: Bearer …`. Never store or print the token. This is service access, not a visitor identity. Read `GET /api/update-instructions` and `GET /api/update-context`; call `POST /api/refresh` with JSON `{}`; read `GET /api/data-status`. Do not use browser cookies, hardcoded credentials, or this authoring computer's files.

## Machine-readable sources

The hosted refresh fetches Nostos city costs, World Bank household-consumption price levels, OECD monthly comparative price levels, and Eurostat EU/EFTA duty-station coefficients. It validates source units, license, dates, reference values and coverage before adopting updates. Sparse latest Eurostat/OECD periods do not displace a complete common period. National and city data stay separate. A source failure retains the last usable observations and records the failure.

Nostos JSON lives under https://nostos.navoy.io/data/. If its filename changes with a new year, discover the official download link from https://nostos.navoy.io/data and pass that URL as nostosUrl to the refresh tool. Never substitute its normalized rankings or country proxies for city cost records. If its upstream lineage or license changes, record the review requirement rather than forcing the import.

## Annual official sources

For each provider below, check the actual primary release and its numeric tables. Compare their observation year with the saved context. A publication date, release-calendar entry, HTTP 200 response, empty overview or cover-only PDF is not proof of new price data. If no verified newer statistics exist, call `record_moneyfeel_source_check` with status unchanged and a short note.

- BEA: https://www.bea.gov/data/prices-inflation/regional-price-parities-state-and-metro-area ; download https://apps.bea.gov/regional/zip/MARPP.zip. In the newest MARPP_MSA CSV, use all-items LineCode 1, MSA geography, latest complete year; national reference 100. Match the exact existing GeoFIPS area IDs. A geography revision needs review. Do not treat excluding-housing components as rent-free totals.
- Japan: https://www.stat.go.jp/english/data/kouri/kouzou/k_kekka.htm links the Retail Price Survey Structural Survey and its e-Stat spreadsheet. Use the same city rows and published all-items and all-items-less-rent columns, Japan=100. Match official area IDs. Tokyo means the ward area. Verify table headings, year and coverage instead of assuming old row numbers.
- Malaysia: https://www.dosm.gov.my/portal-main/release-content/cost-of-living-indicators-2024 and its current release/archive links. Use PAKW, single-person households, the city and district tables separately. Obtain the published NATIONAL single-person reference from that same edition; do not reuse 71.8 for another year. Keep the Kuala Lumpur federal-territory reference labeled regional. The 2025 landing page dated 30 October 2026 initially contained an empty overview and a cover-only PDF, not usable 2025 statistics. Fixed 2024 PDF page positions must not be assumed for a new edition.
- Vietnam: https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/04/thong-cao-bao-chi-chi-so-gia-sinh-hoat-theo-khong-gian-nam-2025/ and the agency's newest SCOLI release. Use the official aggregate XLSX provincial/municipal series, Hanoi=100, preserving the merged 2025 geography. Do not interpret regions as city-proper surveys or Hanoi=100 as national=100. No rent-free aggregate is currently supplied.

For a verified newer release, extract a complete series in a temporary execution environment. Compute the downloaded file's SHA-256. Read exact area IDs and existing scopes from update context. Publish via `publish_moneyfeel_observations` or `POST /api/price-update` with:

```
{"source":"japan","period":"2026","sourceUrl":"https://official-publisher/...","sha256":"64 hex digits","geographyVerified":true,"records":[{"areaId":"13100","all":105.3,"withoutRent":102.7}],"notes":"Actual release, basket and geography checked"}
```

The example is a schema illustration, not a complete or factual 2026 release. Every existing source area must be included for a real update. For Malaysia supply the new `nationalReference`. For other sources, do not invent it. Only Japan accepts a published rent-free field in annual updates. Use dryRun=true to validate before the actual write. Read data status afterward and verify the persisted period and counts. Preserve the prior snapshot on any error. If boundaries, baselines, methodology, rights, coverage or units cannot be reconciled, record needs-review with the specific reason. Never fill missing prices by population or proximity.

## Completion

Record the check result for every annual provider, even when unchanged. Verify saved status and report failures or required source reviews accurately. A successful schedule creation is not proof of a refresh; the hosted writer and readback must be exercised separately. Keep observation dates unchanged when only a source check was performed.
