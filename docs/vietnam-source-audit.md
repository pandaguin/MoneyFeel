# Vietnam SCOLI 2025 audit — 29 October 2026

Extracted all 34 local observations from the official spreadsheet, not the rounded narrative excerpts:

- Publisher: National Statistics Office of Vietnam, Ministry of Finance.
- Publication date: 4 April 2026. Observation period: 2025.
- Primary announcement: https://www.nso.gov.vn/du-lieu-va-so-lieu-thong-ke/2026/04/thong-cao-bao-chi-chi-so-gia-sinh-hoat-theo-khong-gian-nam-2025/
- Spreadsheet: https://www.nso.gov.vn/wp-content/uploads/2026/04/Bieu-SCOLI-nam-2025.xlsx
- Narrative PDF: https://www.nso.gov.vn/wp-content/uploads/2026/04/Bao-cao-SCOLI-nam-2025.pdf
- Output: `/private/tmp/moneyfeel-vietnam.json`, 34 records.
- Reproducible extractor: `/private/tmp/extract-moneyfeel-vietnam.py` (Python with openpyxl). Invoke `python extract-moneyfeel-vietnam.py --input vietnam.xlsx --output vietnam.json` after downloading the pinned source. Does not edit the app.

## Meaning and matching

Sheet `Tỉnh`, named locality in column B, published all-items spatial index in column C, rank in column D. Only numeric locality rows selected; exactly 34 unique localities and ranks 1–34 asserted. Full precision is retained. Hanoi is the price reference = 100. **No Vietnam national value relative to Hanoi is published in this workbook.** The first sheet gives six socioeconomic-region comparisons to Red River Delta =100; that is a separate scale and must not be used as a national baseline.

The observations represent **2025 merged provinces and centrally governed municipalities**, not 34 urban city-proper observations. Even the Ho Chi Minh City municipality includes formerly separate localities such as Vung Tau. Label application to a city as “Province/municipality proxy”, with the named source area and year. All 34 GeoNames first-order admin codes in the current MoneyFeel catalog already correspond to these new geographies. Rows with unknown GeoNames admin `00` must not be assigned a value.

Two VN locations may compare SCOLI ratios directly. Cross-border comparisons must use a separately declared anchor model (e.g. Hanoi's Nostos budget times locality/Hanoi index), not `countryWorldBankPriceLevel × SCOLI/100`: that would wrongly assume Hanoi equals the national average. There is no published rent-free aggregate; do not subtract housing by guessed weights.

## Reuse evidence and limits

This is not labeled Creative Commons. Use a plain attribution-required published-statistics label, not CC BY.

1. The official announcement footer explicitly says to name NSO's site when quoting its information. It does not restrict use to noncommercial purposes.
2. The statistics agency's published text of the Statistics Law provides a stronger basis for use of published macro statistics: https://thongkegialai.nso.gov.vn/storage/manager/vanban/ZqbhFFl-5ba4ce6b-1267-4d59-9c5d-c4771787e3f1.pdf (PDF pages 28–29; printed pages 27–28). Article 56(2) permits agencies, organizations and individuals to use published state statistical information for their activities. Article 58(2) states the right to use published statistics. Article 58(3) requires faithful use and source identification.
3. Separately, NSO's legal explanation at https://www.nso.gov.vn/wp-content/uploads/2023/02/Luat-thongke.pdf (PDF page 16, printed pages 31–32) explains Article 5(3): cite the source, equal access and use of published state data, and confidentiality. This source is linked in the JSON attribution metadata.
4. **Important distinction:** Article 55(3), immediately before these provisions, restricts passing on data supplied from an official statistical database absent permission. The source here is a public press-release macro table, not a supplied confidential database/microdata export. Keep the implementation to faithful published aggregate figures plus attribution; do not claim a blanket license to redistribute NSO databases or rehost the complete workbook. The implementation's national/international calibration is MoneyFeel's model and must be described as such.

Required displayed attribution suggestion:
“Source: National Statistics Office of Vietnam (www.nso.gov.vn), SCOLI 2025. Provincial/municipal indices matched to GeoNames areas by MoneyFeel.”

## Verification examples

- Hanoi = 100.
- Ho Chi Minh City municipality = 97.95720272968012.
- Da Nang municipality = 97.8912046885311.
- Khanh Hoa province (Nha Trang's region) = 96.98121641591688.
- Lowest Vinh Long province = 91.46979127593642; rank 34.

Do not use source titles or region groups to imply coverage beyond these actual boundaries.
