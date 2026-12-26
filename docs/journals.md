# Bundled city journals

The compendium is a closed reference copy of the city texts. The map does not open
it: since 0.31.0 the title on a card always opens the journal of the map in the world
(see `fillJournal` in `state.mjs`).

The existing root manifest already declares `city`, label
**Невервинтер** (folder **GEM · Maps**), type `JournalEntry`, at `packs/city-places-20261226b`.
Its collection ID is `gem-maps.city`. That declaration and the
existing journal/page identities are preserved. The new directory allows local
installation without rewriting the previous `packs/city-v17` database in place.

A second compendium, `gem-maps.baldurs-gate` (label **Врата Балдура**, same folder), is
built the same way from `data/baldurs-gate.json` into `packs/baldurs-gate-20261226b`. The
table `books` in `tools/build-pack.mjs` lists the cities; a new city needs a row there, a
pack in `module.json` and its data file in `tools/build.mjs`.

`gem-maps.everlund` (label **Эверлунд**) comes from `data/everlund.json` in
`packs/everlund-20261226b`. This city is shown in 1479 DR. A place with `authored: true`
belongs to the owner's own setting: it has no English name, article or sources, and the
builder refuses a card that mixes the two kinds.

`gem-maps.high-forest` (label **Высокий лес**) comes from `data/high-forest.json` in
`packs/high-forest-20261226b`: the High Forest and its neighbours in 1479 DR. It is a
`region` in `layers.mjs`, so lists speak of regions and settlements. Many of its places
have no wiki article; they name their book in `sources`, with a label and no `url`.
The book is written in Russian only (`languages` in `books`); `uk` holds the
name, and the Ukrainian interface shows the Russian text (`proseFor` in `records.mjs`).

## What players read

Since 0.42.0 every book keeps one split: `lore` and `services` tell only what is obvious or
commonly known, and the full text is `gm.description`, at the top of the GM notes, before
the history and the reconstruction. An opened page therefore shows players a short text.
Pages rewritten in a world keep their text.

## Folder in the world

`createMap` puts the journals of all maps into one folder, **GEM · Maps**. Its id is in the
hidden world setting `journalFolder`. Worlds of versions before 0.40.0 keep these journals
in the root; `collectJournals` moves them once. A GM who later deletes the folder or moves
a journal keeps that order.

## Sources and identity

`data/places.json` is the editable canonical source (101 locations, RU and UA).
`tools/build-pack.mjs` generates **Невервинтер · 1492 ЛД** and
**Невервінтер · 1492 ЛД**, with 101 text pages each. The lore supplements
append sixteen pages per language while preserving the original page identities
and order. Each location has a short summary in RU and UA.
The player-prose pass replaces editorial reconstruction blocks with two developed
paragraphs per location: an introduction and its history or character. Source
and related-location links appear in a footer at 80% of the body font size.
Development dates, instructions to the GM and source-research caveats are absent
from the rendered articles. Historical dates remain where they tell the story.
Unknown survival is not converted into an operating shop or restored building.
Editorial context and previous wording are retained outside the installable
module in [the editorial report](lore-player-prose-2026-11-15.md).
Journal IDs use SHA-256(language), and
page IDs use SHA-256(language/location ID), truncated to 16 hexadecimal
characters. Editing prose does not change identity. Preserve location IDs and
array order when editing. `@UUID` links already address the final collection,
journal and page IDs; the compiled database is compared to these canonical
rows on every verification.

Six uploaded animated pin images were copied byte-for-byte from
`worlds/koban/neverwinter-icons/` into `assets/journals/pins/`: castle, knowledge,
beached, mask, shard and chasm-rift. A verified independent snapshot of the
world settings supplied only the location/media associations; source settings
and files were not modified. `data/pin-media-provenance.json` records original
paths, sizes and SHA-256 hashes. The six `asset` fields in `data/places.json`
use portable module paths. Each corresponding text page embeds its GIF in both
languages (12 embedded references total), without changing page IDs or order.
The same assets are the atlas's default pin images, including for existing
location records without an image; an explicit empty image remains a removal.
All existing module assets, including the atlas maps, remain in the ZIP.

