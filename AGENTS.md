# Architecture rules
- Keep validation bars in a shared data module so Bay 02 and the Claims Ledger report identical progress values.
- Derive vault ledger records from EVIDENCE and manifest records from the installed Evidence Register; this preserves source statuses and links without inventing documents.
- Use a single page-owned Claims Ledger dialog for both entry points to avoid stacked dialogs and divergent filter state.
- Size the panorama with guaranteed horizontal overscan before computing travel so portrait source images still pan on wide screens.
- Keep ESA onboarding in a separate static guidance script that calls existing workbench functions; walkthrough changes must not alter signal processing or classification.
- Mount ambient controls once outside route views, create audio only on explicit Play, and reserve bottom scroll space; keep collapse state independent of playback and stack weather/audio without overlap so navigation and collapsing preserve playback.
- Share live St. Louis weather through one subscribed external store with a 20-minute refresh; clear failed responses instead of displaying fabricated or stale weather.
- Composite living weather as pointer-transparent layers over existing scene media; derive solar state from the Chicago clock and fetched sunrise/sunset, and pause canvases when hidden, offscreen, or reduced-motion is requested.
- Reframe the rotunda by its initial vertical camera position only; retain the original full-resolution asset, aspect ratio, and panorama travel.
- Own React route metadata in RouteSeo with a shared route catalog, and static app metadata in each HTML head; this prevents inherited titles and duplicate canonical tags while preserving static social fallbacks.
- Share static-app return navigation and focus styling through one stylesheet; keep each return strip in normal document flow to avoid covering app content.
- Let Radix manage dialog focus containment and Escape, restoring external openers through the shared focus-return hook; reopen the Vault context when returning from its Ledger entry point.
- Scope Claims Ledger print isolation to its dedicated print class; remove portal positioning and scrolling so every visible entry can paginate without printing the surrounding experience.

- Keep the full-resolution rotunda image eager/high-priority; defer app dependencies only with initialization ordered after their load, preserving media quality.
- Decide intro eligibility before rendering its video; returning and reduced-motion visits must not download a skipped flyby.
- Render forced-phase weather previews (clear-day/clear-night) without waiting for live weather; the stronger night grading (`living-preview-night` class) applies to any night+clear state, live or forced, via usesNightGrading.
- Preload the rotunda hero in index.html using its exact .asset.json URL (one preload only); throttle idle drift to ~10 Hz and coalesce drag moves per frame to keep INP low without visual change.
- Drive the rotunda's exterior city lights and night grade from pure clock functions (minutes, sunrise, sunset) in a lib module, with per-light on/off ranks in a data table; continuous functions give minute-scale fades and stay testable, and `?time=HH:MM` previews any moment.
