# v7 data inventory and migration

## Safe upgrade

1. Keep an independent, verified encrypted copy of the current owner library. Retain the last approved public JSON separately. Record which application commit can open each one.
2. Test the development build with the bundled fictional vault. For a real upgrade, use the trusted application origin and a copy of your encrypted backup. Verify company and module counts, a sparse older record, a calculated valuation, an existing order, the latest earnings and the saved original screening values before replacing your working copy.
3. Optional fields can be absent. There is no server migration, sample-data merge or historical backfill. Older values keep their original identifiers. New collections start empty. Missing values must stay blank or unknown. Populate dates and share adjustments from source documents only.
4. Apply a deliberate edit. Export a fresh encrypted backup and reopen it in an isolated session. Keep both versions until the round trip is verified. Older applications might drop new fields on save. Do not save a v7 vault through an older build.
5. Inspect each public disclosure setting. Generate a frozen preview from the eligible studies. Validate the downloaded public JSON before publishing. Existing exported copies are independent and must be replaced separately.

The private format remains `panapetty-vftc-encrypted-v1`. Decryption uses the existing authenticated vault flow. The public reader accepts earlier v1 snapshots and current `panapetty-vftc-public-v2` snapshots, including v2 without v7 extensions. A public file cannot substitute for a vault. There was no conversion of any user's private library for this release.

## Simplified forms and existing records

This update changes where records appear. It requires no field rename, bulk deletion or conversion. Open an old backup and verify quarterly earnings in Stage 01 and the written recovery assessment in Stage 07. Both use their original identifiers. Stage 06 requires a guidance availability decision and complete available statements. Stage 07 now uses the rerating requirement, alongside the quarterly earnings check. The combined seven-stage requirements stay the same.

Existing retired fields stay in the encrypted library. A confirmed **Remove** deletes the selected monitoring record, clears links on the other side and preserves the counterpart. No new archive entry is created. Cancel the confirmation to keep the record. Restore a separate backup to recover a removed record.

## Field map

The names below belong to a company in `stocks[]` unless an array is named. It covers additions and reused optional fields so that an existing installation can be audited. Some prior versions already provide a subset of these fields. See [the public schema](../scripts/public_research_schema.json) for the exact export allowlist.

### Screening, causes and valuation

- **01.** `signalDate` remains the last research update. `signalRsi`, `screeningDate`, `screeningPrice`, `screeningHigh`, `screeningCapCr` and `dailyValueMn` hold the original screening evidence. Current quote fields including `price` and `asOf` remain independent. Do not copy a current quote over an original screening price.
- **02.** Keep `reasonYesN` and `reasonNotesN` for selected reasons. The suffix is the existing reason index, 0–7, 9 or 10. `reasonYes10` and `reasonNotes10` are optional for a company-related issue. Evidence is exported only for Yes. The retired duplicate index 8 is not reassigned. The debt, governance and structural risk flags still apply.
- **Retired fields.** Private backups retain any existing `reasonDateN`, `reasonSourceN`, `sectorComparison`, `watchlistReason`, `complianceDelay`, `horizonN`, `reasonSeverityN`, `reasonDirectionN` and `commodities[]` data. The screening and decline views no longer display or edit them. The guest reader accepts previously published fields. New study exports omit these fields. Existing exported files are unaffected. The decline reason “Commodity cost impact” is independent of the retired price tracker.
- **03.** Keep `method`, `manualBase`, `bearValue`, `bullValue`, `valuationLevelRating` and the Scrap Math inputs. The retired review fields and prior values remain readable in existing files, including `modelDate`, `valuationDriver`, `sensitivity`, `valuationRevisionReason`, `valuationReviewDate` and `previousFairValue`. New valuations use `valuationQuote.confirmedOn` for the chart and share adjustments. This date is recorded on confirmation alongside the price and its own as-of date. Existing valuations keep their original model dates and reasons. `valuationHistory[]` keeps prior model inputs, `fairValue`, `previousFairValue`, `replacedOn` and any legacy `replacementReason`. A change in method, valuation date or scenario values requires confirmation if there is an earlier fair value. Missing prior values do not produce a synthetic revision.
- **04.** `kpis[]` keeps `name`, `period`, `unit`, `direction`, `notes` and `v0` through `v5`. Use `primary` (one `Yes`), `managementTarget`, `targetMin` and `targetMax`. Existing `targetPeriod` and `kpiSource` stay private. Preserve prior source, zero and sign verification flags. No new summary array is stored.

### Events, milestones and recovery

