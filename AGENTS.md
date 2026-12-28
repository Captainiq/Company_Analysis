# Panapetty VFTC — Repository Engineering Rules

## Project context
Panapetty VFTC is a static HTML/CSS/JavaScript research workspace with Python and Node/browser validation. It is not a framework-based SPA. Read the current source before changing it; documentation can lag behind the implementation.

## Non-negotiable data safety
- Never add, print, decrypt, inspect plaintext from, or commit owner backups, tokens, passphrases, unpublished research, or personal secrets.
- `backup.json` is owner-only. It belongs in the private `Captainiq/Panapetty-Backups` repository or on the owner's device, never in this public application repository or Pages artifact.
- Keep a root `.gitignore` rule for owner backup files. Do not weaken the Pages workflow's explicit deployment allowlist or backup exclusion.
- Public `public-data.json` is a deliberate, schema-validated publication surface. Never copy private research into it without explicit owner publication.
- Preserve encrypted backup format compatibility. Do not change encryption, serialization, migration, or restore behavior without round-trip tests and a verified rollback path.
- Do not rotate, delete, overwrite, or rewrite backup history without explicit owner approval and a verified independent recovery copy.

## Architecture boundaries
- `index.html` is the static entry point; script load order matters.
- `assets/workspace.js` owns workspace state, permissions, drafts, and vault handling.
- `assets/stages7.js`, `tracking7.js`, and `monitoring7.js` implement research workflows.
- `assets/snapshot.js` and `v7.js` project investor-facing views.
- `scripts/` contains publication validation/build and market-data utilities.
- `.github/workflows/vftc-pages.yml` and `scripts/build_pages.py` define the public deployment boundary.
- Inspect callers, schema, tests, and deployment paths before changing shared data or UI behavior.

## Development workflow
1. Start from current `main`; use a dedicated feature branch. Do not reuse stale V7 branches.
2. Inspect the open PR list before touching overlapping files. Keep unrelated work separate.
3. Make the smallest coherent change. Do not reformat or rename unrelated modules.
4. Add or update tests for behavior changes. Run relevant Python, Node, and browser tests where the environment supports them.
5. Validate `public-data.json` with `scripts/validate_public_data.py` when publication schemas or exports change.
6. Review the diff for accidental private data, changed permissions, broken mobile layout, and deployment leakage.
7. Open a PR with scope, tests actually run, risks, and rollback notes. Never merge or deploy without owner approval.

## UI and accessibility
- Keep mobile-first layouts usable on narrow screens; preserve keyboard navigation, visible focus, semantic controls, and reduced-motion preferences.
- Avoid introducing dependencies or build systems without a clear need.
- Treat financial figures as research inputs, not personalized investment recommendations. Label units, dates, assumptions, and missing data clearly.
