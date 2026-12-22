# Development review, verification and release

## Preview

[Download the tested offline kit](https://github.com/Captainiq/Company_Analysis/actions/runs/51040148070/artifacts/17539077781) from [GitHub Actions](https://github.com/Captainiq/Company_Analysis/actions/runs/51040148070). GitHub requires sign-in to download artifacts. The configured retention is 30 days.

1. Extract the entire ZIP. Open `index.html` in desktop Chrome. Select **Mobile** or **Desktop** to switch the gallery. Click a screenshot to view it at full size.
2. Compare the homepage, Watchlist, Investment Snapshot, KPI Trends, Catalyst Timeline and Recovery Assessment at 1440 × 1000 and 390 × 844. The baseline is `a621666`. Both applications use the same published dataset for the comparison. The screenshots show the visible viewport. Open each build to scroll the entire study.
3. **Open v7.0** launches the interactive app. **Sample calendar** and **Sample study** use a separate fictional study. The gallery includes six additional images of the calendar, quarterly earnings and fair value history.
4. For editing, follow the sample sign-in instructions in the gallery using only `fictional-study.json` and its example credentials. This intentionally disposable file has no connection to the owner's vault. Try Apply, Cancel and Remove on the fictional records and inspect a frozen guest preview.
5. Offline pages embed local inputs and disable remote connections. Use them for UI and local file review. Do not use personal credentials, confidential research or live requests in a preview. Use the server instructions in the [README](../README.md) for an unbundled development copy.

To rebuild the gallery after the download expires, start with a clean development checkout, Python 3.11+, Git history containing the baseline and Chrome or Chromium. Use a virtual environment. Keep the generated directory and baseline out of commits and deployments.

```sh
python3 -m pip install playwright==1.55.0
python3 -m playwright install chromium
git worktree add --detach baseline a621666628a5d29035e294b528bac9360157bd57
python3 tests/review_bundle.py
git worktree remove baseline
```

Open `review-kit/index.html`. The generator uses the checkout's public data. The original visual comparison uses the TARIL study, which must be present to reproduce that comparison.

## Verification results

The [feature build](https://github.com/Captainiq/Company_Analysis/actions/runs/50877378650) tested `27deaf4`. The [final QA run](https://github.com/Captainiq/Company_Analysis/actions/runs/51040148070) tests `1adfa65` against the simplified research workflow. It exercises the Stage 01 and Stage 07 moves, legacy field retention, removal of linked records, description-only editors, private history and guest exports. The release branch is based on `8297f1e` and excludes the QA workflow. The QA workflow has repository read access and does not deploy. The development release uses the same application code. The extra gallery upload step is confined to the QA branch.

| Chrome viewport | Investor layout | Workspace smoke |
| --- | --- | --- |
| 320 × 568 | Pass | Pass |
| 360 × 800 | Pass | Pass |
| 390 × 844 | Pass | Pass |
| 412 × 915 | Pass | Pass |
| 768 × 1024 | Pass | Pass |
| 1024 × 768 | Pass | Pass |
| 1366 × 768 | Pass | Pass |
| 1440 × 900 | Pass | Pass |
| 1920 × 1080 | Pass | Pass |

- **Investor layout.** `tests/investor_v7.py` checks the homepage, search, recovery filters, Watchlist rows, number alignment, compact controls, saved list, snapshot, stages, charts, calendar and read-only navigation. Assertions cover page width and browser errors on exercised paths. In the initial v7 layout comparison at 390 px, hero height changed from 581.6 to 362.2 px, a 37.7% reduction. At 320 px it changed from 530.6 to 342.3 px. Additional dark-theme navigation spot checks were performed at 320, 390, 768 and 1440 px.
- **Owner and publication.** `tests/research_smoke.py` exercises fictional sign-in, old and new encrypted records, draft Apply and Cancel, simulated GitHub saving and restore, guest preview, redaction, saved and compared companies, the macro module, financial calculations, missing values and market quote handling. Checks include linked events, removal and cancellation, legacy comparisons, description-only sharing, frozen exports, malformed projections, share changes, missing prices and chart inspection.
- **Modules.** The isolated Swing browser flow passed, including saved candles, manual inputs, encrypted restore and guest preview. All 12 Node reader and Swing tests passed. The existing market-data and backup services were simulated for compatibility tests. The static Pages build completed in a temporary directory.
- **Additional local checks.** Eight Python publication tests, four published-price tests and three private quote tests passed. These use public or fictional inputs. No live account or exchange connection was used to verify credentials.
- **Review package.** Chromium opened the four before/after combinations, exercised the separate sample owner file and confirmed that all 15 images load for each device selector. The packaged sample is for demonstration only.

### Reproduce the checks

Run from a clean checkout. Use Node 24, Python with Playwright and Chromium on PATH. The Swing browser test expects `/usr/bin/chromium`. The QA runner maps it to its installed Chrome. The [tested workflow](https://github.com/Captainiq/Company_Analysis/blob/1adfa6536b9a310fe5c35a0d08e41827a041933c/.github/workflows/v7-layout-check.yml) documents runner-specific paths and timeouts. Run Python with assertions enabled.

```sh
python3 scripts/validate_public_data.py public-data.json
python3 tests/test_publication.py
python3 tests/test_public_prices.py
python3 tests/private_quotes.py
node --test tests/reader.test.mjs tests/swing.test.cjs
python3 tests/investor_v7.py
python3 tests/research_smoke.py
python3 tests/swing_browser.py
```

## Known limits and review decisions

- Headless Chrome at fixed sizes cannot establish behavior on every device, Safari, Firefox, screen reader, browser zoom level, font or future dataset. Check those on the intended devices before rollout. Automated checks cover the exercised screens and test records.
- Live NSE, BSE, private GitHub writes, external request delivery and other live integrations were not exercised. No active FYERS adapter was identified in this checkout. Verify any external adapter separately in its authorised environment. Public end-of-day data can lag. The offline preview deliberately displays its captured data.
- Previous review comparisons and valuation history stay private. Existing public copies must be replaced separately. A new Stage 06 description has no priority, due date or automatic achievement event. Use guidance for scheduled commitments and Stage 05 to record actual events.
- Automatic corporate-action adjustments cover recorded splits and bonuses only. Check the effective date and share basis. Other reorganisations require manual reconciliation. See [the data guide](v7-data.md).
- The public calendar can be empty for a company with no shared Stage 06 entries. Saved-only filtering uses the public reader's browser list. A month, quarter, financial year or event-based expectation is never presented as a confirmed calendar date.
- History increases encrypted file size. Monitor the existing 10 MiB backup limit. Export and independently verify a copy before making a large import. The application will not discard older research to shrink a vault.
- This review is a development build. No production deployment, owner-data migration or live price refresh was requested in the final verification step.

## Release after owner review

1. Obtain a release decision for a specific reviewed commit. Fetch current `main`. Record its SHA and the last successful Pages run as rollback references. Retain an encrypted private backup outside the checkout and the last compatible approved public JSON. Verify restore before any owner-side migration.
2. Compare the development branch against current `main`. Reconcile intervening code and data in a review branch, preserving newer research. Inspect the entire diff including asset paths, public validators and the deployment allowlist. Re-run all checks against the proposed merge.
3. If new public studies are intended, use **Preview public research**, inspect all disclosures and dates, and validate only the approved public export. Code deployment alone does not publish private research. Never stage a vault, private quote file, live token, QA gallery or working directory.
4. After approval, merge the reviewed change through the repository's normal process. A push to `main` triggers [VFTC Pages and end-of-day data](../.github/workflows/vftc-pages.yml). It validates the public copy, refreshes permitted end-of-day values in staging, validates again and builds the public assets. Check build and Pages deployment status.
5. In a clean guest session, check the homepage, a direct study link, the Watchlist, the calendar, navigation, a chart and disclosure text. Compare the approved rows and dates. Verify that private backups and bulk quotes are absent from the deployment artifact. Check authorised owner saving separately.

## Rollback

- If release checks fail before merge, leave the existing site in place. If a deployed release fails, retain the failing commit and run ID. Revert the release via a reviewed revert commit on top of the latest main. Preserve unrelated work. Do not force-push.
- Restore the matching previously approved public file when a previous reader or validator cannot understand newer extensions. Validate and rebuild the complete matching code and data pair. Confirm the replacement Pages deployment and rerun the clean guest checks. Scheduled price jobs also use the current main code.
- Keep private backups separate. A website rollback does not restore an encrypted vault. If the owner saved with v7, retain that newer copy. Before returning to an earlier writer, verify a compatible backup and reconcile intervening research with the owner. Never silently overwrite the newer copy.
