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

- Record quarterly earnings in Stage 01. In Stage 02, select the reasons for the decline and enter the supporting evidence. In Stage 03, confirm a revised valuation to preserve the prior model.
- In Stage 04, keep the management target and KPI notes with the quarter values.
- In Stage 05, choose **+ Add event**. Enter a title, category, filing date and summary to complete a new entry. Choose **Major order wins** for the order contribution calculator. Credit ratings and promoter actions are also categories. Enter the ex-date and share counts before and after a split or bonus when applicable.
- In Stage 06, choose **Add guidance** and enter a category, period and management statement.
- In Stage 07, add rerating ideas and upcoming catalysts as descriptions. Enter the written recovery assessment and select the final status. The visible status falls back to an explicit assessment heading when no selection exists.
- Prior review comparisons remain private in old backups. The snapshot no longer shows a comparison or prompts for a new review.
- In **Preview public research**, choose complete studies. Check any optional details to share for this export. If a study depends on a private catalyst entry, explicitly include its monitoring details or leave the study private. Inspect the frozen guest copy before exporting.

## Repository map

The static entry point is `index.html`. Load order matters for the shared browser scripts. `assets/workspace.js` owns state, permissions, drafts and vault handling. `v7.js` and `snapshot.js` project the investor views. `stages7.js`, `tracking7.js` and `monitoring7.js` implement research stages. `reviews7.js` validates legacy reviews. `values7.js` displays valuation history. The public validator in `scripts/` and the browser schema must stay synchronized. Production hosting uses the explicit build allowlist in `scripts/build_pages.py` and the Pages workflow.
