# Panapetty v6.1 · Swing Trading

**Review build.** Swing Trading now opens a three-check watchlist. The checks update when you save the underlying research or return from a VFTC study. They have no order placement, broker connection or effect on the seven VFTC stages.

## Desktop and mobile previews

The companies and trade records shown below are fictional browser-test fixtures. They are excluded from the public data and the Pages build.

![Swing watchlist with searchable, sortable research rows](swing-desktop.png)

![Company detail with the three checks and their evidence](swing-checks.png)

| Mobile watchlist | Mobile company detail |
| --- | --- |
| ![Mobile results](swing-mobile.png) | ![Mobile evidence](swing-checks-mobile.png) |

## Using the three checks

Choose **Swing Trading → Add company** and link a VFTC profile. Open a company to review its figures. For a new Swing-only company, change **Company profile → Research purpose** to **Both** to add VFTC research. Membership changes retain earlier journal entries.

| Check | When it passes | Where to update it |
| --- | --- | --- |
| Daily swing low | The middle low is strictly below each neighbour in three consecutive completed daily sessions. A recorded break of the low prevents a match. | Use saved daily candles from paper or actual trade cycles, or select **Enter three lows**. |
| Leading KPI improved | The most recent quarter improved over the preceding quarter in the recorded direction. Lower costs can improve, as can a loss moving closer to zero. | **KPI Trends** opens Stage 04. **Choose KPI** pins a named indicator when several are available. |
| Undervalued | The positive dated close is strictly below the positive Stage 03 base fair value. | **Valuation** opens Stage 03. The separate manual Stage 07 valuation view remains unchanged. |

- **All 3 met** shows companies that passed all three checks. **Not all met** shows fully assessed companies with one or more failed checks. **Data pending** shows missing evidence. A count of three is a research filter, never a trade instruction.
- The latest valid set of daily lows wins. Saved candles take precedence for the same date. Weekly, unfinished, archived, historical and imported formations are excluded. A newer recorded session makes older lows pending. If the date advances by one calendar day, the editor carries forward two lows for review. After a longer gap, confirm all three trading dates and values. The browser cannot verify the exchange calendar, holidays or whether a session has ended. No service downloads daily lows.
- The automatic KPI follows the VFTC watchlist, which prefers a complete series. Use **Choose KPI** to keep the same indicator when the available series change. A missing, renamed or duplicate pinned KPI stays pending. Flat values do not count as improvement.
- Only the underlying data is saved. A manual replacement changes the three fallback lows, leaving the journal candles intact. **Clear manual lows** removes the fallback. **Cancel** discards edits.
- **Export CSV** downloads the three results for all Swing companies. **Settings & data** retains the separate journal, trades and performance exports. Treat CSV files as private, unencrypted data.

## Optional journal and history

Open **Journal & history** from the company detail to access the earlier workflow. Its settings and scores apply only to journal entries. You can use all three watchlist checks without filling in the journal.

1. **Screening** records the original observation. Confirm the eligible security and completed week, enter a dated cap, close and weekly RSI. Use **+ Reading** for later weeks. The original drives eligibility and historical breakdowns.
2. **Fundamentals** separates linked evidence from the seven assessments and five mandatory risk checks. Only an explicit assessment scores. Partial receives half credit. A confirmed risk blocks qualification. A blank answer stays pending. A live VFTC link returns to the same Swing cycle and stage.
3. **Swing Low** uses one daily or weekly formation per attempt. Confirm that all three bars are consecutive and complete. Candle 2 must have a strictly lower low than both neighbours. Add a new attempt to retain an earlier formation.
4. **Buying Momentum** uses Candle 3 direction, close above Candle 2 high, volume relative to the preceding 20 completed candles, and a later breakout above Candle 3. Exclude Candle 3 from the average. Enter the event's trading-session number, or the count elapsed without a breakout. Update it manually, excluding exchange holidays. An unresolved order of events is ambiguous.
5. **Trade & Exit** calculates a long-position plan. Enter a rupee buffer or a stop price. The position limit, risk budget and cash ceiling apply to active paper and actual trades within each journal. Enter the actual fill when closing, even across gaps. Add only slippage not already in that fill. An unknown order of target and stop stays out of resolved results.
6. **Performance** separates Backtest, Paper Trade and Actual Trade. Select a grouping and tap chart bars to inspect observations. Use **Settings & data** for private research, trade and grouped performance CSV files. CSV downloads are unencrypted.

