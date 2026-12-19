# VS Code, showing whitespace in the selection and at line ends together

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by Microsoft or the VS Code project.

![VS Code editor with editor.renderWhitespace set to selectionAndTrailing: line 2 is selected and shows dots for each space inside it, while lines 1 and 3 show dots for their trailing spaces and line 6 an arrow for its trailing tab, with no selection there](images/whitespace-selection-trailing.png)

In [VS Code](https://github.com/microsoft/vscode) **1.151.0** `editor.renderWhitespace` can show whitespace in the selection, or trailing whitespace, but not both. One more value does both:

```json
"editor.renderWhitespace": "selectionAndTrailing"
```

[86 people asked for this](https://github.com/microsoft/vscode/issues/106697), in a request open since September 2020 (counted on 2026-12-20).

**Get it.** Code - OSS 1.151.0 with this mod, next to your VS Code (your settings and extensions are not touched). On Linux x64:

```bash
curl -fsSL https://github.com/modjolt/vscode-whitespace-selection-trailing/releases/download/v1/code-oss-whitespace-selection-trailing-linux-x64.tar.gz | tar xz && ./VSCode-linux-x64/code-oss
```

[All downloads](https://github.com/modjolt/vscode-whitespace-selection-trailing/releases/latest): Linux x64, macOS (Intel; on Apple silicon it runs through Rosetta 2) and Windows x64. It is Code - OSS, not Microsoft's build: no Microsoft branding, telemetry or extension marketplace.

**Asked for in** [vscode #106697](https://github.com/microsoft/vscode/issues/106697).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. Not tried on Linux yet.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me microsoft/vscode with this exact mod: https://github.com/modjolt/vscode-whitespace-selection-trailing/tree/d659d28d2f636c593305589f5f5ab8a1c7715ac9/whitespace-selection-trailing and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the VS Code version the mod names. VS Code needs Node.js 24.22.3 and pnpm (corepack enable) on PATH before the install. After the install and before the import, run pnpm run build-fast once in that copy: it builds plain VS Code with VS Code's own command, outside ModJolt's isolation, and without it the import fails, because a first build writes files the isolation refuses. Then set the build command with modjolt config build 'mkdir -p .build/bin && corepack enable --install-directory .build/bin pnpm && PATH="$PWD/.build/bin:$PATH" node build/next/build-fast.ts'. Ask me to approve in a terminal where node -v prints v24.22.3. If the approval says the build folder could not be brought up to date, run pnpm run build-fast once more, with that Node.js, before the import. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `d659d28d2f636c593305589f5f5ab8a1c7715ac9`.

## What it does and does not do

**The value.** With `"editor.renderWhitespace": "selectionAndTrailing"` the editor draws spaces and tabs inside the selection, as `selection` does, and the whitespace at the end of every line, as `trailing` does, at the same time. It is listed with the other values in the Settings editor, and takes effect at once, also in files that are already open.

**Both ways of drawing.** VS Code draws whitespace on a layer over the text by default, or inside the text with `"editor.experimentalWhitespaceRendering": "off"`. The value works with both.

**The other values** (`none`, `boundary`, `selection`, `trailing`, `all`) work as before.

**Limits.** As with `trailing`, whitespace at the end of a line that wraps is shown only on its last part. It is a change to the source, so it works in a VS Code you build yourself (Code - OSS), not in the one downloaded from Microsoft. Code - OSS does not come set up for Microsoft's extension marketplace.

**Without ModJolt.** It is an ordinary patch. With Node.js 24.22.3 and pnpm:

```bash
git clone --depth 1 -b 1.151.0 https://github.com/microsoft/vscode.git vscode-whitespace-app
cd vscode-whitespace-app
curl -fsSL https://raw.githubusercontent.com/modjolt/vscode-whitespace-selection-trailing/main/whitespace-selection-trailing/patch.diff | git apply
pnpm install --frozen-lockfile
pnpm run build-fast
./scripts/code.sh
```

**Tests.** The checks start VS Code's own server, open a file in Chrome with trailing spaces on line 1 and spaces inside line 2, and count the whitespace marks drawn on each line. With `selectionAndTrailing`, line 1 shows its 3 trailing spaces, and line 2 none until it is selected with the keyboard, then its 6 inner spaces. This is checked with whitespace drawn over the text and drawn inside it. Another check sets the value while the file is open and sees line 1's marks appear. A guard checks that `trailing` still draws only trailing whitespace, also with a selection. VS Code's type check and its linter (oxlint) pass, and the fourteen other VS Code mods' checks still pass with this one.

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-19, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-19. Code: VS Code 1.151.0, mod tree `d659d28d2f636c593305589f5f5ab8a1c7715ac9`. Evidence: `whitespace-selection-trailing/images/whitespace-selection-trailing.png` in that tree. Checks: `svg`, `dom`, `live` and `stock`. |
| Linux | The app can run on Linux. | Not recorded. |

Checked with Node.js 24. Node.js 24.22.3 and pnpm. VS Code is large: about 5 GB on disk, and about 5 minutes to install and build on the Mac it was tested on. The download at the top needs neither Node.js nor ModJolt.

## Licence

Independent mod, not endorsed by Microsoft or the VS Code project; the code change follows VS Code's MIT licence ([UPSTREAM-LICENSE](whitespace-selection-trailing/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
