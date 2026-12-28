# Panapetty VFTC 7.0

Panapetty is a seven-stage workspace for studying Indian equities. Start with an Investment Snapshot to review valuation, business recovery, catalysts and risks. Open a stage to see the evidence. The app provides research tools and makes no trade recommendations.

**Release status** · Development review on [codex/v7-guidance-and-snapshot](https://github.com/Captainiq/Company_Analysis/tree/codex/v7-guidance-and-snapshot). Production release requires a separate review decision.

- [Changelog and consolidated sections](docs/v7-changelog.md)
- [Field inventory and data migration](docs/v7-data.md)
- [Test results, limitations, deployment and rollback](docs/v7-release.md)
- [Swing Trading reference](docs/swing.md)
- [Prior documentation, for historical reference](https://github.com/Captainiq/Company_Analysis/blob/a621666628a5d29035e294b528bac9360157bd57/README.md)

## Start a development preview

Download **Panapetty-v7-offline-review** from the matching [layout check run](https://github.com/Captainiq/Company_Analysis/actions/workflows/v7-layout-check.yml). Sign in to GitHub, extract the archive, then open `index.html` in Chrome. Use **Open v7.0** for published studies or **Sample guidance** and **Sample study** for fictional examples. This temporary artifact can be rebuilt using the [release instructions](docs/v7-release.md).

Use a clean checkout with Python 3.11 or newer. Run these commands from the repository root.

```sh
git switch codex/v7-guidance-and-snapshot
python3 scripts/validate_public_data.py public-data.json
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the development app](http://127.0.0.1:3000/), [Watchlist](http://127.0.0.1:3000/#watchlist), or [Macro](http://127.0.0.1:3000/#macro). Use only fictional encrypted files for owner tests. Serve a clean project directory, with no private files in its tree. The offline kit described in the release notes also works without a server.

## Reading a study

1. Search the homepage by company or ticker. Dashboard counts filter the published universe. On the Watchlist, switch between Research, Valuation and Stock cycle. Choose up to three studies for comparison.
2. Select **Save company** to remember a published study in this browser. Clearing browser storage clears the local list. Personal saves do not modify the study. Reader accounts and analytics are disconnected by default.
3. Start with the three dated valuation metrics in Investment Snapshot. Separate price action from earnings and recovery evidence. Review the primary KPI and open Stage 04 to change the active chart.
4. Compare **Rerating Thesis** and **Upcoming Catalysts** on the snapshot. Open either list in Stage 07. Management’s statements are in Stage 06.
5. On mobile, use Watchlist, Research, Macro and More. More includes available reader or owner tools. Swing Trading and Macroeconomic remain separate modules. The public request form sends company requests to a separate service. It cannot create research records.

## Owner workflow

Use a local encrypted file at [owner sign-in](http://127.0.0.1:3000/#owner) during development. Apply commits a draft to the working library. Cancel restores the previous record. In manual mode, export an encrypted backup and verify the file before closing. A guest export cannot restore the owner library.

The official Pages origin also supports a token scoped to the private backup repository. Grant only repository contents read and write, keep the token in the session, and wait for **Cloud saved**. Automatic saving uses the existing encrypted path. On a conflict, export current work, open the latest encrypted copy and reconcile manually. Keep independent tested backup copies. Never commit a vault, token, passphrase, exchange report or unpublished study to this repository.

The [private quotes workflow template](ops/panapetty-quotes.yml) belongs in the private backup repository. It is independent of research backups. The Pages workflow refreshes permitted published end-of-day values in its deployment copy. Confirm source dates and display rights before enabling additional instruments. The public bulk file stays paused.

## Review and share

- Type the quarter (for example Q2 FY27) in Stage 01. Enter the all-time high separately. Historical screeningHigh values are preserved as 52-week highs in the backup. In Stage 02, select the reasons for the decline and enter the supporting evidence. In Stage 03, confirm a revised valuation to preserve the prior model.
- In Stage 04, select a reporting quarter up to ten years ahead. Direction uses both QoQ and YoY with the preferred direction. Disagreement gives Mixed and a missing comparison gives Insufficient data. Existing targets remain in backups.
- In Stage 05, choose **+ Add event**. Enter a title, category, filing date and summary to complete a new entry. Choose **Major order wins** for the order contribution calculator. Credit ratings and promoter actions are also categories. Enter the ex-date and share counts before and after a split or bonus when applicable.
- In Stage 06, choose **Add guidance** and enter a category, period and management statement.
- In Stage 07, edit the macro driver as a text note. Legacy driver rows remain readable. Add rerating ideas and upcoming catalysts as descriptions. Enter the written recovery assessment and select the final status. The visible status falls back to an explicit assessment heading when no selection exists.
- Prior review comparisons remain private in old backups. The snapshot no longer shows a comparison or prompts for a new review.
- Guests can open the watchlist and Investment Snapshot. All seven research stages are owner-only. Older public files and Git history may still contain previously published research.
- **Export public snapshots** checks the current public file and downloads a replacement for complete, previously published companies matched by ticker and company name. A missing, ambiguous or ineligible study is omitted. Check the list before replacing the file. No upload is automatic.
- Exports refresh the snapshot summary, including the leading KPI, abbreviated notes, rerating catalysts and upcoming descriptions. They retain the previously shared cycle and macro series. Only use a snapshot-only file for the public site. Keep the encrypted backup separate.
- Run `python3 tests/snapshot_access.py` with Chromium and Playwright for the updated guest and owner flows.

## Repository map

The static entry point is `index.html`. Load order matters for the shared browser scripts. `assets/workspace.js` owns state, permissions, drafts and vault handling. `v7.js` and `snapshot.js` project the investor views. `stages7.js`, `tracking7.js` and `monitoring7.js` implement research stages. `reviews7.js` validates legacy reviews. `values7.js` displays valuation history. The public validator in `scripts/` and the browser schema must stay synchronized. Production hosting uses the explicit build allowlist in `scripts/build_pages.py` and the Pages workflow.

### Install Panapetty

Open the published homepage online. Choose **Install app** from the navigation menu on Android or desktop Chrome. On iPhone, use Safari → Share → Add to Home Screen and enable Open as Web App if offered.

After the first successful online load and service worker installation, reopen the homepage offline to read the last validated public watchlist and snapshots. The offline notice warns that prices may be stale. Reconnect and refresh for current data. Browser storage can be cleared or evicted. Clear site data to remove saved public copies.

The application cache excludes private backups, GitHub requests and market feeds. Owner cloud operations, publication checks, new prices, company requests and standalone research directory pages require connectivity. No background sync or push alerts are enabled.

The Pages build generates sw.js from pwa/worker.js with a versioned list of shell assets. Use HTTPS or localhost and run the normal Pages build before testing. Run python3 tests/pwa.py _site with Playwright and Chromium installed against the staged output. This uses an isolated browser profile and local server.