Version 0.18.0 also captures authored point coordinates/styles and ruler
calibration. `defaults.mjs` provides portable map defaults, while the map journal
of a world (0.22.0+, see `storage.mjs`) overrides them. Each compiled page carries its canonical location data
in `flags.gem-maps.location`; journal flags carry the map defaults.
This preserves authored map data in the compendium without a startup world
import. The successful authoring baseline is recorded separately in
`data/atlas-sync-baseline.json` and is excluded from the installable ZIP.

The repository has no separate exported journal dataset requiring a world or
another PC. This build does not discover or silently include campaign journals.
To add such content later, supply each journal's Foundry **Export Data JSON**
with `_id` and full `pages` (including each page's `_id`, `sort`, `type`, rich
text and type-specific fields), plus every referenced image/audio/video/PDF
file at its exact original path/case. Also export the target journals/pages of
world `@UUID` links, or identify links that must remain dependencies. If an
export is unavailable, use a stopped, disposable copy of the world's full
`data/journal/` database (including its WAL and MANIFEST files), world manifest,
and referenced media tree. Never read a running world's database in place.
An export import/mapping pipeline would need to preserve these IDs, copy files
under `assets/journals/`, and rewrite references before compiling; it is not
needed or claimed for the current generated city source.

## Reproducible build and verification

Use Node 24.x and the pinned lockfile:

```sh
npm ci --ignore-scripts
npm test
npm run build -- build/my-journal-build
npm run verify -- build/my-journal-build
npm run package
```

`build/my-journal-build` must be NEW. The existing LevelDB builder writes only
under `build/`; it never opens or rebuilds installed packs. `npm run package`
creates another new build and a local ZIP with the original manifest version,
without release URLs or a claimed tag commit. Its provenance records file
checksums. The GitHub release builder retains its existing tag/version and
publication rules and runs the same pack audit before producing release assets.

`tools/journal-audit.mjs` checks compiled journal/page relationships, page types,
all explicit `@UUID` links, page media fields, HTML media attributes, `srcset`,
CSS URLs and local media hyperlinks. Missing files, case mismatches, unsafe
paths, unbundled media and unresolved document dependencies fail verification.
Portable media paths must be `modules/gem-maps/assets/...`.
Verification opens a temporary copy of the built/archived database, not the
input database, and compares every row to the canonical source.

Ordinary external citation hyperlinks are preserved and reported separately.
There are 83 distinct citation URLs, including the linked Volo book PDF; that
PDF is an external bibliography link, not an embedded PDF page. Following these
citations requires Internet access and their continued availability is not
verified. Reading the bundled journals and following their 450 internal links
requires no external content or other module.

## Automated Foundry ZIP scenario

Use a licensed Foundry installation, its dnd5e system and Playwright 1.62.1.
For Foundry 14.371, use Node 24.22.3 or a later Node 24 patch release.

```sh
npm run test:foundry:journals -- build/local-<unique>/module.zip
```

The ZIP test uses Atlas's version matrix and the sibling GEM harness's browser
and login helpers. `GEM_PLAYWRIGHT_PATH`, `GEM_BROWSER_EXECUTABLE`, `GEM_FOUNDRY_APP`,
`GEM_DND5E_SYSTEM`, `GEM_FOUNDRY_LICENSE` and `GEM_TEST_PORT` override local defaults.
It extracts the validated ZIP into an owned temporary data directory, copies the
system without opening source packs (checking source/copy hashes), creates a new
empty world, and launches a separate localhost server. It enables the module,
compares every title/page ID/order/type/HTML against the source, resolves every
internal link, opens the pack and a journal through the Compendium sidebar, and
rechecks content and pack opening after reload. It asserts there are no imported
world journals. Media HTTP checks apply when the source includes media; the
current city sources include six distinct animated GIFs. The test also checks
image rendering in a journal sheet and all six atlas pins in an empty world,
plus inherited defaults and explicit image removal on existing records.
All source campaigns remain untouched.
The server stops and disposable world/system/module/license copies are removed
in cleanup. The report defaults to `tests/journals-latest.json` and screenshots
go to the adjacent `evidence/journals-latest/` directory. Set `ATLAS_JOURNAL_REPORT`
to an absolute filename to choose a different output location.

The existing `tests/access.mjs` and `tests/city.mjs` scenarios remain intact.

The isolated ZIP/journal suite uses `tests/environment.mjs`. Earlier dnd5e
6.1.0 and 6.0.6 runs are recorded in the [0.19.0 preflight](testing/0.19.0-2026-11-15/preflight.json).
