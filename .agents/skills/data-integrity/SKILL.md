---
name: data-integrity
description: Protect Panapetty VFTC research data, schemas, encrypted backup compatibility, import/export, publication snapshots, and migration correctness.
---

# Data Integrity

## Data classification
- Owner research and encrypted backups are private.
- Public snapshots are intentionally curated and must pass the repository's publication schema.
- Market data and public research have separate provenance and freshness requirements.
- Never copy owner backup content into logs, issues, PR descriptions, fixtures, or public artifacts.

## Backup rules
- Preserve the existing encrypted format and KDF parameters unless a reviewed migration explicitly changes them.
- Never assume two encrypted backups are equivalent because they share a format or encryption iteration count.
- Verify copies byte-for-byte when copying an encrypted backup; record hashes/metadata, not plaintext.
- Keep at least two independent recovery copies before migrations or deletion.
- Test restore with the owner's passphrase locally; never request or transmit the passphrase.
- Do not delete old copies or rewrite Git history until restore is verified and the owner approves.

## Schema and migration
1. Identify all readers, writers, validators and export consumers.
2. Make migrations additive where possible; preserve unknown/legacy fields.
3. Version schemas and make migration idempotent.
4. Test import → edit → export → import round trips.
5. Test malformed, truncated, older-version and partially populated inputs.
6. Validate public exports using `scripts/validate_public_data.py` and existing publication tests.

## Publication boundary
- Keep public exports explicit and minimal.
- Never publish raw owner backups or bulk private quotes.
- Test that owner-only fields do not appear in guest snapshots or Pages artifacts.