- **05.** The existing `catalysts[]` array contains **recorded events**. Legacy order, credit and promoter records in `monitors[]` are read alongside it. Retain existing event name, date, notes and category-specific fields. Schema additions, as applicable to each type, include `eventId`, `eventTitle`, `eventCategory`, `eventDate`, `orderDate`, `filingDate`, `eventSummary`, `financialImpact`, `eventImpact`, `materiality`, `thesisImpact`, `eventSource`, `relatedCatalystId`, `orderValue`, `executionYears` and `orderMargin`. Stock split and Bonus use `actionExDate`, `sharesBefore` and `sharesAfter`.
- **Event history.** New entries use `filingDate`. History displays the filing date first and falls back to the original date on older records without one. No date is copied into another field. Private records preserve legacy dates, classifications and catalyst links. New exports omit `materiality`, `thesisImpact` and `relatedCatalystId`. Existing availability settings still exclude unshared legacy records. New entries need no coverage settings.
- **07.** The existing manual thesis stays in `reratingCatalyst`. New descriptions use `thesisItems[].description` or `upcoming[].name`. Internal identifiers keep events linked.
- **07.** Legacy dates, priorities, sources, status, original expectations, results, `trackingHistory` and `trackingArchive` stay in private files. New guest exports include only open descriptions and necessary link identifiers when monitoring is shared. Retired keys in fixed-shape records have empty values. Previously shared schedules remain readable. A new description alone has no due date or completion status.
- **06.** Each `Management guidance` row in `monitors[]` uses `item`, `guidancePeriod` and `revisedGuidance`. The old targets, results, sources and notes remain in encrypted files. New exports include only the type and these three values.
- **01.** Quarterly earnings keep `lastQuarter`, `revenueYoY` and `operatingProfitYoY` alongside `operatingMargin`, `netProfitYoY`, `cashFlowDirection` and `debtMovement`.
- **07.** `stockCycle` retains `pricePhase`, `businessPhase`, `valuationView` and `macroImpact`. Legacy selections remain readable. `macroDrivers[]` contains `name`, `direction`, `expectedImpact`, `evidence` and `lastReviewed`.
- **07.** `finalRecovery` is manual. An explicit legacy heading in `recoveryAssessment` can supply the fallback. Price behaviour never confirms business recovery. Retained legacy fields include `originalThesis`, `thesisAssessment`, `thesisSupport`, `thesisContradictions`, `thesisInvalidation`, `thesisStatus`, `reviewDate` and `nextResultsDate`.

## Reviews and publication boundaries

- Existing `researchReviews[]` and `approvedReview` remain private. Prior `reviewComparison` payloads still pass through the legacy validator. The app no longer creates, displays or republishes review comparisons. Private valuation history remains independent.
- `shareStageDetails`, `shareMonitoring`, `shareSchedule` and the separate cycle inclusion control govern additional fields. Existing standard study fields, event categories and dates, the leading KPI selection and target bounds for range interpretation can appear in the base study. The raw private review list, valuation archive, edit history, vault and session credentials do not belong in the public JSON.

## Calculations and dates

- Fall = 100 × (screening price / high − 1). Implied change = 100 × (fair / close − 1). Margin of safety = 100 × (fair − close) / fair. Revision = 100 × (new / comparable prior − 1). A missing input or invalid denominator gives an unknown result. Margin changes use percentage points.
- Annual operating profit contribution = order value / execution years × margin / 100. Guidance delivery = 100 × achieved / eligible evaluated. Only elapsed periods with evaluated outcomes count. Partial, missed and delayed are evaluated outcomes. A future, unavailable, withdrawn or unevaluated commitment cannot inflate the rate. Numeric achievement against a positive target is distinct from the delivery rate.
- Keep dates as `YYYY-MM-DD`. Examples of approximate periods include `2027-06`, `Jun 2027`, `Q2 FY27`, `H2 FY27` and `FY27`. The Indian fiscal year ends in March. Boundaries support grouping and eligibility only. Never enter a guessed day to make a period appear on the exact-date grid.
- Keep original per-share values on the basis used on the relevant date. Enter the effective ex-date and positive total shares before and after each split or bonus, in the same units. A one-for-one bonus uses 1 and 2. A five-for-one split uses 1 and 5. Apply the product of before / after for ex-dates after the earlier date through the later date inclusive. A ₹500 prior price before the five-for-one split becomes ₹100 for comparison. A new ₹110 estimate is a 10% increase.
- The chart uses the latest model basis. Each revision row uses its own date basis. A historical close appears only when its date matches the applicable confirmation or legacy model date. Unknown action dates or ratios suppress affected comparisons. Unrecorded actions cannot be detected. Reconcile demergers, rights issues, capital returns and other complex changes independently before interpreting these figures.
