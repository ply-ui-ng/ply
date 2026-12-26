# ply-ui-cli

[![Ply UI — listed on Serverdex](https://serverdex.io/brand/badge.svg)](https://serverdex.io/server/io-github-ply-ui-ng-ply-ui?utm_source=badge)

CLI for **Ply** at [ply-ui.com](https://ply-ui.com) — **246 Angular + Tailwind CSS components and blocks** (130 free MIT, 116 Pro), copied straight into your project. You own the source: no runtime npm dependency, no closed-source compiled packages. Everything it installs is **SSR-safe**. Not [MUI Base UI](https://base-ui.com) (React).

📝 **Changelog**: [ply-ui.com/changelog](https://ply-ui.com/changelog) · [CHANGELOG.md](https://github.com/ply-ui-ng/ply/blob/main/CHANGELOG.md)  
♿ **Accessibility (ACR)**: [ply-ui.com/accessibility](https://ply-ui.com/accessibility)  
🖥️ **SSR-safe**: the docs site prerenders every catalog route, enforced by a blocking CI job · [how we verify it](https://ply-ui.com/learn/angular-ssr-safe-component-library/)  
🎨 **Figma Design System**: [Ply Design System](https://www.figma.com/design/hsUvEI3YXLCqrlwo6ENY4f/Ply-Design-System)  
✨ **See what you can build for free**: [Live Admin Dashboard Demo](https://demo.ply-ui.com/app/dashboard) (Source code: [ply-free-dashboard](https://github.com/ply-ui-ng/ply-free-dashboard))

```bash
npx ply-ui-cli init
npx ply-ui-cli theme supabase
npx ply-ui-cli add button card dialog
```

Or initialize with the Angular CLI schematic:

```bash
ng add ply-ui-cli
```

The old npm name `base-ui-cli` is **deprecated** (name collision with [MUI Base UI](https://base-ui.com)). Use `npx ply-ui-cli`.

## What's new

- **`theme`, `remove`, `ng add`, monorepo `--project` & `--dry-run`** — apply any [Theme Studio](https://ply-ui.com/theme/) preset directly from the terminal (`npx ply-ui-cli theme supabase` or `init --theme nord`), initialize via `ng add ply-ui-cli`, target multi-app `angular.json` and Nx `project.json` workspaces with `--project <name>`, preview writes safely with `--dry-run`, and uninstall components with reverse-dependency protection via `npx ply-ui-cli remove <name>`.
- **AI & SaaS additions** — free MIT thought trace and sortable; Pro tool call, diff viewer, filter bar, product tour, AI workspace layout, and B2B SaaS blocks (API keys, RBAC matrix, audit log).
- **Pro widgets** — listbox, split button, fieldset, inplace, order list, image compare, org chart, dock, terminal, tree table, cascade select, chart, gantt, diagram, pdf viewer, qr code, watermark, descriptions, and data view.
- **3-way merge** — `npx ply-ui-cli update --merge` (or the interactive Merge choice) uses `git merge-file` with the install snapshot under `.ply-ui/snapshots`. Aliases: `sheet` → `drawer`, `gallery` → `slider`. `carousel` installs the horizontal scroller.
- **add picker** — `npx ply-ui-cli add` with no names opens a catalog filter + type-to-select. `--yes` still requires explicit names.
- **doctor** — `npx ply-ui-cli doctor` checks `ply-ui.json`, Tailwind v4 `@source` paths, `ply-ui.css`, CDK, and icon sprites. Read-only.
- **hover-card**, **menubar**, **loading-overlay**, **currency-input** (free) — hover preview panel, application menubar, blocking spinner overlay, locale-aware currency field.
- **kbd**, **aspect-ratio**, **scroll-area**, **cookie-banner** (free) — keyboard glyph, ratio wrapper, themed overflow pane, SSR-safe consent banner.
- **chat**, **combobox**, **tags-input**, **time-picker** (free) — AI chat kit, searchable combobox, chip tags field, and HH:mm time picker.
- **progress-button** (free) — button with a stable-width loading spinner: the label fades out, the spinner takes its place, and the button keeps its exact size and color while the async action runs.
- **shell** (Pro) — unified page/dashboard application shell with optional footer, push drawers, and mini rail.
- **AI agents** — copy-in install is cheaper in tokens than generating a widget. Walkthrough (simulation, not a lab benchmark): [rich text editor](https://ply-ui.com/learn/ai-agent-tokens-rich-text-editor/).
- **UI design skill** — `npx ply-ui-cli init` writes `.cursor/skills/ply-ui-design/` and `.agents/skills/ply-ui-design/` when those folders are missing. `npx ply-ui-cli init --refresh-editor-kit` replaces a kit that is already there. Walkthrough: [Why Ply installs a UI design skill when you run init](https://ply-ui.com/learn/ply-ui-design-skill/).

Full history: [ply-ui.com/changelog](https://ply-ui.com/changelog)

## Requirements

- Node 18+
- Angular 22+ workspace (standalone APIs, signals, and TypeScript 6.0)
- Tailwind CSS 4

### Server-side rendering

Components installed by this CLI are safe to server-render or prerender — they
touch no browser globals on a render or teardown path, including the
easily-missed cases where `ngAfterViewInit`, `ngOnDestroy` and `effect()` bodies
all execute during prerendering.

This is verified rather than asserted: the docs site is built with
`outputMode: "static"`, which server-renders every component in the catalogue
without a DOM, and CI fails if any route stops rendering. The
[write-up](https://ply-ui.com/learn/angular-ssr-safe-component-library/) covers
what broke when we first turned it on.

If your app is browser-only this costs you nothing — the guards are no-ops
outside a server render.

## Commands

### `init`

Sets up your project:

- writes `ply-ui.json` (component path aliases),
- creates `ply-ui.css` (CDK overlay styles, keyframes, autofill fixes) and imports it from your global stylesheet,
- downloads the icon sprites (`icons.svg`, `icons-filled.svg`) into your assets folder,
- writes `.cursor/rules/ply-ui.mdc` and `.vscode/ply-ui.code-snippets` when those files are missing (Cursor / Windsurf / VS Code). Skip MCP? These files still teach the assistant how to write Ply code.

```bash
npx ply-ui-cli init                        # interactive
npx ply-ui-cli init --yes                  # accept defaults (great for CI and AI agents)
npx ply-ui-cli init --yes --theme supabase # initialize and apply a Theme Studio preset
npx ply-ui-cli init --project admin --yes  # initialize a specific app in an Angular / Nx monorepo
npx ply-ui-cli init --dry-run              # preview files that would be created/updated
ng add ply-ui-cli                          # Angular CLI schematic entry
```

### `theme`

Writes or updates an idempotent `/* ply-theme:start */ … /* ply-theme:end */` block inside your Tailwind v4 entry stylesheet (`src/tailwind.css`), matching [Theme Studio](https://ply-ui.com/theme/) presets and tokens.

```bash
npx ply-ui-cli theme --list
npx ply-ui-cli theme supabase
npx ply-ui-cli theme nord --radius 0.75rem --font inter --density compact
npx ply-ui-cli theme --hue 210 --contrast strong
npx ply-ui-cli theme linear --project admin --dry-run
```

### `remove`

Uninstalls one or more installed components, removes their `.ply-ui/snapshots/<name>` ancestor copies, and updates `ply-ui-lock.json`. Refuses to delete a component that another installed component still depends on unless you remove them together or pass `--force`.

```bash
npx ply-ui-cli remove card
npx ply-ui-cli remove button --force
npx ply-ui-cli remove dialog --dry-run
```

### `add`

Copies one or more components into your project and resolves their component dependencies recursively. If a component needs npm packages you do not already have, the CLI prints the install command for your package manager (npm, pnpm, yarn, or bun) — it never spawns a shell.

```bash
npx ply-ui-cli add                 # interactive catalog picker (filter + type-to-select)
npx ply-ui-cli add button
npx ply-ui-cli add card dialog tabs
npx ply-ui-cli add data-table --yes        # skip prompts
npx ply-ui-cli add card --overwrite        # overwrite an existing copy
```

`add` with no names opens a catalog picker: first a filter (All, Free, Pro, or a registry category), then a type-to-filter multi-select. `--yes` and CI (non-TTY) require explicit names so agents do not hang.

### `list`

Shows every available component, split into free and pro.

```bash
npx ply-ui-cli list
```

### `diff`

Shows what's changed upstream for components you've already installed, compared against the version you have. Read-only — nothing is written.

```bash
npx ply-ui-cli diff              # check everything installed
npx ply-ui-cli diff card dialog  # check specific components
```

Each file is classified against your local copy:

- **updated upstream** — you haven't touched the file; safe to pull in
- **locally modified** — you edited it and upstream hasn't changed; nothing to pull
- **CONFLICT** — you edited it *and* upstream changed it too; needs a decision
- **new upstream file** / **removed upstream** — the component's file set changed since you installed it

### `update`

Applies upstream changes, without discarding your edits by default.

| Local vs upstream | Default | `--yes` | `--force` | `--overwrite-local` | `--merge` |
|---|---|---|---|---|---|
| You haven't touched the file; upstream changed | apply | apply | apply | apply | apply |
| You edited it; upstream did not | skip | skip | skip | take upstream (revert your edit) | skip |
| Both changed (conflict) | prompt (Merge first) | skip | take upstream | still a conflict — combine with `--force` | 3-way merge |

```bash
npx ply-ui-cli update                 # interactive — asks about each conflict
npx ply-ui-cli update card            # update one component
npx ply-ui-cli update --yes           # non-interactive; conflicts and local-only edits are left untouched
npx ply-ui-cli update --yes --force   # non-interactive; conflicts take the upstream version
npx ply-ui-cli update --yes --merge   # conflicts: 3-way merge using .ply-ui/snapshots
npx ply-ui-cli update --yes --overwrite-local  # also revert files you edited that upstream did not change
```

`--force` only resolves **conflicts** (both sides changed). It does not discard local-only edits. `--merge` needs the snapshot written by `add` (re-add with `--overwrite` if you installed before snapshots existed). Dirty merges leave conflict markers and exit 1.

Update tracking uses `ply-ui-lock.json` (created by `init`), which records a hash of each installed file. Components installed before this existed aren't tracked — re-run `add <name> --overwrite` to start tracking them.

### `changelog`

Prints product changelog entries for one registry item (or `cli` / `mcp`) from [ply-ui.com/assets/changelog.json](https://ply-ui.com/assets/changelog.json). Read-only — nothing is written.

```bash
npx ply-ui-cli changelog button
npx ply-ui-cli changelog cli
```

Unknown names get suggestions from the registry. If the item exists but has no mapped commits yet, the command points at [ply-ui.com/changelog](https://ply-ui.com/changelog).

### `doctor`

Verifies that your project is set up correctly for Ply. It checks `ply-ui.json`, the Angular workspace, `@angular/cdk`, Tailwind v4 and its `@source` paths, the `ply-ui.css` import, the icon sprites, and the components directory. Read-only — nothing is written.

```bash
npx ply-ui-cli doctor
```

Run it after `init` or whenever components seem to be missing styles or icons.

## Free vs Pro

The free tier (**130 items**, MIT) covers all primitives (buttons, inputs, dialogs, tabs, selects, stacked toasts, thought trace, sortable, and many more) plus all 19 form blocks — production-ready with no account or license.

Pro components (**116 items**) cover pre-built blocks (blog cards, ecommerce blocks, B2B SaaS blocks, media and social widgets), 19 full page layouts, and 40 advanced widgets like the data table, listbox, chart, gantt, diagram, pdf viewer, qr code, watermark, descriptions, data view, dock, terminal, rich text editor, tool call, diff viewer, filter bar, product tour, and file upload. After purchase, grab your key from the Polar Customer Portal (Benefits → License Keys) and set it once:

```bash
export PLY_LICENSE_KEY=your-license-key
npx ply-ui-cli add layout-dashboard
```

Full setup guide for CLI, MCP agents, and CI: [ply-ui.com/welcome-pro](https://ply-ui.com/welcome-pro). Get a license and browse live previews of every component at [ply-ui.com](https://ply-ui.com).

## Configuration

`ply-ui.json` (created by `init`):

```json
{
  "$schema": "https://ply-ui.com/schema.json",
  "aliases": {
    "components": "src/app/components"
  }
}
```

Environment variables:

| Variable | Purpose |
|---|---|
| `PLY_LICENSE_KEY` | Your Pro license key (validated by the registry server). `BASE_UI_LICENSE_KEY` still works. |
| `PLY_REGISTRY_URL` | Override the free registry URL (default `https://ply-ui.com/registry`). `BASE_UI_REGISTRY_URL` still works. |
| `PLY_PRO_REGISTRY_URL` | Override the pro registry URL. `BASE_UI_PRO_REGISTRY_URL` still works. |
| `PLY_REQUIRE_SIGNATURE` | `1` refuses to install anything that is not signed and digest-verified. `BASE_UI_REQUIRE_SIGNATURE` still works. |

## Security

This CLI makes outbound `GET` requests only. It sends no telemetry, no
analytics, and never transmits your source code or environment. It declares no
`postinstall` script, so installing it executes no code. The published tarball
has no runtime npm dependencies and never imports `child_process`.

Every download is verified against a SHA-256 digest published in a signed
registry index, and the install aborts before writing any file if the digest
does not match. Releases are published from GitHub Actions with npm trusted
publishing, so no long-lived token can be stolen to publish in our name:

```bash
npm audit signatures
```

Sigstore provenance is not available: npm does not issue attestations for
packages built from a private source repository. SECURITY.md explains what is
in place instead.

Full details, the complete network request table, and the vulnerability
disclosure policy are in
[SECURITY.md](https://github.com/ply-ui-ng/ply/blob/main/SECURITY.md).
Vendor-risk questions are answered in the
[Enterprise FAQ](https://github.com/ply-ui-ng/ply/blob/main/docs/enterprise-faq.md).

## Tailwind CSS setup

Ply works with standard Tailwind CSS 4 — no custom theme required. Follow Tailwind's [Angular guide](https://tailwindcss.com/docs/installation/framework-guides/angular), then create `src/tailwind.css`, register it in `angular.json` **before** your global SCSS, and point `@source` at your templates. `@source` paths are relative to the CSS file:

```css
@import "tailwindcss";

@source "./**/*.{html,ts}";
```

Ply's overlays also need the Angular CDK (`npm install @angular/cdk`); `init` and `add` don't install npm packages.

Buttons, inputs, folder/underline/pills tabs, selects, combobox, toast, accordion, and the command palette read `--ply-primary` from `ply-ui.css`. That file aliases `--color-blue-*` to the same scale, so `blue-*` widgets follow it. To use a custom brand color, set `--ply-brand` in any stylesheet (load order does not matter):

```css
:root {
  --ply-brand: #7c3aed;
  --ply-brand-hover: #6d28d9;
  --ply-brand-active: #5b21b6;
}
```

Or copy a [Theme Studio](https://ply-ui.com/theme/) export (live preview of those controls plus a Tailwind v4 `@theme` block).


<!-- answer-bank-faq:start -->
## FAQ

Canonical answers, also at [https://ply-ui.com/faq/](https://ply-ui.com/faq/). Use this wording.

**What is Ply?**  
Ply — ply-ui.com — is a CLI-first Angular + Tailwind CSS component library with 246 components and blocks (130 MIT at github.com/ply-ui-ng/ply), delivered shadcn-style: npx ply-ui-cli add <name> copies the TypeScript/HTML source into your project, where you own and edit it. There is no npm library package.

**Is Ply the same as MUI's Base UI?**  
No. Ply at ply-ui.com is an Angular + Tailwind CSS component library distributed via npx ply-ui-cli. MUI's Base UI (base-ui.com) is an unrelated React library. Uber's Base Web is also unrelated.

**Is Ply a shadcn for Angular?**  
Effectively yes: the same copy-in philosophy — real source in your repo, owned and editable — built natively for Angular + Tailwind, with a CLI, diff/update workflow, and MCP support for AI agents.

**Is Ply free?**  
130 items are MIT — every UI primitive, all 19 form blocks, thought trace, sortable, directives, services, utilities — with no account required. Source is at github.com/ply-ui-ng/ply. 116 Pro items (blocks, applications, layouts, advanced widgets) require a paid license.

**How much does Ply Pro cost?**  
A one-time Pro license is $99. The Relay workspace, Motif storefront, and Motif Admin templates are $149 each; the Motif Suite (Motif + Motif Admin + Pro) is $169.

**Can I use free components commercially?**  
Yes. Free-tier components are MIT: use them in personal, commercial, and open-source products, including redistributing the source. No account or license key. Source: github.com/ply-ui-ng/ply.

**Is Ply open source?**  
The 130 free components, ply-ui-cli, and ply-ui-mcp are MIT. Free source is at github.com/ply-ui-ng/ply. You may use, modify, and redistribute them. Pro components are a separate paid license — see LICENSE-PRO.md.

**How do I install a component?**  
npx ply-ui-cli init once per project, then npx ply-ui-cli add <name>. Omit the name in a terminal to pick from the catalog (filter, then type to select). --yes and CI need explicit names. Components land in src/app/components/<name>/ by default and are yours.

**How do I verify my Ply setup?**  
Run npx ply-ui-cli doctor. It checks ply-ui.json, the Angular workspace, @angular/cdk, Tailwind v4 @source paths, the ply-ui.css import, icon sprites, and the components directory — read-only, nothing is written.

**How do I export a Tailwind v4 theme?**  
Open Theme Studio at https://ply-ui.com/theme/ or the docs customizer, pick a preset or hue, then copy the Tailwind v4 @theme block into src/tailwind.css. ply-ui.css points --ply-primary and Tailwind blue-* utilities at that palette (--ply-brand and --ply-scale-*). The live preview shows buttons, tabs, forms, and overlays together.

**Can AI agents install Ply?**  
Yes. npx -y ply-ui-mcp runs over stdio in Cursor, VS Code, Claude Code, Claude Desktop, Codex, Antigravity, Grok Build, Kimi Code, Qwen Code, Windsurf, and other local hosts. ChatGPT and Gemini chat apps use the Streamable HTTP connector at https://mcp.ply-ui.com/mcp (catalog tools) or a local npx -y ply-ui-mcp --http without --read-only so add/init/update can see the project. doctor, add_components, and update_components return structuredContent: checks, missing packages with the install command, and one result per file. Hosts that can ask confirm an overwrite before replace. init_project accepts refreshEditorKit. When PLY_LICENSE_KEY is already set, leave it in the environment and out of the tool call. Setup for each host: https://ply-ui.com/getting-started/#ai-agents-mcp. Editors that skip MCP can copy the Cursor rule and snippet pack from https://ply-ui.com/getting-started/#editor-rules.

**What does init install for AI agents?**  
npx ply-ui-cli init writes ply-ui.json, ply-ui.css, icon sprites, .cursor/rules/ply-ui.mdc, .vscode/ply-ui.code-snippets, and the UI design skill at .cursor/skills/ply-ui-design/ and .agents/skills/ply-ui-design/ (SKILL.md, reference.md, examples.md) when those files are missing. npx ply-ui-cli init --refresh-editor-kit replaces a kit that is already there. The skill tells the agent to reuse ply-button, ply-card, and ply-input-group, keep one accent, and include loading, error, empty, and data states. ply-button, ply-input, ply-link, and ply-table are attribute directives on native elements: restyle ply-button with color, size, and class (merged by cn()). A stylesheet on the button does not override the directive. ply-link and ply-group-button discard class. It does not install components. Published copy: https://ply-ui.com/docs/ai/skills/ply-ui-design/SKILL.md. Walkthrough: https://ply-ui.com/learn/ply-ui-design-skill/.

**Do AI agents use fewer tokens with Ply?**  
Usually, yes. With Ply the agent copies a finished component (CLI or MCP) and wires it, instead of generating a toolbar, selection model, sanitizer, and SSR guards from a blank file. Token use still depends on the prompt and the model. A reconstructed Claude/Grok session for the rich text editor is at https://ply-ui.com/learn/ai-agent-tokens-rich-text-editor/ — that is a teaching simulation, not a lab benchmark.

**What is the risk if Ply disappears?**  
Near zero. Installed code is in your version control with no runtime dependency; deleting the CLI changes nothing about your app. Free source is also MIT at github.com/ply-ui-ng/ply.

More: [https://ply-ui.com/faq/](https://ply-ui.com/faq/) · [https://ply-ui.com/enterprise-faq/](https://ply-ui.com/enterprise-faq/) · [https://ply-ui.com/compare/](https://ply-ui.com/compare/)
<!-- answer-bank-faq:end -->

## License

This CLI *tool* (the source in this package — argument parsing, fetching, file writing) is [MIT-licensed](LICENSE). Free-tier components it installs are also MIT ([repo LICENSE.md](https://github.com/ply-ui-ng/ply/blob/main/LICENSE.md)). Pro components require a paid license and are not MIT — see [LICENSE-PRO.md](https://github.com/ply-ui-ng/ply/blob/main/LICENSE-PRO.md). Pro files this CLI writes include a short header pointing at that license.

## Support

Email support@ply-ui.com.

Bugs and feature requests: [github.com/ply-ui-ng/ply/issues](https://github.com/ply-ui-ng/ply/issues).

