# dsh-model-cascader

[![Registry Check](https://img.shields.io/github/actions/workflow/status/danniod/dsh-model-cascader/registry.yml?branch=main&label=Registry%20Check)](https://github.com/danniod/dsh-model-cascader/actions/workflows/registry.yml)
[![npm](https://img.shields.io/npm/v/dsh-model-cascader?label=npm)](https://www.npmjs.com/package/dsh-model-cascader)
[![License](https://img.shields.io/github/license/danniod/dsh-model-cascader?label=License)](./LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%5E0.4.0--rc.1-2563eb)](./package.json)

English | [简体中文](README.zh.md)

A cascading model selector for the DSH composer's model menu.

## Screenshots

![Cascading model selector](docs/images/dsh-model-selector-1.png)

![Switch back from the default panel](docs/images/dsh-model-selector-2.png)

![Cascading selector with the current model highlighted](docs/images/dsh-model-selector-3.png)

## Usage

Two entry points open the picker:

- **Composer chip** — click the model chip in the input box. The panel opens on the current provider and model and stays open until you dismiss it.
- **`/model` command** — run `/model`. The popup opens as the same two-pane cascade, sized to the width of the input box, and closes as soon as a model or effort level is picked.

Inside either picker:

1. Pick a provider on the left; the right pane lists that provider's models. The search box filters both panes by name or id, case-insensitively.
2. Click the **Providers**, **Model name** or **Rate** header to sort. Each cycles ascending → descending → default; provider order is independent of model order and is remembered across sessions.
3. **Composer panel only:** **single click** a model or effort level to apply it without closing; **double click** the same control to apply and close. Both can be changed in one visit.
4. **Keyboard:** **Tab** or **←/→** switches between the provider and model panes, **↑/↓** moves the highlighted row (wrapping at the ends), and **Enter** commits. The search box keeps focus while you navigate, so you can keep typing to filter. In the `/model` popup a committed pick closes the popup; in the composer panel it follows the single-click rule above.
5. **Escape** or an outside click dismisses the picker.

Other controls:

- The gear button opens DSH's Models settings.
- **Default panel** switches the composer to the shipped picker; the outlined **Cascading selector** row at the bottom of that picker switches back. Options contributed by other plugins to the shipped menu are folded under an **Other** row at the bottom of the cascading panel — click to expand them, then pick one to open its pane in a side popup beside the menu (in place when the window is too narrow). In native mode `/model` also uses the shipped flat list.
- The **Agent teamwork** switch at the bottom toggles teamwork for root sessions; its circled-i hint explains what it does, and turning it off asks for confirmation first.

## What it does

This client plugin **shadows** the shipped composer model seat (`conversation.input.model`) at priority `-1`. The chip in the input box opens our panel instead of the built-in flat list. It reproduces the seat's chrome — trigger chip, portaled menu, outside-click and Escape handling — but swaps the hard-coded list for a two-pane cascade.

- **Left pane** lists providers, **right pane** the selected provider's models. Both have a fixed height with independent scrollbars.
- On open, the right pane lands on the current session's provider and scrolls the current model into view.
- Search filters both panes by provider/model name and id, case-insensitively.
- Sort headers cycle **ascending → descending → default**. Model name, model rate and provider order are three independent sorts, persisted in `localStorage`.
- Model rows show the provider's own label slot (`conversation.input.model.label`) — rate hints, promo chips, load icons and other decorations registered by connection plugins — with the plugin's own rate column on the right.
- **Single click** commits a model or effort level and keeps the panel open; **double click** on the same control commits once and closes the panel. Failures keep the panel open and surface through the host toast.
- The effort level is a segmented capsule (single vertical rules between levels) in the footer, sharing a wrapping row with the current `provider / model` hint.
- **Free switching between panels** — a menu-icon "Default panel" button in the view bar steps aside to the shipped model selector; an outlined "Back to cascading selector" row is added to the bottom of the shipped panel's own menu to switch back. The choice is remembered in `localStorage` across sessions.
- **Gear button** dismisses the menu first, then opens the Models section of settings through the official `openSettings('models')` channel (captured from the `settings.notice` slot, with a shortcut fallback) — so the settings panel is never covered by the still-open menu.
- The **`/model` command popup** uses the same two-pane cascade: this plugin shadows the shipped `command-popup` overlay cell at priority `-1`, so invoking `/model` opens the provider/model boxes instead of the flat list (search, sorting and effort included). Other `popupSelect` commands keep the shipped flat-list shell, and the native display mode leaves `/model` on the shipped flat list too.
- An **agent-teamwork switch** sits below the panes — only on root sessions with the agent-team host unit mounted. Its explanation lives behind a circled-i hint (click to reveal; click again, Escape, or an outside press dismisses). Turning teamwork off in a session that has already used a model asks for inline confirmation first, with the action buttons right-aligned.

All model data and selection state ride shipped services — the shared per-session `ModelDirectory` (`ctx.modelDirectories.directoryFor`) and session projections — so the composer trigger, the session projection and this seat never disagree.

## Install

### From npm

In DSH, open **Plugins** → **Add plugin**, enter `dsh-model-cascader`, and confirm. Or install it through the CLI, which installs the package and adds it to the profile's `dsh.profile.bundles`:

```bash
dsh plugin --profile web add dsh-model-cascader
```

Replace `web` with your profile name (`desktop` for the desktop app; quit DSH before running the command on the desktop profile). Open a new session, or reload the page, to see the cascading panel.

### From a DSH profile

Edit `~/.dsh/profiles/<name>/package.json` and add the dependency and the bundle selection:

```json
{
  "dependencies": {
    "dsh-model-cascader": "^1.0.0"
  },
  "dsh": {
    "profile": {
      "bundles": ["@deepseek-ai/dsh-base", "@deepseek-ai/dsh-web-app", "dsh-model-cascader"]
    }
  }
}
```

Keep your existing bundles and add `dsh-model-cascader` to the array. Then install inside the profile directory and restart DSH:

```bash
cd ~/.dsh/profiles/<name>
pnpm install
# or: dsh plugin --profile <name> install
```

### From source

```bash
npm install          # install esbuild
npm run build        # src/ → client.js
```

Then add this directory as a plugin in DSH (**Plugins** → **Add plugin** → select the directory), or have an agent call `plugin_manager` with `install_bundle`.

## Development

```bash
npm run dev          # watch src/, rebuild client.js on change
npm run build:min    # minified artifact
npm test             # pure-function unit tests
```

`client.js` is the **build artifact** — do not edit it directly; sources live in `src/`. DSH's browser module system expects the artifact to call `window.__ModuleLoader__.load({ id, factory(require) { … } })`; `scripts/build-client.mjs` runs esbuild and wraps the bundle, keeping `react` and `react/jsx-runtime` external so the page supplies them.

After changing the artifact, reinstall the plugin (or restart DSH) to load the new version. To reload a running webview without a restart, focus its window and press Cmd+R.

## Where rates come from

DSH's model directory ships no price or rate data — only providers, model ids, names, descriptions and effort levels. Rates are therefore bundled by this plugin:

1. the `RATES` table in `src/rates.js` — edit it to match the routes you actually use;
2. a `2x` / `2.5×` / `x0.3` / `×1.5`-style hint parsed from the model name or id;
3. the same hint inside the row's badge, when the name and id carry none;
4. otherwise `1×`.

These are **relative** values, useful for sorting only; they are not billing facts.

## Publishing to npm

The package is publishable as `dsh-model-cascader` (`private` removed, `files` allow-listed, `repository`/`homepage`/`bugs` set, `prepack` rebuilds the artifact and `prepublishOnly` runs the tests). Publishing is automated by GitHub Actions using **npm Trusted Publishing (OIDC)** — no long-lived npm token is needed. The workflow (`.github/workflows/publish.yml`) requests `id-token: write`, uses Node 22 with npm 11.5.1+, and runs on push of a `v*` tag.

One-time setup on [npmjs.com](https://www.npmjs.com/), in the package's **Settings → Trusted publishing → Add trusted publisher** (GitHub Actions):

- **Organization or user:** `danniod`
- **Repository:** `dsh-model-cascader`
- **Workflow filename:** `publish.yml`
- **Environment name:** leave blank
- **Allowed actions:** enable `npm publish`

The workflow filename is case-sensitive and must include the `.yml` extension. A newly created trusted publisher must complete its first successful publish within 2 days or it expires (delete and re-add if that happens).

Then tag and push:

```bash
git tag v1.0.0
git push origin v1.0.0
```

`npm pack --dry-run` shows exactly what ships. Verify the tarball list contains `index.js`, `client.js`, `cordis.patch.yml`, `locale/*.json`, `icon.svg`, `README.md`, `README.zh.md` and `docs/` before publishing.

For details, see [npm's trusted publishing docs](https://docs.npmjs.com/trusted-publishers/).

## Layout

`src/`

| File | Role |
| --- | --- |
| `client.jsx` | Plugin entry: locale, display-mode store, seat mount/unmount, native return row, settings/Team channels |
| `OtherOptions.jsx` | Expandable "Other" section in the cascading panel for options from other plugins |
| `other-options.js` | Mirrors foreign options-slot entries and identifies their ids |
| `ModelSeat.jsx` | Trigger chip, portaled menu surface, model commit, switch-to-native button |
| `panel.jsx` | Two-pane cascade with search, sort headers, effort capsule and current-pair footer |
| `ModelLabel.jsx` | Renders the winning `conversation.input.model.label` slot occupant, with catalog fallback |
| `team.jsx` | Agent-teamwork switch with inline disable confirmation |
| `InfoTip.jsx` | Circled-i hint with click/Escape/outside dismissal |
| `GearOption.jsx` | Gear row that opens Models settings |
| `catalog.js` | Search filter, sorting and default-provider resolution (pure) |
| `effort.js` | Effort-level options |
| `rates.js` | Rate table and parser |
| `sort-state.js` | Sort-state persistence (`localStorage`) |
| `seat-css.js`, `styles.js` | Component styles using `--dsw-*` theme tokens |
| `locale.js`, `locale/*.json` | en/zh dictionaries |

`scripts/`

| File | Role |
| --- | --- |
| `build-client.mjs` | esbuild + ModuleLoader wrapper |
| `catalog.test.mjs` | Pure-function unit tests |
| `sort-state.test.mjs` | Sort persistence tests |
