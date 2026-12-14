# Official Oratech public export guard (#7)

Base: public orawinch main effdab9763a49aa4408d5ba699d8795e2293549a. Stage scripts only; no base catalog copies or numeric deletion diff in this bundle.

1. Integrate catalog/consumer/seed fixes first. Copy sanitize_public_catalog.py to tools/ in the separate release checkout and test_sanitize_public_catalog.py to tests/ if retaining tests there.
2. Run python3 -B tools/sanitize_public_catalog.py --apply . *before* generating model/category SEO pages, then generate the pages from the sanitized sources.
3. Run python3 -B tools/sanitize_public_catalog.py --check . and python3 -B tests/test_sanitize_public_catalog.py. A nonzero release guard exit stops release.
4. Optionally run local frontend syntax/smoke checks. Verify the post-deployment static HTTP responses again through the official site. This is not a history/cache purge and does not modify Render or verify its own independent export. Do not distribute raw before/after patches.

The public export keeps names, specifications, media, options, safe sort metadata, and relative positions only when the previous ERP count broke an exact sort tie. No real amounts or sales counts are published by these transformed assets. Unpriced quote sentinel zero remains in the inquiry transport. Public JavaScript no longer downloads the potentially independent raw Render catalog on load failure or as a mirror/file default. Existing public settings for visibility/notices remain in use.
