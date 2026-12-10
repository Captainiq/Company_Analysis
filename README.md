# VFTC Research v1.4 — End-of-day market data

This release retains the v1.3 dashboard, its storage key and existing manual research workflow. Stage 01 market capitalization (₹ crore) and Stage 03 market price (₹) and price date are populated from the same end-of-day record. Fair value, margin of safety and upside recalculate on update. The market price is not a live intraday price.

## Update the website

1. Export your existing VFTC JSON backup. Keep it private and never commit it to a public GitHub repository.
2. Extract the ZIP. Upload `index.html`, `market-data.json`, `scripts/update_market_data.py` and `.github/workflows/vftc-pages.yml` to the root of your existing repository, preserving directory names (including the hidden `.github` folder). The workflow assumes your default branch is `main`; edit the push branch if yours differs.
3. In GitHub repository **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. This workflow deploys only the dashboard and market-data JSON by default; if your repository hosts other pages/assets, add their explicit public paths to the Prepare public website step before changing deployment. Do not publish backups, API keys, or private research. Disable any competing Pages deployment workflows if necessary.
4. **Data authorization is required.** This updater is supplied as an optional NSE report adapter. NSE publishes market-cap and closing-price fields in its daily MCAP report. Availability of a downloadable file does not grant redistribution rights. Review [NSE terms](https://www.nseindia.com/static/nse-terms-of-use) and [data policy](https://www.nseindia.in/static/market-data/nse-data-policy). Enable the NSE adapter only when you have authorization covering automated use and the intended publication of the feed. GitHub Pages and its JSON may be public, even if research data is local. If not authorized, leave the adapter disabled and supply a properly licensed data feed in the schema below or use manual entry.
5. If authorized, go to **Settings → Secrets and variables → Actions → Variables → New repository variable**. Set `VFTC_ENABLE_NSE_FEED` to `true` (lowercase). In **Actions → VFTC Pages and end-of-day data → Run workflow**, run the workflow. If deployment permissions or environment approval are required, follow GitHub's prompts.
6. Open the website, select a company and check Stage 01 and 03. Enter the exact NSE ticker in Edit company details (e.g., HINDZINC, PIIND). The app also attempts an exact, unique normalized company-name match when the ticker is empty. It never guesses an ambiguous match. Suffix `.NS` or prefix `NSE:` is accepted. Explicit BSE ticker prefixes/suffixes or six-digit BSE codes require a separately supplied BSE feed; the included NSE adapter does not provide BSE-only prices.

## Schedule and behavior

- Workflow runs daily at 17:07 IST with a second scheduled attempt at 19:37 IST, and on manual dispatch or a push to main. GitHub may delay scheduled runs; schedules require an active repository and Actions enabled. GitHub Pages is static and cannot itself run background code.
- The Python adapter searches for the latest available completed-session report over the preceding ten calendar dates. It only accepts records whose last trade date matches the report date. Holidays and weekends normally fall back to the previous available report. Missing symbols are not given fake values. If no valid recent report is found, the workflow fails and the prior deployment remains in place.
- Dashboard fetches the static JSON on opening a company, periodically while open (approximately every five minutes), and via Refresh market data. It retains the feed in memory between company changes. Saved data includes quote source/date and stays in browser localStorage. The dashboard does not send the company watchlist or notes to the source.
- Automatic update does not overwrite a record with a newer manually entered price date. Unavailable/unmatched feed leaves the existing manual data or last stored quote in place. The date and failure message remain visible. Manual values are editable in the normal Stage 01 and 03 pop-ups; when a usable feed is present it may replace them automatically.
- The GitHub workflow ships an empty feed until configured. No actual market prices are bundled. The HTML can still run offline in manual mode, subject to browser local storage support.

## Alternative licensed data feed

Keep `VFTC_ENABLE_NSE_FEED` unset and generate or replace the root `market-data.json` using your authorized data supplier. Use ISO dates and numerical prices/market caps. `capCr` must be in ₹ crore, not rupees. The following example is fictional and must not be used as real market data:

```json
{"schema":1,"source":"Licensed supplier name","reportDate":"2026-12-09","quotes":{"NSE:EXAMPLE":{"name":"Example Ltd","close":100,"capCr":6000,"date":"2026-12-09"},"BSE:123456":{"name":"Example Two Ltd","close":200,"capCr":8000,"date":"2026-12-09"}}}
```

Do not include personal data or credentials. The provided Python adapter can also convert a locally obtained authorized MCAP CSV: `python scripts/update_market_data.py --csv path/to/report.csv --date YYYY-MM-DD --output market-data.json`.

Official report specification: https://nsearchives.nseindia.com/content/circulars/CMTR60423.pdf . GitHub scheduling information: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule .

## Verification

JavaScript syntax, sample report parsing, rupee-to-crore conversion, same-date validation, ticker/name matching, company switching, updated margin of safety, stale quote protection, network-failure fallback and mobile overflow were tested with fictional fixtures and simulated browser storage. Live exchange downloads, native browser persistence, actual GitHub Actions deployment and live BSE-only coverage were not verified. The exact current NSE report format/network access may require adjustment if NSE changes the feed.
