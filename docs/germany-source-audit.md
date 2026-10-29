# Germany IW/BBSR price-index audit — 29 October 2026

Extracted `/private/tmp/moneyfeel-germany.json` contains **400 unique five-digit district identifiers**, names, federal states, total index, excluding-housing index and housing-only index. Observation year **2022**, Germany = 100, published **27 October 2023**. Districts and independent cities are distinct; do not match a surrounding Landkreis to the city with the same name (e.g. München city 09162 versus Landkreis München 09184).

## Primary sources and verification

- Study page: https://www.iwkoeln.de/studien/henry-goecke-ralph-henger-bjarne-schroeder-christoph-schroeder-jan-marten-wendt-regionaler-preisindex-fuer-deutschland-ein-neuer-erhebungsansatz-mit-big-data.html
- Original report: https://www.iwkoeln.de/fileadmin/user_upload/Studien/Gutachten/PDF/2023/Gutachten_Regionaler_Preisindex_2023.pdf
- Map page linked by the study: https://www.iwkoeln.de/fileadmin/user_upload/HTML/2023/regionale-preise/index.html
- Published map script: https://www.iwkoeln.de/fileadmin/user_upload/HTML/2023/regionale-preise/main.js
- IW Consult overview: https://www.iwconsult.de/projekte/regionaler-preisindex-fuer-deutschland/

The report's appendix (printed pages 57–65) supplies all three indices to one decimal place. The official interactive map embeds 400 full-precision total values under their district IDs. All 400 report totals were checked against the map with a maximum tolerance of 0.051 index points (the report's rounding). Report/map SHA-256 hashes are in the extracted JSON. The temporary extractor is `/private/tmp/moneyfeel-extract-germany.py` and depends on text already extracted using pypdf from the original PDF.

Examples: Munich city total 125.1 / excluding housing 102.1; Berlin 105.5 / 100.5; Hamburg 111.5 / 101.4. All are 2022 observations, not current city prices.

## Housing scope

`excludingHousing` excludes housing costs (the study's COICOP division 04) rather than actual rents alone. This removes utilities/fuel and other housing-related expenditure too. Preserve this distinction; **do not silently treat it as the same basket as Japan/Eurostat's less-rent series**. The study models existing rents using asking-rent histories and includes housing-related costs; it is an experimental research index, not the official German CPI or an independently observed international city basket.

## Reuse limitation — not cleared for app publication

The PDF imprint states that all rights are reserved, permits reprints with exact source attribution, and requests two specimen copies. This is not an explicit open digital-data or derivative-product license.

IW's imprint (https://www.iwkoeln.de/impressum.html) permits author-attributed non-commercial and journalistic/editorial redistribution of articles/contributions subject to rights reservations; broader rights can be requested. IW Consult's imprint (https://www.iwconsult.de/impressum/) restricts downloads/copies to private non-commercial use and requires written consent for reproduction, editing, distribution or exploitation beyond copyright-law exceptions.

No dataset-specific DL-DE/BY, CC BY or other open reuse license was found in the checked primary study, report or map sources. Searches for a BBSR/INKAR/GovData release did not locate an authoritative open-license copy of this particular index. INKAR's general open-data status is **not evidence** that this separate IW/BBSR index is covered by INKAR's license. The INKAR homepage returned a retrieval error during this check. The extracted JSON is research-only; do not publish its records or claim commercial reuse is cleared without resolving these terms.
