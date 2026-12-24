# Foundry 14.371 / dnd5e 6.1.2 compatibility

On 2026-12-14, Neverwinter Atlas 0.19.0 passed the full 80-check ZIP browser suite in a disposable world with Foundry 14.371, dnd5e 6.1.2, Node 24.22.3 and Playwright 1.62.1. All 41 portable tests passed. `npm run build`, `npm run verify` and `npm run package` passed.

The tested ZIP was `build/local-wPzj0T/module.zip`. The [browser report](foundry-report.json) records its SHA-256 and the observed checks. A subsequent ZIP in `build/local-Xbf8CF/` passed package and content verification. The two archives differ only in `docs/journals.md` and the generated file checksums in `release-provenance.json`.

The browser suite checked both compendium journals and all 132 pages, internal links and local GIFs, the map and bilingual location cards, player access and live revocation across independent clients, bulk marker permissions, and opening a dnd5e actor sheet from a movable map marker. It also checked the design menu and map-opening animation.

The first run timed out while waiting for an independent player's access setting. The focused panel run and the subsequent full suite both passed. The harness now includes the player's observed grants in a timeout report and stores fresh screenshots alongside run results. The module manifest records 14.371 as verified. No change to Atlas runtime behavior was required by the passing checks.

The suite used a copied system and a fresh, disposable world with Atlas enabled. Coverage of the new versions excludes campaign migration, interactions with other modules, and the separate `test:foundry:access` and `test:foundry:city` scenarios.

Upstream release notes: [Foundry 14.371](https://foundryvtt.com/releases/14.371), [dnd5e 6.1.2](https://github.com/foundryvtt/dnd5e/releases/tag/release-6.1.2).
