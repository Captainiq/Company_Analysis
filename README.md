# Panapetty v6.2 · Review build

[Review Swing Trading, desktop and mobile previews, data migration and release instructions](docs/swing.md)

VFTC and Swing Trading share company profiles and encrypted backups. Swing Trading checks the daily swing low, leading KPI and valuation from existing research. Select a company to see the evidence or enter three dated lows. Older trade records are under Journal & history. No existing study is opted into Swing research or sharing automatically.

## Panapetty v5 reference

This branch prepares a release for review. It does not switch on a reader service or send analytics. The seven research stages, manual assessments, encrypted backup format and private market updater remain in place. The Pages workflow on the release branch requires a paused public quote file and copies only the listed site assets. Older single-file upgrade instructions below apply only to earlier releases.

## Review the experience

1. Use **Find a company** or **Explore company research**. Search understands spacing, Ltd and Limited, sector names and ticker variants such as NSE prefixes and .NS suffixes. The request form offers to open a unique, exact match. Results start with the most complete studies and then the most recent research date.
2. Switch the public watchlist between **Valuation** and **Stock cycle**. More filters covers price phase, business phase, valuation, macro impact, presence of a recovery note and recent research. Compare two or three rows. Open each recovery and rerating section for context. The default order remains sector followed by company.
3. **Save** remembers a public symbol or company name and a change fingerprint on this device. Anyone using that browser profile can see these saves. **Saved → Show updated** finds changed studies on a subsequent visit or refresh. Opening a saved study marks its version as read. There are no push notifications. The owner library and frozen previews never use this storage.
4. Check the company summary, recovery note, latest event, rerating thesis and manually selected cycle. A profile without research has a short overview. No blank study is presented as a completed investment case.
5. In the owner overview, use **Review & sources** to choose visibility, analyst credits, disclosures, citations, a public revision note, up to three leading reasons for the decline and optional time horizons. Apply saves using the active owner mode. Cancel leaves the study alone. A previous public change note can become part of a 20-entry public revision log. Private legacy revision fields are excluded.

## Research review

| Stage | Check before release |
| --- | --- |
| 01 · Screening | Review missing market cap warnings. Confirm company, report date and units against the authorised source. No rounded share-count estimate replaces an exchange observation. |
| 02 · Why It Fell | Review the leading causes and expand the evidence. The institutional selling conflict warning leaves the original Yes/No and explanation unchanged. Resolve the discrepancy at the source. |
| 03 · Valuation | Review downside, base and optimistic values against the recorded close. Out-of-order values need review. A scenario is an estimate. |
| 04 · KPI Trends | Check direction and sign convention. “Closer to zero” compares absolute magnitudes. For the approved PIIND signed loss, −114% to −83% is a 31 percentage point improvement. The matched legacy record is corrected on load. The raw figures are preserved. Four leading zeros followed by activity display as gaps until the analyst confirms them. |
| 05 · Event Log | Mark material events manually. The summary distinguishes the latest dated event from the latest marked material event. All event types remain in the history. |
| 06 · Catalyst Timeline | Check the rerating thesis and management guidance grouped by entered timeline. Unrecorded outcomes await review. |
| 07 · Earnings & Macro | Review annual revenue and operating profit changes by quarter. The price cycle remains separate from business evidence. Up to 24 replaced cycle assessments are retained privately, dated when replaced. |

The shared macro editor supports repo decision dates, CPI months, GDP quarter endings, release dates and source citations. Numbered observations in old backups retain unknown dates. Reminders appear after 90 days for the repo rate, 50 for CPI and 125 for GDP. These are editorial reminders. Check actual releases before relying on them.

### Frozen preview and data boundaries

- Unmatched new companies default to **Draft**. A match with the last public snapshot supplies a default for an old record. Confirm the per-company choices in every preview. **Draft** and **Archived** are omitted. **Under research** exports identity and classification with blank study fields. **Under review** reuses the previously published version for the matching company. **Published** uses the current eligible study.
- Cycle selections start unchecked. Sharing prior assessments also requires opting into the current assessment. Recovery evidence, company macro notes, credits, sources and revision notes are public for published studies. Shared macro data includes public series metadata and excludes the private general notes field.
- Open the frozen preview, inspect all included studies and verify the exported JSON. Publication is a separate step. Private quote updates continue to use the preceding public-eligible values. No new exchange connection is required.

### Test and build in a checkout

Use Python 3.11+, Chromium with Playwright for Python or Chrome with matching ChromeDriver, and Node 24 for the optional reader API tests. Run the browser tests in an isolated session. They use generated credentials and intercept network calls.

```sh
python3 scripts/validate_public_data.py public-data.json
python3 tests/test_publication.py
python3 tests/research_smoke.py
node --test tests/reader.test.mjs
```

The Pages build serves `index.html` together with `assets/` and generates `research/` and `sitemap.xml` using `scripts/build_pages.py _site` after staging the validated public snapshot. Only current studies with at least one complete stage and unique slugs get individual search pages. Profiles and studies marked under review stay out of the generated directory. The existing hash links continue to open the interactive workspace.

### Optional reader service for evaluation

`node server/reader.mjs` starts a loopback-only test service on port 8787 using an in-memory database by default. The client endpoint is empty. No reader credentials are needed to browse.

