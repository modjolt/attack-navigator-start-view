# ATT&CK Navigator: choose the layout and theme it opens with

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official ModJolt mod.** Not endorsed by MITRE or the ATT&CK Navigator project.

**Not a Mac install.** It has not been checked on Linux yet: its dependencies install in nav-app/; 0.4.0-rc.4 adds subfolder installs (`npm ci --prefix nav-app`), not yet re-verified for this mod.

![ATT&CK Navigator opening a demo layer in the flat layout with technique IDs and names, in the dark theme set by config.json](images/config-flat-ids-dark.png)

In [ATT&CK Navigator](https://github.com/mitre-attack/attack-navigator) **v5.3.2**, set the matrix layout (mini, side, flat, show IDs, show names) from the link or from config.json, and the starting theme from config.json.

## Install

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** On Linux, paste. It has not been checked there yet. On a Mac, this does not produce a running app.

```text
Give me mitre-attack/attack-navigator with this exact mod: https://github.com/modjolt/attack-navigator-start-view/tree/126427d95b21facfc9499618f195eb03f8fe1a12/start-view and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the attack-navigator version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `126427d95b21facfc9499618f195eb03f8fe1a12`.

## What it does and does not do

Link fields after # such as layout=mini, showID=true and showName=false set the layer's layout options; layout_override in config.json applies to every layer opened, including new ones, and a link setting beats the config. A theme setting in config.json (light, dark, system) sets the starting theme; a saved choice still wins, and #theme= beats both. Checked offline in headless Chrome against the production build with made-up demo data: 13 scenarios fail on stock and pass with the mod; 9 stock views stay identical without the new settings. The app's Karma suite passes (318, with 3 new). It answers [attack-navigator#346](https://github.com/mitre-attack/attack-navigator/issues/346) and [#418](https://github.com/mitre-attack/attack-navigator/issues/418), following the override design a maintainer described in #346.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Not supported. | Not recorded. Not run in the Mac Linux VM either. |
| Linux | The app can run on Linux. | Not recorded. Its dependencies install in nav-app/; 0.4.0-rc.4 adds subfolder installs (`npm ci --prefix nav-app`), not yet re-verified for this mod. |

Checked with Node.js 22. Builds the app before its checks.

## Licence

Independent mod, not endorsed by MITRE or the ATT&CK Navigator project; the code change follows ATT&CK Navigator's Apache-2.0 licence ([UPSTREAM-LICENSE](start-view/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
