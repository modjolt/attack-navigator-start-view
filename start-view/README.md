# mitre-attack/attack-navigator: Open ATT&CK Navigator in the layout and theme you choose, from the link or config.json

_In the author's words:_ Open Navigator in a chosen layout and theme (attack-navigator issue #346 'Control layout mode via URL parameter and/or default config': set layout options (show id, show name, mini, side, flat layout) from the URL, e.g. #layerURL=...&showName=false&showID=true or &layout=mini, or from a host-side config switch; and issue #418 'Configure starting theme': a config.json setting light, dark or system). Link settings and a config.json "layout_override" apply to every layer Navigator opens (new, default, from a link or a file); the link beats the config. "theme" in config.json, or #theme= in the link, sets the starting theme; a theme the person picked in the app still wins over the config. Without these settings Navigator behaves exactly as before.

## What it does

**Benefit:** if you host your own ATT&CK Navigator, you choose how it opens. A link can say which layout to use (`#layerURL=…&layout=mini`, `#layerURL=…&showID=true&showName=false`), and `config.json` can set it for everyone (`"layout_override"`), together with the starting theme (`"theme": "light"`, `"dark"` or `"system"`). Useful for iframes, wall screens and shared links where people should see IDs only, a mini matrix or a light page without clicking through layer settings.