- The prototype uses a random sign-in key shown once, eight-hour bearer sessions and per-reader saved lists. There is no password reset. Only key and session hashes are stored. Account deletion removes the account and sessions. Device saves remain separate.
- Sync is manual. The optional metrics switch starts off and is scoped to the tab. Only approved event names and coarse performance ranges are accepted. Counts are grouped by UTC day, expire after 90 calendar days on subsequent requests, and require a separate administrator secret to read. These are diagnostic samples, not field Core Web Vitals or unique visitor counts.
- Before service activation, review authentication and account recovery, abuse controls, consent and privacy notices, logging, retention, TLS, storage and deletion. Configure a dedicated private database outside the site, a single allowed origin, a server-only random administrator key, the client endpoint and its exact CSP connection origin. Never put a server secret in the client. Do not serve `server/`, tests or a database through Pages.
- Before commercial use, obtain qualified advice on applicable Indian research and disclosure requirements and written market-data redistribution rights. Confirm the analyst identity, references, conflicts and review dates. No approval, registration, past return or effectiveness claim is implied.

## Existing workspace reference


[Published studies](https://captainiq.github.io/Company_Analysis/#watchlist) · [Owner sign-in](https://captainiq.github.io/Company_Analysis/#owner)

- Public view is read-only. Visitors can open a published company from the homepage. The public Watchlist sorts by sector and then company name, with unclassified companies last. Choose a sector to narrow the list, or change **Sort by** for another order. Open a study to find its recorded closing date. Search covers company name, ticker, sector and category. Stages and companies have shareable links. After changing a ticker, check any bookmarks that used it.
- Published prices and assessments reflect the author's last snapshot. The chart uses actual saved KPI observations. No intraday prices or automatic buy/sell advice are provided.
- Owners can choose private GitHub autosave or manual backup. Both use the existing encrypted file format, Panapetty username and password. Public research is published separately.

## Exploring published research

Choose **Find a company** to search the landing page by name or ticker. You can start typing while the public snapshot loads. Choose a sector to narrow the results. The first studies prioritise research coverage. **Show more** reveals additional matches.

Each company card keeps the research date visible. Open the study for its recorded closing date. The operating KPI follows the same selection rules as the Watchlist. Hover, tap or use the arrow keys to inspect each quarter, including gaps in the history. The loading animation stops when the request completes, and the page respects reduced motion preferences.

## Workspace navigation

- On smaller screens, use the company and stage selectors at the top. Select **Company Overview** from the stage list to return to the summary.
- On desktop, owners can open **More** for **Export encrypted backup**, **Import** and **Help**. Press Escape to close the menu. The mobile menu keeps those actions together.
- Each watchlist trend names its operating KPI and covers six quarters. The chart uses the first named series with six readings, falling back to the first with at least two observations. Missing quarters leave gaps. Series flagged for four initial zeroes are excluded until reviewed. Compare the shape of the trends within each company because the scales and units differ.
- In **KPI Trends**, the quarterly and yearly changes show the comparison periods. Green indicates improvement and red indicates deterioration, using the direction set for that KPI. Chart points and the quarterly table provide the underlying values.

## Correction summary

Company Overview and Stage 2 show major risk flags, the number of reasons assessed and your recovery assessment. Open **Identified reasons** for the supporting notes. The watchlist, CSV and new public snapshots omit the former correction priority. Earlier snapshots still load.

## Recovery assessment

1. Sign in as the owner. Open a company and find **Correction summary** in Company Overview or Stage 2.
2. Choose **Add assessment** or **Edit assessment**, enter the outlook in your own words, and select **Apply changes**. Clear the text and apply to remove it. Cancelling keeps the previous assessment.
3. Both views share one entry per company. Only owners see **Not entered** for a blank assessment. Public views hide the empty section. The checklist determines risk flags separately. An assessment is optional and does not change stage completion.
4. Save the encrypted backup as usual. Review this field before publishing a research snapshot. Publishing includes the assessment for public readers. The encrypted backup alone does not publish changes.

Desktop typography uses [Geist](https://github.com/vercel/geist-font) under the SIL Open Font License 1.1. The variable font and its license are embedded in `index.html`, so readers do not contact an external font service.

## Public view and company requests

Visitors can browse published research, search the watchlist and read macro data without signing in. Creating, editing, importing, deleting and exporting companies require an unlocked owner workspace. Old personal-library links go to the published watchlist. Previous browser-local records are left untouched.

**Request a company** opens a private submission form on the watchlist and home page. An existing company match goes directly to the published study. Only the requested name or symbol goes in the request body. Visitors need no GitHub account and cannot edit research.

Open the [private request inbox](https://panapetty-requests.centeredchair8.chatgpt.site/inbox) with the ChatGPT account that owns the request service. The owner watchlist also links to earlier GitHub issues. Review suggestions manually. Marking one reviewed removes it from the queue. Repeated suggestions for the same normalized name merge. Requests expire from the inbox after 90 days. A daily rate limit uses a hashed network identifier. Expired rows are cleared on later submissions.

The submission endpoint is a separate Sites worker with owner-only read and review actions. Keep its owner setting server-side. A domain change must also update the allowed form origin, CSP and owner cloud origin check. The public service has no access to the private backup or research workspace.

## Read the seven research stages

Stage 02 keeps one governance check under major risks. Nine possible causes count toward completion. Structural disruption is now displayed as item 09 and retains its original storage key. Earlier positive answers to the duplicate item are archived in the owner file. When the primary governance answer was also positive, its notes include the previous evidence. Stage 03 covers valuation and Stage 05 shows the event log.

In Stage 04, KPI Trends, choose an indicator from the list or use the selector on smaller screens. The chart covers six quarters. Tap, hover over or focus a point to read its value and quarterly change. Open **Quarterly values and changes** for the underlying figures. Gaps indicate missing data. A decline can count as an improvement when lower values are preferable.

### Highlights in Company Overview

Open **Stage 06** beside **What catalyst will trigger the rerating?** to see the rerating thesis in Catalyst Timeline. Owners can select **Edit** there. Previously saved catalysts appear automatically. The thesis now counts toward completion of Stage 06 instead of Stage 03.

The **Stock Cycle Assessment** shows the same four selections and price cycle as Stage 07. Open **Stage 07** for the full assessment and phase guide. Guests see this summary only when the owner includes it in the published snapshot.

### Stock Cycle Assessment in Stage 07

Use **Edit** above the company macro note to record price phase, business phase, valuation view and macro impact independently. Each choice is optional. Select **Not assessed** to clear a choice. **Apply changes** uses your current encrypted save or backup workflow. **Cancel** discards the draft. The assessment has no effect on stage completion.

The chart in Stage 07 and Company Overview illustrates the four price phases. Its shape does not represent recorded prices, a timeline or a forecast. Only the manually selected price segment has a marker. The chart previews your draft as you edit it. When you enter both phases, one sentence summarises them. A price base can coexist with deteriorating earnings. The collapsed **Phase guide** separates optional price clues from business evidence. Stage 03 supplies the recorded close, date, fair value and implied percentage. **Edit in Stage 02** opens the same recovery assessment used in Company Overview.

**Preview public research** starts with every stock cycle assessment excluded. Check a company to include its selections in that frozen preview and export. The next preview starts with every box unchecked again. The existing recovery assessment, company macro note and valuation figures keep their usual public visibility. Earlier backups and snapshots need no conversion.

### Before publishing a study

1. Enter the research date, market cap and equity share count in Screening. Quarterly earnings now belong to Stage 07.
2. Review the causes of the decline and the three major risk checks. Resolve conflicting older governance answers before publishing.
3. Set the valuation method, recorded close and price date. The base estimate supplies fair value unless the liquidation calculation applies. Downside and upside scenarios are optional.
4. Check KPI direction and any apparent gaps. Leave unreported observations blank.
5. In **Recorded company events**, use **+ Add catalyst** to enter a filing or expand **Catalyst filings** to edit a saved entry. Enter order dates under **Major order wins**. **Event history** shows all Stage 05 filings, order wins, credit ratings and promoter actions together, newest first, with undated records last.
6. Record the rerating thesis and review management guidance by category, timeline, value and outcome.
7. Use **Earnings & Macro** for the company’s economic context and quarterly earnings review. Existing earnings records carry over. Choose Available and complete the quarter and both year-over-year changes, or mark the data Not Available. The macro note remains optional.

Historical trading, rating, evidence and guidance fields remain in existing owner records. New public exports omit their values. Inspect the preview and the exported JSON before publishing. Older public snapshots can still contain previously published values.

### Private NSE and BSE closing data

Sign in with **Private cloud** to update the selected company. Opening a study checks the private report. Use **Refresh market data** in Company Overview, Screening or Valuation to check again. The browser reuses its copy for five minutes and clears it when you sign out. **Update closing data** still accepts manual entries.

- The private report supplies the Stage 01 market cap in ₹ crore and Stage 03 close and trading date. NSE symbols such as `PIIND`, `PIIND.NS` or `NSE:PIIND` match NSE. Use the six-digit BSE security code, for example `BSE:123456` or `123456.BO`, for BSE. The exchanges are matched separately. Older or incomplete quotes leave the current values in place.
- Private updates are saved through the existing encrypted backup. Guest Preview and its export reuse the preceding study values for market cap, close, price date and price-dependent ratios. Manual edits to those fields can appear in the next preview. Review it before sharing. The public site and manual sign-in have no access to the private report.
- The public `market-data.json` stays empty. Keep bulk reports and access tokens out of this repository. The exchange files are separate from the encrypted research backup. Anyone with read access to the private repository can read its market reports and their history.

#### Set up the private scheduled job

1. In the **private** `Captainiq/Panapetty-Backups` repository, install [the standalone workflow](ops/panapetty-quotes.yml) at `.github/workflows/panapetty-quotes.yml` on its default branch. No change to `backup.json` or the website token is needed. This copy under `ops/` is inactive.
2. Check **Actions → Private Panapetty closing data**. The workflow runs on installation, on demand and Monday to Saturday at 17:07 and 19:37 IST. GitHub may delay a scheduled run. The built-in workflow token needs Contents write permission. The workflow verifies private visibility, downloads the NSE daily MCAP report and writes only `market/quotes.json` when the results change. It never checks out the research repository. The quote file is private but is not encrypted by Panapetty.
3. For BSE, supply your authorised dated CSV at `market/bse.csv` in that private repository or set the private Actions secret `BSE_REPORT_URL` to a direct HTTPS CSV on a BSE India domain. Required headers are `Scrip Code,Trade Date,Close,Market Cap (Rs.)`. For values already expressed in ₹ crore use `CapCr` instead of `Market Cap (Rs.)`. A bhavcopy lacking full market cap is insufficient. If BSE data is absent, the last valid BSE report is retained. NSE continues independently.
4. Sign in on the official Panapetty site and verify the symbol, report date and market cap. Keep access restricted to users authorised for private research. Do not enable the historical public feed options below.

## Automatic encrypted saving

Open [Owner sign-in](https://captainiq.github.io/Company_Analysis/#owner) and select **Private cloud**. This option only appears on the official site, opened directly in a browser. Do not paste your token or password into a chat, issue, screenshot or any other website.

1. Under **Captainiq**, [create Panapetty-Backups](https://github.com/new?name=Panapetty-Backups&visibility=private). Choose **Private** and **Add a README**. Keep this repository dedicated to encrypted backups and keep it private. Git history retains older encrypted revisions.
2. [Create a short-lived fine-grained GitHub token](https://github.com/settings/personal-access-tokens/new?name=Panapetty+backup&target_name=Captainiq&expires_in=30&contents=write). Under **Only select repositories**, select **Panapetty-Backups** only. Grant **Contents** read and write plus the required Metadata read access. This grants write access to the files in the selected repository. Double-check the selection before generating the token. Panapetty cannot independently verify all permissions granted to a token.
3. Enter the token for this session, then use your existing Panapetty credentials. If your latest encrypted file is on your device, open **Set up private GitHub saving** and select that file before the first sign-in. Otherwise Panapetty offers to copy the existing hosted backup. Confirm the starting copy only when you know it is current.
4. After your first successful setup, each private sign-in loads `backup.json` from the default branch of the private repository. If this fails, the app stops. Manual mode continues to open the older hosted file. It does not merge with the private copy.
5. Apply an edit and wait for **Cloud saved** before leaving. The site encrypts in the browser using AES-256-GCM with a fresh IV, writes the encrypted envelope and reads it back to verify the revision and contents. Drafts, navigation and theme changes do not trigger research saves. Each saved revision is a Git commit. The app keeps the token in memory for this tab and sends it only to the GitHub API. Sign out after use and avoid saving the token in form autofill. Renew or revoke tokens in GitHub settings.

### Recovery

- **Autosave paused** means the latest edits may still be in this tab. Keep it open. After a network failure, let the app retry or choose **Retry save**. If access has expired, export an encrypted copy before leaving, then sign in with a fresh token.
- **Concurrent edits** stop the upload. Export your local edits, reopen the latest private copy and reconcile differences manually. Import replaces the library and saves the replacement when cloud saving is enabled. Retain both backups beforehand.
- Keep independent encrypted exports and your password safe. If needed, download an earlier encrypted file from the private repository's history. Autosave supports encrypted JSON files up to 10 MiB. Each download is checked against the file length and Git object ID for the selected revision, then decrypted in the browser. If an earlier setup reported a read error after creating a file, sign in again with the optional starting file left blank. The private copy is opened without a new setup commit. A lost password cannot be recovered.
- Private saving leaves the existing hosted encrypted backup and public research unchanged. The original encrypted file and any previous revisions in the public repository remain publicly downloadable. Only publish the approved guest snapshot.

## Manual backup

1. Apply edits. A reminder marks changes held in this session. Stage selection, theme and navigation do not count as research changes.
2. Use **Export backup** and **Check file**. Select the newly downloaded encrypted file. The check compares its research with this session in your browser without importing or uploading anything.
3. Retain a recovery copy. Replace the repository's encrypted `backup.json` with the new encrypted file, then wait for Pages to finish deploying. Choose **Check hosted copy** to verify it before switching devices. A local download cannot update GitHub automatically.
4. **Preview public research** is a separate publication step. Review every field before exporting and publishing `public-data.json`. Never publish a plaintext owner export.

## Check the interface

Run `python3 tests/research_smoke.py` from a checkout with Python 3, Chrome and matching ChromeDriver available on PATH. Tests use a temporary site, public research, synthetic owner data and a simulated GitHub API. They do not load the original encrypted backup or use real credentials.

---

## Previous releases

The sections below describe older versions. See the current access and backup instructions above.

# Panapetty VFTC Research v3.1 — Research Experience Update

## Upgrade an existing GitHub Pages installation
1. Export your encrypted owner backup and keep a local copy.
2. Replace **only index.html** on the existing repository. The v3.1 UI uses the same encrypted backup and public-data schemas as v3.0. Keep your existing backup.json, public-data.json, market-data.json and workflow configuration. Do not overwrite your working market feed with the empty sample included for new installations.
3. Commit, wait for the build and deploy jobs to succeed, and reload the site. Verify the owner login, one company and the guest view.
4. Republish guest data only when research changes. Existing v3.0 public snapshots already contain the inputs used by the new derived views.

For new installations, use the accompanying scripts and workflow and follow the earlier setup documentation below. Do not publish plaintext research backups. The encrypted owner backup remains manually uploaded; owner changes remain in memory until exported. No new storage or access model is introduced.

## What's new
- Compact mobile header, workspace bottom navigation and menu. Desktop sidebar retained. Single sticky stage selector on mobile. Company Overview accessible from company cards and the Research navigation; it is not an eighth stage.
- Company Overview displays valuation metrics, research age, the Stage 2 correction summary, KPI trends, latest event date, guidance count and stage completion. Selected-company market refresh works from Overview as well as research stages.
- Watchlist sorting by upside, research age, progress or company name, plus original order. Mobile cards show CMP and research age. Delete is inside Company options. Desktop table retained.
- Stage 02 shows the correction summary first. Expand **Identified reasons** to review the evidence. Other questions are collapsed. Existing individual edit controls remain. Stage 01 screening label clarifies that it verifies market cap, not the RSI condition.
- Stage 04 KPI Pulse counts improving, stable, deteriorating and missing comparisons; individual charts and notes unchanged. Not an automatic buy/sell signal.
- Stage 05 combines recorded filings, major order wins, credit ratings and promoter actions in a filterable timeline. Undated records appear last (orders/promoter actions have no date fields in the existing schema). Existing data editors remain below.
- Macro Pulse combines current indicators and Current Economy Status. Charts, quadrant and historical data retained. Historical rows collapse in the read-only view. Asset regime is a heuristic, not a forecast.
- Guest views and owner preview display the same derived summaries from the published snapshot; owner-only editing and existing guest independent workspace are preserved.

## Compatibility and checks
Base index.html Git blob: 4f9c3bb3631caa2b94b04f67e307b94790dbc9b9 (matches reviewed v3.0 GitHub source). No changes to public research schema, encrypted envelope, research fields, storage keys, or workflow files. JavaScript syntax checked. Chromium loaded-HTML tests with synthetic owner/guest sessions covered seven-stage navigation, watchlist sorting, overview, KPI counts, event filters and ordering, macro summaries, Stage 02 and macro editor cancellation, preview owner-menu isolation, and layout widths 320/390/768/1440. Python public snapshot validator passed on generated test data. Direct local-server navigation was blocked, so actual password/decryption login and physical-device interactions were not retested. No live deployment was performed.

---

## Previous release documentation (reference)

# Panapetty VFTC Research v3.0 — Simplified Scrap Math

- Stage 03 uses only the existing Yes/No selection for Scrap Math & Cigar Butt Investing. Yes immediately enables the conservative asset recovery calculator; No hides it and excludes its calculations without deleting saved entries.
- The Profitable business, Asset-backed business and Conservatively valued business checkboxes are removed. Historical checkbox values are kept in the existing schema for compatibility but no longer affect calculation or stage completion.
- All existing input validation, per-share valuation calculations, owner/guest permissions and backup formats are retained. The Yes setting is not a certification of business quality.
- Upgrade by replacing only index.html. Keep encrypted backup.json, public-data.json, market-data.json and your existing workflow. Republish the guest snapshot if data was previously omitted by the old eligibility checks. Do not overwrite populated data files with starter files.

## Prior release notes

# Panapetty VFTC Research v2.9 — Crore shares and rounded market cap

- Stage 01 displays market capitalization rounded to the nearest ₹ crore (Indian digit grouping). The edit form and internal data retain exact precision; automatic market updates and screening use the original value.
- No. Eq. Shares (Cr) accepts decimal crore shares. One crore = 10,000,000 shares. Existing v2.8 absolute share counts automatically display in crore; no backup or public schema change. The CSV share-count column is now in crore; CSV market cap retains source precision. Scrap Math is unchanged.
- If a v2.8 entry was already typed in crore despite the absolute-share label, re-enter the intended crore number in the new editor. The application cannot infer the intended unit.
- Upgrade: replace only index.html on GitHub. Keep your encrypted backup, public-data.json, populated market-data.json, and workflow settings. Republish corrected research when needed. Do not overwrite populated files with starter data.

## Prior release notes

# Panapetty VFTC Research v2.8 — Equity share count

- Stage 01 replaces average daily traded value with **No. Eq. Shares**, a manual positive whole-number count of outstanding equity shares (absolute shares, not crore or million). Existing liquidity values remain in private backups and are never interpreted as shares. Existing companies require a new entry for Stage 01 completion. Scrap Math shares in crore remain a separate field.
- Market cap and close automation are unchanged. The CSV export and newly published guest details include the new share count. Guests can view but cannot edit published records. Old public snapshots remain readable, with the new field blank until republished.
- Upgrade: replace `index.html`, `scripts/public_research_schema.json` and `scripts/validate_public_data.py`. Retain your populated market-data.json, encrypted backup.json, workflow settings, and existing public-data.json. Sign in, enter share counts, export an updated encrypted backup, and preview/publish a new public snapshot to display share counts to guests. Upload the new validator and schema before publishing the new snapshot.

## Previous release documentation

# Panapetty VFTC Research v2.7 — Mobile-first research experience

Replace index.html on the existing v2.6 GitHub Pages deployment. No changes to encrypted backup or public snapshot schema. Mobile watchlist cards (desktop table retained); expandable valuation and event details; full-width mobile editors with visual viewport tracking and return-to-card positioning. Published guests share the same read-only presentation. Device keyboard behavior varies; test on your phone.

# Panapetty VFTC v2.6 — Responsive macro dashboard

- Macroeconomic trend charts now use the available content width: three columns on wide containers, two on intermediate containers (GDP spans the last row), and one on narrow screens. Bigger chart labels, readable latest values and previous-reading changes. Tap/click or keyboard inspection remains available; the latest reading is shown by default. Charts have independent scales.
- Real Interest Rate (%) = latest entered repo rate minus latest entered CPI inflation YoY. Example: 6.00% − 6.09% = −0.09%. This is a backward-looking approximation, not a forward-looking real rate or a causal explanation of RBI decisions. Dates are not stored for macro readings, so a historical real-rate chart is not inferred from independently recorded series. Missing input displays a dash; no extra manual field or schema change.
- Owner editing, guest read-only access and Preview as Guest are unchanged; the derived rate appears automatically in all macro views. No backup or public-data format changes.
- Upgrade from v2.5: replace only `index.html`. Preserve existing `backup.json`, `public-data.json`, populated `market-data.json`, and workflow settings. Republish only if the underlying owner readings have changed. Do not overwrite your populated feed with the starter file.

## Verification for v2.6

JavaScript syntax, rendered chart layouts at 320, 390, 768, 1024, 1440 and 1920px, chart click/keyboard inspection, positive/negative/zero/missing real-rate calculation, and guest read-only rendering passed with sample readings. Direct local HTTP navigation was blocked; Chromium loaded the HTML directly and used simulated owner/guest sessions. Live deployment and authentication were not retested.

## Previous release notes

# Panapetty VFTC v2.5 — workflow and mobile release

- Screening now includes Quarterly earnings. Event Log includes Major order wins, Credit Rating and Promoter Action. Catalyst Timeline includes Management guidance (and any previously imported other records). Existing monitor arrays and availability keys are unchanged. Automatic completion follows the new stage locations.
- Mobile stage selector stays at the top while scrolling. Tap to jump to any stage. Reduced motion is respected.
- KPI and macro trend charts support tap/click or keyboard inspection of individual points. Macro period labels are relative because the existing data model stores no exact release dates.
- Owner: select **Preview as Guest** to inspect the exact frozen snapshot using the read-only guest screens; select **Download public-data.json** to export it, or **Back to owner** to cancel. Only upload the public snapshot after checking its visible notes and assumptions. Owner backup remains separate and encrypted.
- Existing public-data.json and backup.json formats remain compatible. Replace index.html on an existing v2.4 site; republish if your data has changed. Do not overwrite existing live backup or market-data files with placeholders.

## Previous setup documentation

# Panapetty VFTC v2.4 — Compact stage navigation

Upgrade from v2.3: replace only `index.html`. Stage labels and descriptions are updated in both owner and published guest navigation. Stage numbering, forms, record structure, completion logic, encryption, public snapshot schema and market data automation are unchanged. Keep your existing backup.json, public-data.json and populated market-data.json.

## Prior release (v2.3) setup and reference


Upgrade from v2.2: replace `index.html`, `scripts/validate_public_data.py`, and add `scripts/public_research_schema.json` (or use the complete release; keep your populated market-data.json, encrypted backup.json and existing settings). The workflow is unchanged and calls the updated validator. After deployment sign in, click **Preview as Guest**, then **Download public-data.json**, review the generated `public-data.json`, upload it beside `index.html` and redeploy. Guests can select published companies and browse all seven stages, including charts and saved notes, without editing or deleting owner records. The guest's independent workspace remains separate. Macroeconomic stays owner-only for edits. Sector is free text. Old v2.2 summary files still load but need republication to enable detail views.

**Public means public:** the new export includes visible company research notes, valuation scenarios, earnings and catalyst details. Remove confidential information before publishing. Anyone may download or copy the public snapshot; read-only means no editing of owner records, not DRM or authentication. Hidden/archived fields, unavailable catalyst records, private shared macro notes and credentials are excluded. The encrypted owner backup remains separate and unchanged. The guest view shows the last published snapshot, not live synchronized owner edits. Never upload a plaintext owner backup. To stop publishing details, remove the public snapshot and redeploy (previous public copies or Git history may persist).

## Installation and data updates

1. Export and retain your encrypted backup. Keep your existing `backup.json`, populated `market-data.json`, market-feed settings and credentials.
2. Upload `index.html`, `scripts/validate_public_data.py` and `scripts/public_research_schema.json` from this package. If you do not already use the v2.2 workflow, also upload `.github/workflows/vftc-pages.yml`.
3. Deploy, sign in and select **Preview as Guest**, then **Download public-data.json**. Inspect the new file before uploading; it contains detailed company research, including visible notes.
4. Replace `public-data.json` in the repository root, commit and redeploy. Continue as Guest and select a company to open its read-only research. Guests can also access their separate local workspace under My companies.
5. Repeat publication after owner research changes. This does not replace exporting and uploading the encrypted owner backup to retain private session edits.

Old summary snapshots still work, but only newly published snapshots have detail pages. No private backup or public snapshot is included in the release ZIP. The included `market-data.json` is an empty starter file; do not overwrite your populated feed.

## Verification for v2.3

JavaScript syntax, public schema validation, guest seven-stage navigation, read-only controls, guest isolation, company switching, macro viewing, manual sector entry and mobile overflow passed with sample data and simulated storage/fetch. Native HTTPS navigation was blocked in the test environment; owner login encryption and live GitHub deployment were not retested. Owner profile editing was tested in a simulated owner session.

---

## Previous release documentation (reference only)

# Panapetty | VFTC Research v2.1 — Valuation rating update

## Quick setup (existing GitHub Pages website)

1. Before upgrading, use **Backup** in v1.9 to download your existing plain VFTC JSON research file. Keep it private. Do not commit it to GitHub.
2. Replace `index.html` **and** `.github/workflows/vftc-pages.yml` in your existing repository, preserving the existing market-data files and settings. If using branch-based Pages instead of the supplied workflow, the encrypted file will be served beside the HTML automatically.
3. After deployment, open the HTTPS website and select **Prepare encrypted owner backup**. Choose the original VFTC JSON backup, a username and a unique strong password (at least 16 characters; a randomly generated password or long random-word passphrase is preferable). Confirm the password, and click **Encrypt & download backup.json**. No credentials are sent to a server. Keep the password securely; there is no recovery mechanism.
4. Upload the newly downloaded **encrypted** `backup.json` to the same folder as `index.html`, replacing any previous encrypted copy. The supplied workflow includes it in the public Pages build after checking the envelope shape. Do not upload the original unencrypted export or any credentials. Check the downloaded name if the browser added `(1)` to it. Wait for GitHub Pages deployment to complete before signing in.
5. Sign in with your chosen username/password. The app retrieves and decrypts `backup.json` automatically. Guest mode never requests that file and uses a separate browser storage key. Guests see the published owner watchlist as well as their own independent guest library.
6. Owner research edits are kept in memory, **not** automatically persisted to browser storage or GitHub. Before signing out, click **Encrypted backup** to download an updated encrypted `backup.json`, then manually replace the hosted file and redeploy. If you refresh/sign out without exporting, changes can be lost. If you export but do not upload, future logins still load the old hosted copy. The app warns about unexported changes, but browser warnings are not a backup guarantee. Keep independent encrypted backup copies.

### Security boundaries

GitHub Pages is static public hosting. This is a client-side encrypted vault, not server-side authentication or access control. Anyone can retrieve the encrypted file and attempt offline password guessing. The username is inside the encrypted payload, and does not replace a strong password. Encryption uses browser Web Crypto: AES-256-GCM, unique random 12-byte IVs, a random 16-byte salt, and PBKDF2-SHA256 with 600,000 iterations. The code does not contain a default password, and the decrypted owner library is not deliberately persisted to browser storage. Login requires HTTPS (or localhost with browser support). The hosted app itself must be trusted, including all repository contributors. Do not publish plaintext research; public Git commit history may retain deleted files. Earlier versions used a plaintext browser storage key; v2.0 does not read it. After verifying your private backup and successful migration, clear old site data on shared devices if needed. This also clears guest storage. CSV exports and manually imported plaintext files may contain sensitive data, so keep them private. Guest mode is a separate workspace, not an authorization mechanism for multiple untrusted users on the same device.

## Existing market-data deployment notes

This release adds a Panapetty startup screen, monogram, favicon and wordmark while retaining the v1.4 dashboard, its storage key and existing manual research workflow. Stage 01 market capitalization (₹ crore) and Stage 03 market price (₹) and price date are populated from the same end-of-day record. Fair value, margin of safety and upside recalculate on update. The market price is not a live intraday price.

Version 1.6 renames the Stage 01 date and elapsed-day labels (existing dates are retained), and restores separate Edit pop-ups for the two Stage 02 sections. The day count uses the manually entered Research Date; it is not reset by other edits or market-data updates. Existing v1.5 deployments can replace only `index.html`.

Version 1.7 makes the valuation method a free-text field, renames catalyst notes to Details, and uses the Event / catalyst value as each record heading (New catalyst when blank). Existing stored values and storage key are unchanged. Enter `Scrap / liquidation value` to use the existing automatic scrap-value calculation. Existing installations need only replace `index.html`.

Version 1.8 removes Monthly sales, Capacity utilization, Regulatory approval and Institutional buying from Stage 06. The five remaining standard catalysts are Quarterly earnings, Management guidance, Major order wins, Promoter Action and Credit Rating. Removed records are archived in each company’s `archivedMonitors` array and retained in JSON backups, not counted toward stage completion. Existing availability values are retained for backup compatibility. Other imported catalyst types are unchanged.

## Update the website

1. Export your existing VFTC JSON backup. Keep it private and never commit it to a public GitHub repository.
2. Extract the ZIP. Upload `index.html`, `market-data.json`, `scripts/update_market_data.py` and `.github/workflows/vftc-pages.yml` to the root of your existing repository, preserving directory names (including the hidden `.github` folder). The workflow assumes your default branch is `main`; edit the push branch if yours differs.
3. In GitHub repository **Settings → Pages → Build and deployment → Source**, select **GitHub Actions**. This workflow deploys the dashboard, market-data JSON, and an optional encrypted backup envelope; if your repository hosts other pages/assets, add their explicit public paths to the Prepare public website step before changing deployment. Do not publish unencrypted backups, API keys, or private research. Disable any competing Pages deployment workflows if necessary.
4. **Data authorization is required.** This updater is supplied as an optional NSE report adapter. NSE publishes market-cap and closing-price fields in its daily MCAP report. Availability of a downloadable file does not grant redistribution rights. Review [NSE terms](https://www.nseindia.com/static/nse-terms-of-use) and [data policy](https://www.nseindia.in/static/market-data/nse-data-policy). Enable the NSE adapter only when you have authorization covering automated use and the intended publication of the feed. GitHub Pages and its JSON may be public, even if research data is local. If not authorized, leave the adapter disabled and supply a properly licensed data feed in the schema below or use manual entry.
5. Public bulk distribution is paused. Changing the existing feed variable alone will not restore the adapter. Reassess the publication guard only once rights are documented.
6. Open the website, select a company and check Stage 01 and 03. Enter the exact NSE ticker in Edit company details (e.g., HINDZINC, PIIND). The app also attempts an exact, unique normalized company-name match when the ticker is empty. It never guesses an ambiguous match. Suffix `.NS` or prefix `NSE:` is accepted. Explicit BSE ticker prefixes/suffixes or six-digit BSE codes require a separately supplied BSE feed; the included NSE adapter does not provide BSE-only prices.

## Schedule and behavior

- Workflow runs daily at 17:07 IST with a second scheduled attempt at 19:37 IST, and on manual dispatch or a push to main. GitHub may delay scheduled runs; schedules require an active repository and Actions enabled. GitHub Pages is static and cannot itself run background code.
- The Python adapter searches for the latest available completed-session report over the preceding ten calendar dates. It only accepts records whose last trade date matches the report date. Holidays and weekends normally fall back to the previous available report. Missing symbols are not given fake values. If no valid recent report is found, the workflow fails and the prior deployment remains in place.
- The owner workspace checks the market file when a company opens. A paused public file stops further public checks for the session. Private cloud sessions read only the separate owner feed described above. With an active feed, automatic checks run about every five minutes. Guests only see the published research snapshot.
- Market cap and price come from the same dated quote. The app distinguishes a missing cap, an older close and a ticker mismatch. In each case the current figures stay in place. Owners can use **Update closing data** for manual changes.

## Alternative licensed data feed

The file on GitHub Pages is public. Keep the current pause in place until redistribution rights are confirmed. Owner-only data and credentials must stay outside the site and public repository. The existing format expects an exact exchange and ticker, an ISO trade date, a positive numeric closing price in rupees and a positive numeric `capCr` in ₹ crore. Divide rupees by 10,000,000 once. The following example uses fictional values.

```json
{"schema":1,"source":"Licensed supplier name","reportDate":"2026-12-09","quotes":{"NSE:EXAMPLE":{"name":"Example Ltd","close":100,"capCr":6000,"date":"2026-12-09"},"BSE:123456":{"name":"Example Two Ltd","close":200,"capCr":8000,"date":"2026-12-09"}}}
```

Do not include personal data or credentials. The provided Python adapter can also convert a locally obtained authorized MCAP CSV: `python scripts/update_market_data.py --csv path/to/report.csv --date YYYY-MM-DD --output /path/outside/repository/market-data.json`.

Official report specification: https://nsearchives.nseindia.com/content/circulars/CMTR60423.pdf . GitHub scheduling information: https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule .

## Verification

JavaScript syntax, sample report parsing, rupee-to-crore conversion, same-date validation, ticker/name matching, company switching, updated margin of safety, stale quote protection, network-failure fallback and mobile overflow were tested with fictional fixtures and simulated browser storage. Live exchange downloads, native browser persistence, actual GitHub Actions deployment and live BSE-only coverage were not verified. The exact current NSE report format/network access may require adjustment if NSE changes the feed.

## Updating an existing v1.4 installation

If your daily market-data workflow already runs, replace only `index.html` with v1.8. The storage key and data schema are unchanged. Do not replace an existing populated `market-data.json` with the empty starter file. The startup animation runs on page load, not company changes, and does not wait for the market-data network request. Reduced-motion preferences are respected.

## Version 1.9 — Compact management guidance

Management guidance now displays a single three-column table. Edit guidance opens a batch editor where rows can be added, changed or removed and saved together. Cancel discards the whole draft. Existing records and storage keys are unchanged.

## Version 2.1 — Valuation rating
Stage 03 now uses a manual 1–10 valuation level rating: 1–2 deeply undervalued, 3–4 undervalued, 5–6 fairly valued, 7–8 overvalued, 9–10 deeply overvalued. Previous method suitability ratings are retained in `valuationMethodRating`; the new rating is stored separately in `valuationLevelRating` and must be entered afresh. Stage 03 completion requires the new rating. Owner encryption, guest storage and other features are unchanged. Replace only index.html for an existing v2.0 deployment.
