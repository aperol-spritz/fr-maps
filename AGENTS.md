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

Since 0.22.0 a map is a world JournalEntry (`flags.gem-maps.map`), a location is
its page (`flags.gem-maps.point`, RU text in `text.content`, access in page
ownership) and GM notes are a separate closed page (`flags.gem-maps.notesFor`).
Only `storage.mjs` knows this layout: read through `mapState`, write through
`updateMap`, which saves the difference as one batch. Since 0.31.0 every map works
the same way: `fillJournal` gives each bundled place its page and notes page when
the GM opens the map, the card's title opens that page, and `journal-view.mjs`
draws notes, related places and the Ukrainian text on it. Notes of the module are
hashed in `text-history.json` like the open texts, so unedited ones follow an update. A page owner may write any
page flag, so everything read from pages passes `clean()` and every text is
sanitised by `rich-text.mjs`. The world setting `atlasState` is a read-only
leftover of older versions; never delete it. Foundry sends closed pages to every
client, so nothing here is a secret store.

Location texts live in `data/places.json`, in Russian and Ukrainian alike. Players read
only what is obvious or commonly known (the owner's rule for every map): `lore`, one to
three sentences, and `services`. `gm` holds what only the GM reads, as connected prose and never as
a list of excerpts: `description` (the full picture of the place in 1492 DR, without
hedging), `history` (canon, in order of events) and `reconstruction` (everything about 1492 that no source confirms, details of the
`description` included; shown under the heading "Реконструкция для 1492"). A new unconfirmed
detail in the description always gets a line there. Search the books and the web
for real information first; what is confirmed goes to `history`. Write a
reconstruction as plain statements under that heading: no remarks such as "invented for
this map", "sources do not say" or "according to the book"; the links below the
text are enough. No plot hooks: the owner did not ask for
them. Tell the owner about such choices. `secretAliases` are search
words for the GM only. After changing texts run `node tools/text-history.mjs`:
worlds use `data/text-history.json` to replace pages that still hold an earlier
module text and to keep texts rewritten by the GM. Rewrite in your own words;
do not copy passages from the books.

Every page links the first mention of each canon name to the Forgotten Realms Wiki
(the owner's rule); the notes link only what the text above them did not. `wiki.mjs`
holds the glossary, Russian and Ukrainian forms side by side, and `pageText` and
`guideText` apply it; never write links into the JSON. A new canon name in a text
needs a line in the glossary. The wiki refuses automated requests: confirm that an
article exists by a web search or an XML export of the owner, and point a name
without an article to the one that tells about it. Texts of a world get no links.

The undercity (0.25.0) is the layer `underground`: `data/underground.json` holds
its places, `assets/under-neverwinter.webp` its picture, drawn by
`tools/undercity/`. A card needs a basis in published lore, named in
`sources`; invented caves stay on the picture without a name. Never paint text on a map picture: areas are named by
`regionLabel`, spots by markers. Fog of war (`fog.mjs`) is a fixed bit grid in
the map flag; whatever the players' window draws or lists must respect
`playerFog`. A map without a saved choice is covered. Links to the wiki are for
the GM only: text shown to players passes `hideWiki` (`rich-text.mjs`).
`tests/access.mjs` and `tests/city.mjs` need a GEM build that no longer exists.

`layers.mjs` lists the cities and their layers; the window builds its city menu and
levers from it. Place ids are unique across all data files: those of Baldur's Gate
(`data/baldurs-gate.json`) start with `bg-`, those of Everlund (`data/everlund.json`)
with `ev-`, those of the High Forest (`data/high-forest.json`) with `hf-`. Each city has its own year (`cityYear`): Everlund and the High Forest are shown in 1479 DR,
and no text of theirs may mention a later event. Cards marked `authored` (Everlund and the High Forest) are the owner's own places and
decisions; do not "correct" them to canon. The texts of the High Forest
are Russian only, by the owner's wish. Names of streets, bridges, gates and road signs
without a card are in `captions.mjs`.

Read `docs/releases.md` before changing release automation. Preserve notes and
existing assets; never use clobber on release recovery. Do not publish a tag,
GitHub release or Foundry listing without explicit user authorization.

Current verified Atlas ZIP/journal baseline (2026-12-14): Foundry 14.371 / dnd5e
6.1.2 on Node 24.22.3. See `docs/testing/dnd5e-6.1.2-2026-12-14/README.md` for
evidence and scope. Sibling GEM has an independent baseline.

`tests/environment.mjs` also accepts dnd5e 6.1.0 and 6.0.6, which have historical
verification records. Use separate copied systems for compatibility runs.