- **Layout from the link** (issue #346): the fields of a layer file's `layout` object can be added to the URL fragment: `layout` (`side`, `flat`, `mini`), `showID`, `showName`, `aggregateFunction`, `showAggregateScores`, `countUnscored`, `expandedSubtechniques`. They replace those settings in every layer Navigator opens from that link, including the layers in `layerURL`.
- **Layout from config.json** (issue #346): `"layout_override": { "layout": "flat", "showID": true, "showName": false }` applies to every layer Navigator creates or opens: new layers, default layers, layers from a link and uploaded layer files. A setting in the link beats the same setting in the config; the config's other settings stay.
- This follows the "override" design a maintainer sketched in the issue: opened layers get the overridden fields, everything else in the layer file is kept, and people can still change the layout afterwards in Layer Controls. The suggested "allow changes to overridden fields" lock is not part of this mod.
- **Starting theme from config.json** (issue #418): `"theme": "light" | "dark" | "system"` (default `system`, as today), the setting a maintainer proposed in the issue. A theme the person picks in the app's theme menu still wins and is remembered, including "use system" when the config says light or dark.
- **Theme from the link:** `#theme=light` (or `dark`, `system`) wins over both, without saving anything for the person.
- Without these settings Navigator behaves exactly as v5.3.2. The new options are documented in the app's own README ("Setting the Layout and Theme").

Answers [mitre-attack/attack-navigator#346 "Control layout mode via URL parameter and/or default config"](https://github.com/mitre-attack/attack-navigator/issues/346) and [mitre-attack/attack-navigator#418 "Configure starting theme"](https://github.com/mitre-attack/attack-navigator/issues/418); both are read at the same place at start-up (config.json plus the URL fragment), so they are one mod.

![config.json "layout_override": flat with IDs and names, and "theme": "dark", on a light system (fake demo data)](images/config-flat-ids-dark.png)

![A link with #layerURL=…&showID=true&showName=false: the layer opens with IDs only, although the layer file says names](images/link-ids-only.png)

![A link with #layerURL=…&layout=mini](images/link-mini.png)

- **Verified on:** ATT&CK Navigator **v5.3.2** (commit `76bf61f12f68`, released 2026-04-21, the latest release), macOS (darwin-arm64), **Node 22.22.1**, Angular CLI production build. This changes your own copy of Navigator (the one you build or run with `ng serve`), not the public Navigator site.

**Checks** (headless Chrome against the production build, fully offline: the checks serve their own `config.json` and a small, obviously fake ATT&CK-style data set (3 demo tactics, 9 demo techniques `T9001`-`T9009`, 3 sub-techniques) and a demo layer; any request leaving the machine fails a check, except Navigator's own Material Symbols font stylesheet, which stock already asks for and which does not load offline):

- `layout-and-theme` (proof, fails without the mod): for a layer whose file says side layout with names, a link with `layout=mini` opens the mini matrix with no cell text; `showID=true&showName=false` shows only IDs in every technique cell; `layout=flat&showID=true` shows the flat matrix with ID and name; a flat-with-IDs layer opened with `showID=false` shows names only. `"layout_override"` in config.json applies to a default layer and to a new layer made with *Create New Layer* (real clicks); a link `layout=side` beats a config `flat` while the config's IDs-only stays. `"theme": "dark"` on a light system is dark, `"light"` on a dark system is light, a theme the person picked earlier still wins, picking "use system" in the theme menu (real clicks) is kept after a reload, and `#theme=` beats config and the saved choice. Theme is measured as the colour behind the matrix.
- `stock-unchanged` (guard): without the new settings, 9 views equal stock v5.3.2 (`checks/stock-view.json`, recorded from stock with `nav.mjs record`, recorded twice and byte-identical): layers whose files say side, flat-with-IDs and mini; a layer from a link, also with an existing feature switch (`legend=false`); system dark, and a saved light or dark choice; a new layer from *Create New Layer*. For each: matrix type, every technique cell's text, theme, the open tab, and for four of them the whole layer page's HTML (and the toolbar) minus Angular's per-build style attributes.
- The app's own tests (`modjolt test`): the full Karma suite passes on untouched v5.3.2 (315 tests) and with the mod (318: the mod adds 2 ConfigService tests and 1 LayoutOptions test). Prettier is clean on the touched files.

**Limits**

- Link settings come from the URL fragment, which Navigator already reads with a simple pattern: values are single words (`mini`, `true`), as in the examples.
- Overridden fields replace what a layer file says each time a layer is opened; the layer file itself is not changed until you save it again (then it carries the overridden layout).
- No lock on overridden fields: people can still change the layout in Layer Controls.
- Picking "use system" in the theme menu while config.json sets light or dark stores `system` in Navigator's existing theme cookie (`is_user_theme_dark`); without a configured theme the cookie works as before.
- Verified on **v5.3.2** only, with the checks' demo data, not with the full ATT&CK data set.
- In side layout with IDs only, the top technique cell sits partly under the technique-count row (as in the screenshot); this is Navigator's own styling for that combination and is not changed by the mod.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export start-view --url <its GitHub address, pinned to a commit>`)._

## What changes

- `README.md`
- `nav-app/src/app/app.component.ts`
- `nav-app/src/app/classes/layout-options.ts`
- `nav-app/src/app/classes/view-model.ts`
- `nav-app/src/app/services/config.service.spec.ts`
- `nav-app/src/app/services/config.service.ts`
- `nav-app/src/app/services/viewmodels.service.spec.ts`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/mitre-attack/attack-navigator.git |
| Base / mod version | v5.3.2 (`76bf61f12f68`) / mod `0f97693a5deb` |
| Last tested | VERIFIED on v5.3.2 · darwin-arm64 · Node 22.22.1 · 2026-12-12 (UTC) |
| Behavioral checks | `layout-and-theme` (fail without the mod, pass with it); guards: `stock-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12 (UTC): the full Karma suite (headless Chrome) passes on untouched v5.3.2 (315 tests) and with the mod (318 tests), no failures added |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep start-view as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update mitre-attack/attack-navigator or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- ATT&CK Navigator is made by The MITRE Corporation and the Navigator contributors (Apache-2.0). ATT&CK® is a registered trademark of The MITRE Corporation; the screenshots and checks use invented demo data, not ATT&CK content.
- The requests: #346 by thejjw (2021), with the "override" design from isaisabel in the thread; #418 by lilyjw (2022), with the `theme` setting (`light`, `dark`, `system`) proposed by clemiller. lilyjw's ATLAS Navigator fork forces a light theme in code (linked in #418); this mod makes it a setting. No upstream pull request exists for either issue.
- Upstream: [mitre-attack/attack-navigator](https://github.com/mitre-attack/attack-navigator.git), Apache-2.0; its licence: [UPSTREAM-LICENSE](UPSTREAM-LICENSE); its NOTICE: [UPSTREAM-NOTICE](UPSTREAM-NOTICE) ("Copyright 2025 The MITRE Corporation", with the ATT&CK Terms of Use). The code change is a modification of mitre-attack/attack-navigator and is shared under its licence; the modified files are listed under "What changes".
- This mod: ModJolt
- Independent mod, not endorsed by the mitre-attack/attack-navigator project or MITRE. Made with ModJolt (this line may be removed; licence notices stay).
