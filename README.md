# Panapetty VFTC 7.0

Panapetty is a seven-stage workspace for studying Indian equities. Start with an Investment Snapshot to review valuation, business recovery, catalysts and risks. Open a stage to see the evidence. The app provides research tools and makes no trade recommendations.

**Release status** · Development review on [codex/panapetty-v7.0](https://github.com/Captainiq/Company_Analysis/tree/codex/panapetty-v7.0). Production release requires a separate review decision.

- [Changelog and consolidated sections](docs/v7-changelog.md)
- [Field inventory and data migration](docs/v7-data.md)
- [Test results, limitations, deployment and rollback](docs/v7-release.md)
- [Swing Trading reference](docs/swing.md)
- [Prior documentation, for historical reference](https://github.com/Captainiq/Company_Analysis/blob/a621666628a5d29035e294b528bac9360157bd57/README.md)

## Start a development preview

[Download the offline v7 preview and 30 screenshots](https://github.com/Captainiq/Company_Analysis/actions/runs/50991042831/artifacts/17518148610). Sign in to GitHub, extract the archive, then open `index.html` in Chrome. Use **Open v7.0** for published studies or **Sample calendar** and **Sample comparison** for fictional examples. This temporary artifact can be rebuilt using the [release instructions](docs/v7-release.md).

Use a clean checkout with Python 3.11 or newer. Run these commands from the repository root.

```sh
git switch codex/panapetty-v7.0
python3 scripts/validate_public_data.py public-data.json
python3 -m http.server 3000 --bind 127.0.0.1
```

Open [the development app](http://127.0.0.1:3000/), [Watchlist](http://127.0.0.1:3000/#watchlist), [Catalyst Calendar](http://127.0.0.1:3000/#calendar) or [Macro](http://127.0.0.1:3000/#macro). Use only fictional encrypted files for owner tests. Serve a clean project directory, with no private files in its tree. The offline kit described in the release notes also works without a server.

## Reading a study

1. Search the homepage by company or ticker. Dashboard counts filter the published universe. On the Watchlist, switch between Research, Valuation and Stock cycle. Choose up to three studies for comparison.
2. Select **Save company** to remember a published study in this browser. Clearing browser storage clears the local list. Personal saves do not modify the study. Reader accounts and analytics are disconnected by default.
3. Start with the three dated valuation metrics in Investment Snapshot. Separate price action from earnings and recovery evidence. Review the primary KPI and open Stage 04 to change the active chart.
4. Open **Catalyst Calendar** from the homepage or workspace menu. Choose Agenda or Calendar. Check exact dates on the grid and approximate periods below. Select an entry to open its Stage 06 source.
5. On mobile, use Watchlist, Research, Macro and More. More includes the calendar and available reader or owner tools. Swing Trading and Macroeconomic remain separate modules. The public request form sends company requests to a separate service. It cannot create research records.

## Owner workflow

Use a local encrypted file at [owner sign-in](http://127.0.0.1:3000/#owner) during development. Apply commits a draft to the working library. Cancel restores the previous record. In manual mode, export an encrypted backup and verify the file before closing. A guest export cannot restore the owner library.

The official Pages origin also supports a token scoped to the private backup repository. Grant only repository contents read and write, keep the token in the session, and wait for **Cloud saved**. Automatic saving uses the existing encrypted path. On a conflict, export current work, open the latest encrypted copy and reconcile manually. Keep independent tested backup copies. Never commit a vault, token, passphrase, exchange report or unpublished study to this repository.

The [private quotes workflow template](ops/panapetty-quotes.yml) belongs in the private backup repository. It is independent of research backups. The Pages workflow refreshes permitted published end-of-day values in its deployment copy. Confirm source dates and display rights before enabling additional instruments. The public bulk file stays paused.

## Review and share

- In Stage 03, confirm a revised valuation to preserve the prior model. Use a recorded closing date matching the valuation date to include a close in the private chart.
- In Stage 05, record the actual ex-date and share counts before and after a split or bonus. In Stage 06, setting a milestone to Achieved on Apply links a single event.
- In Stage 07, review the evidence and select the final recovery status yourself. The visible status falls back to an explicit legacy assessment heading when no selection exists.
- In Investment Snapshot, choose **Confirm research review**. The first confirmation establishes a baseline. Further confirmations compare the two latest records. **Choose public changes** includes both sides of each selected row. A new confirmation resets approval.
- Use **Review & sources** for optional stage details and schedule sharing. Use **Preview public research** to choose eligible studies and cycle sharing, inspect the frozen guest experience, then download the approved public JSON. Exporting a preview does not deploy a website.

## Repository map

The static entry point is `index.html`. Load order matters for the shared browser scripts. `assets/workspace.js` owns state, permissions, drafts and vault handling. `v7.js` and `snapshot.js` project the investor views. `stages7.js`, `tracking7.js` and `monitoring7.js` implement research stages. `reviews7.js`, `values7.js` and `calendar7.js` add history and portfolio-wide scheduling. The public validator in `scripts/` and the browser schema must stay synchronized. Production hosting uses the explicit build allowlist in `scripts/build_pages.py` and the Pages workflow.
