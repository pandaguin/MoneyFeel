# Malaysia PAKW 2024 extraction — checked 29 October 2026

JSON: `/private/tmp/moneyfeel-malaysia.json`
Reproducible extractor: `/private/tmp/extract_moneyfeel_malaysia.py` (Python pdfplumber)
Raw PDF: `/private/tmp/moneyfeel-malaysia-tables.pdf`

Official publication: https://www.dosm.gov.my/portal-main/release-content/cost-of-living-indicators-2024
Official downloaded PDF: https://www.dosm.gov.my/uploads/release-content/file_20260327171253.pdf

The PDF has140 pages. Printed pages53–56 (PDF77–80) are table1.2, PAKW by household size and administrative district. Printed page57 (PDF81) is table1.3, PAKW by household size and state-capital city.

Extracted 13 state-capital city rows; added Kuala Lumpur as the explicitly published federal-territory reference100 (not a city-proper observation). Also extracted165 administrative district/federal-territory entries (162 district rows and3 federal territories). The federal territories are Kuala Lumpur, Labuan and Putrajaya. State aggregate rows were excluded from the district list. Perlis appears only as a state aggregate in table1.2 and has not been misrepresented as a district.

The matched one-person basket is used throughout. Malaysia has its own published national reference71.8 on the Kuala Lumpur=100 scale (table1.3), so a city-to-country multiplier may be computed as city.singlePerson / nationalReference.singlePerson. This multiplier must be labeled an estimate if applied to a different PPP consumer basket. Do not use an unweighted average of the city rows as a substitute national reference.

Examples: Johor Bahru city92.9 vs Johor Bahru district94.7; Kuching city83.5 vs Kuching district78.3. These are distinct geographies and values. Use city rows preferentially for city matching. Offer district rows under exact named district options, or label the district proxy explicitly if attaching to a city. Do not assign all cities in a state to its state capital.

PAKW is a resident decent-living expenditure requirement measure for Malaysian citizen households, not a pure identical-goods spatial price index or expatriate basket. No rent-free total is extracted. A domestic direct comparison uses the published PAKW ratio and should retain the PAKW meaning.

Single-person capitals visually checked in rendered PDF81. Core sample checks: Shah Alam99.8, George Town90.7, Kuala Lumpur100, Johor Bahru92.9, national71.8. Other household sizes retained for provenance, but MoneyFeel should use only household size1. Table1.3 gives Ipoh household size4=81.8; the standalone infographic appears to differ, so the statistical table is canonical. This does not affect the single-person series.

Reuse is expressly allowed, including commercial adaptation and combining into applications. DOSM terms:
https://www.dosm.gov.my/portal-main/article/term-of-use
Government Open Data Terms of Use1.0:
https://www.dosm.gov.my/assets/img/article/Terms-of-Use-Government-Open-Data-1-Appendix-B.pdf
Required attribution: “Data source: Department of Statistics Malaysia”. Link the terms. Do not imply DOSM approval of the MoneyFeel transformation. Date the snapshot; do not present a withdrawn/outdated observation as current.
