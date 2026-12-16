# dsh-model-cascader

A cascading model selector for the DSH composer's model menu.

## What it does

This client plugin **shadows** the shipped composer model seat (`conversation.input.model`) at priority `-1`. The chip in the input box opens our panel instead of the built-in flat list. It reproduces the seat's chrome — trigger chip, portaled menu, outside-click and Escape handling — but swaps the hard-coded list for a two-pane cascade.

- **Left pane** lists providers, **right pane** the selected provider's models. Both have a fixed height with independent scrollbars.
- On open, the right pane lands on the current session's provider and scrolls the current model into view.
- Search filters both panes by provider/model name and id, case-insensitively.
- The right pane sorts by **name** or **rate**; the left pane keeps catalog order. The current selection is shown alongside.
- Clicking a model commits and closes the panel; failures keep the panel open and surface through the host toast.
- **Free switching between panels** — a "Default panel" button in the cascade view steps aside to the shipped model selector; an outlined "Back to cascading selector" row is added to the bottom of the shipped panel's own menu to switch back. The choice is remembered in `localStorage` across sessions.
- **Gear button** dismisses the menu first, then opens the Models section of settings through the official `openSettings('models')` channel (captured from the `settings.notice` slot, with a shortcut fallback) — so the settings panel is never covered by the still-open menu.
- An **agent-teamwork switch** sits below the panes — only on root sessions with the agent-team host unit mounted. Its explanation lives behind a circled-i hint (click to reveal; click again, Escape, or an outside press dismisses). Turning teamwork off in a session that has already used a model asks for inline confirmation first.

All model data and selection state ride shipped services — the shared per-session `ModelDirectory` (`ctx.modelDirectories.directoryFor`) and session projections — so the composer trigger, the session projection and this seat never disagree.

## Install

```bash
npm install          # install esbuild
npm run build        # src/ → client.js
```

Then add this directory as a plugin in DSH (**Plugins** → **Add plugin** → select the directory), or have an agent call `plugin_manager` with `install_bundle`. Open the model menu in a **new session** to see the cascading panel.

To install from npm once published: `npm install dsh-model-cascader` in your DSH profile, then add `dsh-model-cascader` to the profile's `dsh.profile.bundles`.

## Development

```bash
npm run dev          # watch src/, rebuild client.js on change
npm run build:min    # minified artifact
npm test             # pure-function unit tests
```

`client.js` is the **build artifact** — do not edit it directly; sources live in `src/`. DSH's browser module system expects the artifact to call `window.__ModuleLoader__.load({ id, factory(require) { … } })`; `scripts/build-client.mjs` runs esbuild and wraps the bundle, keeping `react` and `react/jsx-runtime` external so the page supplies them.

After changing the artifact, reinstall the plugin (or restart DSH) to load the new version. To reload a running webview without a restart, focus its window and press Cmd+R.

## Where rates come from

DSH's model directory ships no price or rate data — only providers, model ids, names, descriptions and reasoning levels. Rates are therefore bundled by this plugin:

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
git tag v0.1.1
git push origin v0.1.1
```

`npm pack --dry-run` shows exactly what ships. Verify the tarball list contains `index.js`, `client.js`, `cordis.patch.yml`, `locale/*.json`, `icon.svg`, `README.md` and `docs/` before publishing.

For details, see [npm's trusted publishing docs](https://docs.npmjs.com/trusted-publishers/).

## Layout

`src/`

| File | Role |
| --- | --- |
| `client.jsx` | Plugin entry: locale, display-mode store, seat mount/unmount, native return row, settings/Team channels |
| `ModelSeat.jsx` | Trigger chip, portaled menu surface, model commit, switch-to-native button |
| `panel.jsx` | Two-pane cascade with search, sort headers and reasoning footer |
| `team.jsx` | Agent-teamwork switch with inline disable confirmation |
| `InfoTip.jsx` | Circled-i hint with click/Escape/outside dismissal |
| `GearOption.jsx` | Gear row that opens Models settings |
| `catalog.js` | Search filter, sorting and default-provider resolution (pure) |
| `effort.js` | Reasoning-level options |
| `rates.js` | Rate table and parser |
| `seat-css.js`, `styles.js` | Component styles using `--dsw-*` theme tokens |
| `locale.js`, `locale/*.json` | en/zh dictionaries |

`scripts/`

| File | Role |
| --- | --- |
| `build-client.mjs` | esbuild + ModuleLoader wrapper |
| `catalog.test.mjs` | Pure-function unit tests |
