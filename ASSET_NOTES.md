# Asset and source notes

The original map files and their visible author notices are preserved:

- `assets/neverwinter.webp`: the existing base map of the project.
- `assets/evernight.jpg`: the user-supplied Evernight image, unchanged.
- `assets/parchment.png`: existing interface decoration.
- `assets/parchment-aged.png`: transparent alternate interface parchment,
  edited from the user-supplied `1qbemh1qbemh.jpg` on 2026-11-15 with the
  built-in image editor. The exterior white background was removed; the
  original parchment decoration remains available as the default design.
- `assets/under-neverwinter.webp`: the undercity, drawn by code for this module on
  the same 3200x2256 sheet as the city map, which shows through as a pale
  background. No caption is painted on it: names are map captions and markers.
- `assets/baldurs-gate.webp`: Baldur's Gate, drawn by code for this module
  (`tools/baldurs-gate/`). The outline of the city follows its published map; the
  houses and lanes are drawn at random. No caption is painted on it.
- `assets/everlund.webp`: Everlund, made in Inkarnate by the module's owner. The
  street and gate names of the original were removed; names are map captions.
- `assets/high-forest.webp`: the High Forest and its surroundings, drawn by code for this
  module. Rivers, roads and towns follow the published maps of the region; trees and
  hills are drawn at random. No caption is painted on it.
- `assets/journals/pins/*.gif`: six user-uploaded animated location images,
  copied unchanged from the koban world's `neverwinter-icons` folder. Included
  in both language journals and as the atlas's default location pin images.
  Original filenames and SHA-256 checksums are recorded in the repository's
  `data/pin-media-provenance.json`.

The lore consists of the project's brief RU/UA summaries with article links and
source dates retained in the generated journals. See [lore sources](https://github.com/aperol-spritz/gem-maps/blob/main/docs/content-1492.md).
Neither the build nor release automation changes source attribution or grants
redistribution rights. The uncertain sewer reference and local audit captures
are excluded from the installable package. Package registration/publication
remains a maintainer action.
