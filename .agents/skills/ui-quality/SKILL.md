---
name: ui-quality
description: Improve and test Panapetty VFTC responsive UI, accessibility, visual consistency, performance, and mobile research workflows without breaking existing behavior.
---

# UI Quality

## Design principles
- Mobile-first, especially narrow Android screens; keep primary actions reachable and stage navigation compact.
- Preserve the established Panapetty visual language and avoid unnecessary redesigns.
- Use clear hierarchy for company identity, valuation summary, KPI pulse, events and catalysts.
- Keep dense research details progressively disclosed rather than forcing wide tables onto mobile.
- Provide clear empty, loading, saved, stale-data, validation and failure states.

## Accessibility
- Use semantic buttons, labels, headings and landmarks.
- Preserve keyboard access and visible focus.
- Ensure text and controls have sufficient contrast and usable touch targets.
- Respect `prefers-reduced-motion`; do not rely on animation to communicate state.
- Give charts text summaries or accessible data tables.

## Regression workflow
- Test the main owner and guest journeys, including read-only behavior.
- Check stage navigation, watchlist sorting, snapshot rendering, import/export and offline behavior where relevant.
- Use existing Playwright/Chromium tests where available; do not replace them with screenshots alone.
- Test at phone and desktop widths and inspect browser console/network errors.
- Report device/browser coverage and any untested states.