## How to read journal results

- The 70 / 5 / 25 split is fixed. Fund values are 10, 15, 10, 10, 10, 5 and 10 points. Defaults for new cycles include RSI below 40, cap above ₹10,000 crore, relative volume of 1.5×, total score of 80, fundamental score of 50, five breakout sessions and a 2R plan. The score describes research evidence. It is not a win probability.
- A new cycle copies the current strategy settings. A trade freezes a separate snapshot of the entry, screen, evidence, score, checks, setup and settings. A subsequent exit and review are separate fields. A live position or recorded outcome retains its status after research changes.
- Historical mode excludes current VFTC evidence. Enter only signal-date evidence and confirm its basis. Missing evidence dates are flagged retrospective. Retrospective observations can be separated with **Evidence basis**. The browser cannot verify historical availability, splits, holidays, actual intraday order, fills or unreported costs.
- A, B and C test RSI below 40, 35 and 30 respectively. D adds a daily swing low to A. E adds relative volume of at least 1.5× to D. F uses RSI below 40, a complete fundamental assessment of at least 50 points, a confirmed low and all momentum checks. These are historical experiments. They have separate entry and exit observations for each strategy and exit model. They never place orders.
- Returns are net of charges and additional slippage. R uses initial monetary risk at entry. Win rate includes breakevens in resolved outcomes. Profit factor uses total positive net outcomes divided by absolute negative net outcomes. Undefined statistics display a dash. No portfolio drawdown or CAGR is inferred from trade records. Counts below 20 are marked exploratory as a display convention, not a statistical confidence test.

## Storage and publication

No database migration or separate account is needed. The only new optional private fields are `swing.manualLows` and `swing.leadingKpi`. Prior observation values remain in existing encrypted records for compatibility. The removed observation panel, editor and analysis have no role in the new checks.

Private JSON stays inside the current AES-GCM vault. The owner library retains stable IDs and uses optional researchPurpose, swingVersion 1, swingSettings and per-company swing.cycles. Existing owner backups without Swing fields load without creating any new research. The first Swing change takes an encrypted pre-change recovery copy in IndexedDB on that device. If storage is unavailable, save the requested encrypted recovery download before proceeding.

After Swing is enabled, changes queue encrypted local recovery and use the existing GitHub autosave when connected. The device copy holds no key or token. Keep an independent encrypted download and your credentials. Private GitHub autosave still has a 10 MiB limit. Device recovery can disappear if site data is cleared. A full import replaces the selected library after a summary and confirmation. The previous library has a separate encrypted recovery slot. In **Settings & data**, download a recovery file, then use **Import** while signed in with the matching credentials.

Standalone panapetty.manual.v1 and panapetty.swing.v2 JSON files merge as historical observations. Matching symbol/date pairs are skipped. Original percentage costs, observed fills and default 5% stop or 10% target arithmetic are retained. Missing trade sizes and dates are never invented. The legacy sample stays separate from position-based statistics.

**Preview public research** starts with Swing sharing off. A current VFTC study must be complete and selected if its profile belongs to both strategies. A Swing-only company can be included separately if it has an active paper or actual cycle and at least one assessed result. The new optional Swing section includes only company, ticker, sector and three frozen yes, no or pending results. A linked VFTC study still has its own reviewed public fields. The Swing section excludes raw daily lows, notes, KPI selections, trades and settings. Earlier public score snapshots remain readable. Anyone with the public URL can download exported information. Review the frozen preview before publishing.

## Review and release

- Run the Node tests with `node --test tests/swing.test.cjs tests/reader.test.mjs`. Run the existing publication, public price and private quote tests. The isolated Chromium journeys are in `tests/research_smoke.py` and `tests/swing_browser.py`. The latter accepts an optional SWING_PREVIEWS output directory. These are development checks. The browser application requires no local Python, broker API or paid service.
- Export an encrypted owner backup and keep it outside the public repository. Review the source diff and screenshots. Check an isolated restored copy before production use.
- After release approval, merge the reviewed branch into main, preserving any newer public snapshots. The existing VFTC Pages and end-of-day data workflow builds and deploys automatically. Confirm success in Actions and refresh after saving. Leave public-data.json alone unless a separate reviewed publication is intended.
- To roll back, revert the release commit and retain the v6 vault separately. Restore the pre-migration copy if an older client is required. Avoid writing v6 data with older clients.
