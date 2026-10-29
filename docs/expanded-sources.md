# Expanded city source audit — 29 October 2026

The deployed catalog imports Nostos cost fields, Eurostat city coefficients, Malaysian PAKW expenditure requirements, and Vietnamese SCOLI regional indices alongside BEA, Japan, OECD and World Bank. Sources are pooled as alternatives, not averaged as independent measurements.

## Nostos

Inspected https://nostos.navoy.io/data/nomad-cities-2026.json, version 2026.10.7, published 13 October 2026. Of 1,000 records, 317 have city-level monthly costs;683 are country proxies and are not imported. The 317 comprise 76 WhereToEmigrate, 207 WhereNext city estimates and 34 BEA-derived US estimates. US BEA and Japan surveys remain preferred for compatible domestic routes. Raw USD monthly budgets are used, never normalized relocation scores. Each cost field retains its source/date. Nostos's CC BY compilation license does not apply to all other fields; only its cost subset is included.

Nostos scales WhereNext budgets by 1.12, its observed cross-provider median ratio, and sometimes raises a budget to a rent-based floor. This is a modeled published estimate. The upstream WhereToEmigrate CSV has no item-level survey citations or detailed cost-basket methodology, so these figures must not be called official surveys. The stored as-of date is the publisher's date, not an independently verified observation date. No Nostos countryCostIndex is used (its stated US=100 unit conflicts with WhereNext's US=82 rebasing).

Sources: https://nostos.navoy.io/data ; https://nostos.navoy.io/methodology ; https://github.com/0brien18/global-emigration-dataset ; https://getwherenext.com/data/cost-of-living-2026 . Cost upstream attribution is displayed in the data dialog. Rent-free budgets subtract the published outskirts rent only when present and positive.

## Eurostat

`prc_colc_tot` July 2025 supplies 29 location entries with both total and rent-excluded coefficients. Luxembourg's statutory 100 is excluded;28 entries remain, including Brussels reference 100. `prc_colc_extm` July 2025 adds 4 EFTA city entries. Newer periods contain sparse updates, so a shared complete July 2025reference is used instead of silently mixing dates.

These are prices for international officials' consumption patterns, not ordinary residents. Values use a shared Brussels reference. Full observations are preserved; no city-to-national factor is invented. General Eurostat reuse permits attribution-based commercial reuse for EU/EFTA/candidate data; this edition conservatively uses only EU/EFTA entries. Other international rows are not published because the general reuse notice has an exception for those countries. Eurostat is not responsible for MoneyFeel transformations.

https://ec.europa.eu/eurostat/web/civil-servants-remuneration/methodology
https://ec.europa.eu/eurostat/help/copyright-notice

## Malaysia and Vietnam

See the adjacent source audits for extraction, table pages, legal sources and geography. Malaysia’s 14 capital/reference locations and 165 district/federal-territory rows use a consistent single-person profile. Districts have their own explicitly named selector options. National normalization uses the published 71.8 reference, not a mean of cities.

Vietnam’s 34 new 2025 provinces/municipalities map to 313 existing places by exact GeoNames admin code. Direct domestic ratios use SCOLI only. A cross-border regional estimate may use Nostos's Hanoi budget × SCOLI/100; both sources and dates appear in the result. No city-proper measurement or national-to-Hanoi factor is claimed. No housing share is inferred.

## Sources researched but not published

Germany’s 400 district IW/BBSR 2022 observations were extracted and checked, but no open digital redistribution permission was found. The attributed-reprint clause does not clearly clear this use; see germany-source-audit.md. “Without housing” excludes utilities too and must not be relabeled “without rent”.

UN ICSC retail-price indices are official and city-specific, but https://icsc.un.org/Home/DataRPI limits site materials to personal non-commercial copying, without redistribution or derivative works. They are not imported. Permission would need resolving before publication.

Brazilian food-basket data and other rent-only sources remain research leads: a food or rent series alone is not a full comparable living-cost basket. No arbitrary weights or fabricated totals have been introduced.
