# GEM — Maps

This directory is independent of sibling GEM. Package ID `gem-maps`,
title `GEM — Maps`; `module.json` is authoritative for compatibility.
Use Node 24.x and the pinned package-lock. Never rebuild or open installed packs
in place. `npm run build` writes only to a NEW directory under `build/`.

Run `npm test`, `npm run build` and `npm run verify` for release-tool changes.
Add behavioral release tests under `tests/node/` using disposable Git repositories
and mock HTTP services. No live GitHub/Foundry mutation during tests. Retain the
existing Foundry browser scenarios; do not substitute a manual installed-world
walkthrough for automated checks. Runtime changes require the appropriate
Foundry behavior tests in addition to portable checks.

The package ID lives only in `id.mjs` (and `module.json`). Before 0.21.0 it was
`neverwinter-atlas`; `migration.mjs` copies old settings, flags and client
preferences once and never edits the old records. Check it with
`node tests/migration.mjs <zip>` (synthetic data by default). Never commit data
copied from a real world. The module is a neutral map tool: Neverwinter is
content, so shared UI and descriptions must not assume that setting.
`tests/access.mjs` and `tests/city.mjs` need a GEM build that no longer exists.

Read `docs/releases.md` before changing release automation. Preserve notes and
existing assets; never use clobber on release recovery. Do not publish a tag,
GitHub release or Foundry listing without explicit user authorization.

Current verified Atlas ZIP/journal baseline (2026-12-14): Foundry 14.371 / dnd5e
6.1.2 on Node 24.22.3. See `docs/testing/dnd5e-6.1.2-2026-12-14/README.md` for
evidence and scope. Sibling GEM has an independent baseline.

`tests/environment.mjs` also accepts dnd5e 6.1.0 and 6.0.6, which have historical
verification records. Use separate copied systems for compatibility runs.
