# ATT&CK Navigator: choose the layout and theme it opens with

> **Official ModJolt catalog mod.**

In [ATT&CK Navigator](https://github.com/mitre-attack/attack-navigator) **v5.3.2**, set the matrix layout (mini, side, flat, show IDs, show names) from the link or from config.json, and the starting theme from config.json.

![ATT&CK Navigator opening a demo layer in the flat layout with technique IDs and names, in the dark theme set by config.json](images/config-flat-ids-dark.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.3, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.3 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Not yet verified | Tried by the maintainers, not verified yet: its dependencies install in nav-app/; for someone else's code 0.4.0-rc.2 installs dependencies only at the app's top folder, in its two isolated steps, and no accepted install form reaches a second lock file in a subfolder (a cd, --prefix or workspace link is refused; build and checks run without network), so this needs a ModJolt change (backlog E60). |

Build notes: Node.js 22. Builds the app before its checks.

For Linux: paste this into Claude Code on a Linux machine. This mod is not yet verified on Linux; browser checks of someone else's mods are verified there only in the maintainers' virtual machines, never on real hardware. On a Mac it stops after your approval (see above).

```text
Give me mitre-attack/attack-navigator with this exact mod: https://github.com/modjolt/attack-navigator-start-view/tree/126427d95b21facfc9499618f195eb03f8fe1a12/start-view and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.3 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 0157dd5af28eb511f6777d3ef3fb35b0e6e86d9928a8ddb3c059999b18410053. Use a fresh copy of the ATT&CK Navigator version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `126427d95b21facfc9499618f195eb03f8fe1a12`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** Link fields after # such as layout=mini, showID=true and showName=false set the layer's layout options; layout_override in config.json applies to every layer opened, including new ones, and a link setting beats the config. A theme setting in config.json (light, dark, system) sets the starting theme; a saved choice still wins, and #theme= beats both. Checked offline in headless Chrome against the production build with made-up demo data: 13 scenarios fail on stock and pass with the mod; 9 stock views stay identical without the new settings. The app's Karma suite passes (318, with 3 new). It answers [attack-navigator#346](https://github.com/mitre-attack/attack-navigator/issues/346) and [#418](https://github.com/mitre-attack/attack-navigator/issues/418), following the override design a maintainer described in #346.

**[What it changes, its checks and evidence →](start-view/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/attack-navigator-start-view%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by MITRE or the ATT&CK Navigator project; the code change follows ATT&CK Navigator's Apache-2.0 licence ([UPSTREAM-LICENSE](start-view/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of ATT&CK Navigator, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
