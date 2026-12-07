# Architecture rules
- Keep validation bars in a shared data module so Bay 02 and the Claims Ledger report identical progress values.
- Derive vault ledger records from EVIDENCE and manifest records from the installed Evidence Register; this preserves source statuses and links without inventing documents.
- Use a single page-owned Claims Ledger dialog for both entry points to avoid stacked dialogs and divergent filter state.
- Size the panorama with guaranteed horizontal overscan before computing travel so portrait source images still pan on wide screens.
- Keep ESA onboarding in a separate static guidance script that calls existing workbench functions; walkthrough changes must not alter signal processing or classification.
- Mount ambient controls once outside route views, create audio only on explicit Play, and reserve bottom scroll space; navigation must preserve playback without covering footer content.
- Share live St. Louis weather through one subscribed external store with a 20-minute refresh; clear failed responses instead of displaying fabricated or stale weather.
- Composite living weather as pointer-transparent layers over existing scene media; derive solar state from the Chicago clock and fetched sunrise/sunset, and pause canvases when hidden, offscreen, or reduced-motion is requested.
- Reframe the rotunda by its initial vertical camera position only; retain the original full-resolution asset, aspect ratio, and panorama travel.
