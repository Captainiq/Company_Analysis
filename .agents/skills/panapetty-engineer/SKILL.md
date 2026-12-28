---
name: panapetty-engineer
description: Safely inspect, maintain, and extend the Panapetty VFTC static web application. Use for architecture discovery, feature implementation, refactoring, code review, and GitHub pull requests.
---

# Panapetty Engineer

## Before coding
- Read root `AGENTS.md`, relevant source modules, tests, and deployment workflow.
- Confirm current default branch and open PRs. Work on a fresh feature branch from current `main`.
- Identify whether a change touches owner state, guest/public views, encrypted backup, publication, market data, or deployment.

## Architecture map
- `index.html`: entry point and script ordering.
- `assets/workspace.js`: owner/guest access, state, drafts, encrypted vault and persistence.
- `assets/stages7.js`: seven-stage research workflow.
- `assets/tracking7.js` and `assets/monitoring7.js`: catalysts, recovery tracking, events and management guidance.
- `assets/snapshot.js` and `assets/v7.js`: investor snapshot and views.
- `scripts/`: validation, build and market-data operations.
- `tests/`: Python, Node and browser regression coverage.

## Implementation rules
1. Trace data from input → state → persistence → rendering → export before editing.
2. Prefer a focused patch over broad rewrites; preserve existing public APIs and field names unless a migration is explicitly designed.
3. Keep guest views read-only and do not expose owner-only fields through DOM, network responses, exports, logs or errors.
4. Keep Pages output allowlisted. Do not copy the whole repository into the deployment folder.
5. Include test coverage and document manual verification still needed.
6. Do not claim tests passed unless they were actually run.
7. Open a PR; do not merge or deploy without explicit approval.

## Review checklist
- Does the feature work on mobile and desktop?
- Are loading, empty, invalid, and error states handled?
- Are dates, currencies, units and stale data labelled?
- Are permissions checked at the data boundary, not only by hiding controls?
- Is old research and backup compatibility preserved?
