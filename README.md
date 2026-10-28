# MoneyFeel

A responsive purchasing power calculator, built with dependency-free HTML, CSS, and JavaScript.

Run `npm start` and open http://127.0.0.1:4173. Run `npm test` to verify purchasing power invariants.

## Calculation

MoneyFeel = home basket cost / destination basket cost × 100, with both baskets in the same reference currency. Same-city comparisons always return 100. For user-entered local-currency budgets: home budget × destination units per home unit / destination budget × 100.

The explanation uses the home currency for both the original amount and the perceived equivalent. The score is never capped. Only the split-scale dial (0–100 on the left, 100–500 on the right) is capped.

## Data

`dist/data.js` contains clearly marked illustrative demo inputs, not observed prices. No live API is connected. Users can enter their own matched monthly costs and exchange rate in About the data. Custom costs remain in memory in the current tab, are preserved when reversing the route, and are separate for including/excluding rent. Sharing includes only city IDs, amount, and rent setting, never custom budgets.

For a live version, replace the demo provider with licensed comparable city indices. Numbeo’s Cost of Living Plus Rent Index or Cost of Living Index both use a common NYC baseline and already account for exchange rates; divide those indices directly. Do not use its Local Purchasing Power Index, which includes local salaries. Fetch paid API data server-side with credentials in server secrets, cache timestamped responses, and disclose missing or stale data. Do not embed private API credentials in these static files. Numbeo prohibits automated scraping without permission.

API: https://www.numbeo.com/api/cost-of-living-api
Method: https://www.numbeo.com/cost-of-living/cpi_explained.jsp
Terms: https://www.numbeo.com/common/terms_of_use.jsp

## Deployment

Static assets are in `dist/`. Site identity and asset directory are declared in `.openai/hosting.json`.
