# Panapetty VFTC 7.0 changes

This is the development review for the complete v7 series. Compare the [original application](https://github.com/Captainiq/Company_Analysis/tree/a621666628a5d29035e294b528bac9360157bd57) with the [development branch](https://github.com/Captainiq/Company_Analysis/tree/codex/v7-guidance-and-snapshot). The screening and decline simplification starts at `b97d030`.

## Guidance and Investment Snapshot

- Replaced the calendar and the separate publication settings dialog with direct navigation and per-preview sharing controls. Saved companies and Compare remain available.
- Added a skippable loading screen with reduced-motion support. The Watchlist drops the Next catalyst column.
- Added the latest dated close to Stage 01 alongside market cap. Both use the existing end-of-day refresh. Original screening values stay separate.
- Added an optional Company-related issue in Stage 02. Earlier studies retain their completion state.
- Stage 06 is Management Guidance. Its three fields are category, period and management statement.
- Rerating Thesis and Upcoming Catalysts now live in Stage 07. The snapshot links to both with matching numbered lists. Removed Investment Thesis and both What to Monitor Next panels from the interface.

## Stage 05 update

- Use one **+ Add event** action and select a category. Event impact, financial impact and source remain optional. The order and corporate action calculations remain available for the relevant categories.
- Removed Event date, Materiality, Thesis impact and Related catalyst ID from the form and event details. Older saved values stay in the encrypted library.
- Removed Event coverage. Empty categories no longer require individual decisions. An empty log or an incomplete new event keeps the stage incomplete.

## Simplified research update after v7.0

- Removed “What changed since last review” from Investment Snapshot and retired its review and sharing controls. Existing encrypted history is preserved.
- Moved Quarterly Earnings to Stage 01 and the written Recovery Assessment to Stage 07. Earnings still inform the recovery summary.
- Kept the Stage 02 reasons and evidence. Removed Assessment date and Source URL from each reason.
- Removed Valuation review from the Stage 03 method editor, Target period and Source from Stage 04 KPIs, and Filing details from Stage 05 event history.
- Reduced rerating and upcoming entries to Description. Old dated records retain their original fields.
- Replaced Archive record with confirmed Remove. A related event or catalyst stays in the library and is unlinked.

## Finding a company

- The homepage retains the brand mark, navy and mint palette and smaller BSE illustration. The shorter introduction leads directly into one company search, a recovery dashboard, recent updates, published studies and disclosures.
- The six dashboard tiles filter the research. A selected final status takes precedence. Without one, only recognised legacy headings can establish a status. Conditional prose and absent evidence remain unassessed.
- The Watchlist puts recovery, business phase, leading changes, valuation and the research date in one view. Readers can save, compare and switch research, valuation and stock-cycle views. The quick filters use research fields and dates. Owners retain completion tracking.
- Compact phone cards and a sticky Watchlist, Research, Macro and More bar replace wide research tables on small screens. More exposes additional tools for the current role. Company names and financial values can wrap. Numbers align on the right in desktop tables.

## Investment Snapshot

The former Company Overview starts with identity, last update, recovery and saving controls. A dated close, fair value and implied change lead into the investment assessment. The page limits reasons, catalysts and risks to short lists. Follow the stage links to review the source evidence. A six-quarter leading KPI chart, the illustrative cycle, upcoming checks and all seven stage links finish the study. Empty optional guest summaries are suppressed.

## Research workflow

| Stage | Changes |
| --- | --- |
| 01 · Screening | Separate original RSI, date, price, high and screening cap from subsequent closes and research dates. Show the percentage fall and daily traded value. Preserve manual entry outside screening conditions. Guest shares sit in Additional Details. |
| 02 · Why It Fell | Expand a selected reason to read the supporting evidence. Keep the three major risk checks and the commodity cost reason. |
| 03 · Valuation | Show Bear, Base and Bull scenarios against the same close. Keep the method manual, retain the rating and margin of safety, and collapse Scrap Math. Confirm a changed model to retain the previous valuation. |
| 04 · KPI Trends | Select a summary row to open one detailed six-quarter chart. Show available quarters, QoQ, YoY, preferred direction, management targets and notes. Choose one leading indicator for the snapshot. Unknown quarters stay empty. |
| 05 · Event Log | Keep completed developments in dated expandable records. Select a category and record filing details, impact and source. Preserve legacy order and rating records and annual order contribution calculations. |
| 06 · Management Guidance | Read or edit category, period and management statement. |
| 07 · Recovery Assessment | Keep the written recovery assessment and company macro evidence. Show major risk flags, KPIs, events, milestones, earnings and macro together. Record manual cycle and final recovery judgments separately. Edit rerating ideas and upcoming catalysts here. |

## Screening and decline simplification

- Removed sector comparisons and watchlist entry notes from Stage 01. The six original screening readings, screening checks and fall calculation remain.
- Removed the minor compliance field, the Nature, Severity and Direction fields, and the commodity price tracker from Stage 02. Each reason now uses a single expandable row.
- Investment Snapshot and Stage 07 share the major risk summary. The unresolved risk uses an explicit major risk flag or recorded contradictory thesis evidence. Hidden legacy classifications no longer influence this summary.
- Kept older research readable in encrypted backups and excluded retired fields from new public exports.

## Reviews and valuation history

- **Previous reviews.** Old backups and prior published comparisons remain loadable. No new comparison is generated.
- **Valuation history.** The private revision table includes date, previous and revised amounts, change and any previously recorded reason. A new estimate uses its confirmation date and never inherits an older reason. Two valid fair values enable the chart. The four series use the confirmed valuations and only matching dated closes. Stock splits and bonus issues can change the per-share basis. Unverified observations leave a gap or warning.
- **Consistency and safety.** Kept guest views read-only, synchronised the two public validators, added static build entries, strengthened mobile navigation and small-screen table layouts, and extended fictional test coverage. Added an offline gallery generator for comparing the builds without credentials.

## Sections consolidated or removed from display

| Earlier duplication | Current location |
| --- | --- |
| Explore Company Research and Find a Company | One homepage search |
| Repeated company titles and prominent guest completion totals | One snapshot header, guest recovery status and owner workflow progress |
| Margin of safety beside the three primary metrics | Detailed Stage 03 only |
| Full valuation blocks in the cycle and Stage 07 | Valuation figures come from Stage 03. Stage 07 retains manual valuation judgment. |
| Correction summary and repeated full recovery paragraphs | Stage 07 narrative and concise snapshot summary, with one final status in Stage 07 |
| Full rerating prose in several views | Stage 07 detail and a compact list in the snapshot |
| Repeated full cycle illustration | Investment Snapshot. Stage 07 edits the source selections. |
| Repeated company macro headings | Company macro context and drivers in Stage 07. The standalone Macro dashboard remains separate. |
| Duplicate indicator entry and calendar | Stage 04 supplies KPI summaries. Stage 07 supplies both catalyst lists. |

These changes affect presentation. Keep old private records and review optional sharing before any new public export. See [data migration](v7-data.md) and [verification](v7-release.md).
