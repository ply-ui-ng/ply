# ply-ui-mcp

[![Ply UI — listed on Serverdex](https://serverdex.io/brand/badge.svg)](https://serverdex.io/server/io-github-ply-ui-ng-ply-ui?utm_source=badge)

MCP server for **Ply** at [ply-ui.com](https://ply-ui.com) — **246 components and blocks** (130 free MIT, 116 Pro). Coding agents can list, search, and install copy-in Angular + Tailwind components through typed tools.

This is **not** [MUI Base UI](https://base-ui.com) (React). The npm name `base-ui-mcp` is a different, unrelated package.

The CLI remains the installer: `npx ply-ui-cli`. This server wraps that CLI and the public registry.

The old npm name `base-ui-ng-mcp` is **deprecated** (name collision with [MUI Base UI](https://base-ui.com)). Use `npx -y ply-ui-mcp`.

Docs: [Getting started — AI agents](https://ply-ui.com/getting-started/#ai-agents-mcp) · [Glama listing](https://glama.ai/mcp/servers/ply-ui-ng/ply) · [Serverdex](https://serverdex.io/server/io-github-ply-ui-ng-ply-ui) · [token walkthrough](https://ply-ui.com/learn/ai-agent-tokens-rich-text-editor/) · [design skill on init](https://ply-ui.com/learn/ply-ui-design-skill/)

Recent additions in the catalog: free MIT thought trace and sortable; Pro listbox, split button, fieldset, inplace, order list, image compare, org chart, dock, terminal, tree table, cascade select, chart, gantt, diagram, pdf viewer, qr code, watermark, descriptions, data view, tool call, diff viewer, filter bar, product tour, AI workspace, and B2B SaaS blocks.

## Setup (stdio)

Cursor, Windsurf, Claude Desktop, Antigravity, and most other local hosts read this `mcpServers` block:

```json
{
  "mcpServers": {
    "ply": {
      "command": "npx",
      "args": ["-y", "ply-ui-mcp"],
      "env": {
        "PLY_CWD": "${workspaceFolder}"
      }
    }
  }
}
```

VS Code uses `servers` instead of `mcpServers` and needs a `type`. It starts the server in the workspace folder, so `PLY_CWD` is optional:

```json
{
  "servers": {
    "ply": {
      "type": "stdio",
      "command": "npx",
      "args": ["-y", "ply-ui-mcp"]
    }
  }
}
```

| Client | Setup |
|--------|-------|
| **Cursor** | `.cursor/mcp.json` or `~/.cursor/mcp.json` |
| **VS Code / Copilot** | `.vscode/mcp.json` (the `servers` block above) |
| **Claude Code** | `claude mcp add --transport stdio ply -- npx -y ply-ui-mcp` |
| **Codex** | `codex mcp add ply -- npx -y ply-ui-mcp` |
| **Antigravity** (replaces Gemini CLI) | `.agents/mcp_config.json` in the app, or `~/.gemini/config/mcp_config.json` |
| **Grok Build** | `grok mcp add ply -- npx -y ply-ui-mcp` (also reads `.cursor/mcp.json` and `.mcp.json`) |
| **Kimi Code CLI** | `kimi mcp add --transport stdio ply -- npx -y ply-ui-mcp` |
| **Qwen Code** | `qwen mcp add ply npx -y ply-ui-mcp` |
| **Windsurf** | `~/.codeium/windsurf/mcp_config.json` |
| **Claude Desktop** | `claude_desktop_config.json` |

Set `PLY_CWD` to the **app root** (the folder with `ply-ui.json`), not this library’s repo. `${workspaceFolder}` works in Cursor and VS Code; Windsurf and Claude Desktop need an absolute path. Terminal agents (Claude Code, Codex, Grok Build, Kimi, Qwen) start the server in the folder you run them in, so run them from the app root. For `add` / `init` / `update` / `doctor` / `diff`, run `npx ply-ui-cli init --yes` in that app first.

### Using a Ply Pro license key

Never commit your license key to a git-tracked `.cursor/mcp.json` or `.agents/mcp_config.json`. Add `PLY_LICENSE_KEY` inside your **user-level** MCP config (e.g. `~/.cursor/mcp.json`, `~/.gemini/config/mcp_config.json`, or `claude mcp add -e PLY_LICENSE_KEY=…`), then reload your editor or MCP server:

```json
{
  "mcpServers": {
    "ply": {
      "command": "npx",
      "args": ["-y", "ply-ui-mcp"],
      "env": {
        "PLY_CWD": "${workspaceFolder}",
        "PLY_LICENSE_KEY": "your-license-key-from-polar"
      }
    }
  }
}
```

Step-by-step setup for every editor, terminal, and CI: [ply-ui.com/welcome-pro](https://ply-ui.com/welcome-pro).

## Streamable HTTP

ChatGPT and Gemini chat apps need a URL, not stdio. The hosted catalog is:

**`https://mcp.ply-ui.com/mcp`**

Health is `GET https://mcp.ply-ui.com/`. Catalog tools only (`list_components` / `search_components` / `get_component` / `get_theme_css` / `get_recipe`) plus MCP prompts (`ply_recipe`, `ply_theme`). This host cannot install into a repo — it returns `installCommand` (`npx ply-ui-cli add <name>`). Set it up with [ChatGPT developer mode](https://developers.openai.com/api/docs/guides/developer-mode) or as a [Gemini custom app](https://support.google.com/gemini/answer/17209137).

Self-host the same process:

```bash
npx -y ply-ui-mcp --http --host 0.0.0.0 --read-only
```

Point a self-hosted connector at `https://your-host/mcp`. Health is `GET /`. MCP is `POST`/`GET` `/mcp`.

`--read-only` is the right flag on a public host: catalog tools only. `add` / `init` / `update` need the user’s project on disk, so use stdio or local `--http` without `--read-only`.

| Flag / env | Default | Meaning |
|------------|---------|---------|
| `--http` / `PLY_MCP_HTTP=1` | off | Streamable HTTP instead of stdio |
| `--read-only` / `PLY_MCP_READ_ONLY=1` | off | Catalog tools only |
| `--port` / `PORT` / `PLY_MCP_PORT` | `3334` | Listen port |
| `--host` / `PLY_MCP_HOST` | `127.0.0.1` | Bind address (`0.0.0.0` behind a proxy) |
| `PLY_MCP_AUTH_TOKEN` | unset | Optional `Authorization: Bearer …` on `/mcp` (`BASE_UI_MCP_AUTH_TOKEN` still works) |
| `PLY_LICENSE_KEY` | unset | Lets `add_components` install Pro items (`BASE_UI_LICENSE_KEY` still works) |

Self-host only if you need a private URL; put HTTPS in front of that process.

## Tools

Aliases such as `sheet` → `drawer` and `gallery` → `slider` work on `get_component`, `search_components`, `add_components`, `diff_components`, and `update_components`. `carousel` is the horizontal scroller (`ply-horizontal-carousel`), not the gallery slider.

### `list_components`

```json
{ "tier": "free", "category": "component", "q": "button" }
```

### `get_component`

```json
{ "name": "card", "includeSource": false }
```

Returns registry metadata **and** public API signatures (`importExample` + `apis` with selectors, inputs, models, outputs, methods, types, and defaults) for **both Free and Pro** items. Free implementation source is included only when `includeSource` is `true`. Pro implementation source is never returned through MCP.

### `search_components`

```json
{ "query": "dialog modal", "tier": "free", "limit": 10 }
```

### `get_theme_css`

```json
{ "preset": "supabase", "radius": "0.75rem", "font": "inter", "density": "comfortable" }
```

Read-only (available on both hosted HTTP and local stdio). Generates Tailwind v4 `@theme` and `:root` `--ply-*` CSS tokens matching [Theme Studio](https://ply-ui.com/theme/) for curated presets (`blue`, `supabase`, `linear`, `tokyo-night`, `vercel`, `catppuccin`, `nord`, `violet`, `emerald`, `rose`, `orange`) or a custom `hue` (`0`–`360`).

### `set_theme`

```json
{ "preset": "linear", "radius": "0.3rem", "cwd": "/path/to/your-app" }
```

Local stdio only. Idempotently writes or replaces the `/* ply-theme:start */ … /* ply-theme:end */` token block inside your project's Tailwind v4 entry stylesheet (`src/tailwind.css`).

### `get_recipe`

```json
{ "recipe": "ops-data-table" }
```

Read-only. Returns curated multi-component Angular 22 + Tailwind v4 page blueprints (`ops-data-table`, `saas-settings`, `auth-login-signup`, `ai-chat-copilot`, `dashboard-shell`) with exact `npx ply-ui-cli add` commands, zoneless signal wiring, and Ply layout rules. Omit `recipe` (or pass `"list"`) to list all blueprints.

### `add_components`

```json
{ "names": ["button", "card"], "cwd": "/path/to/your-app" }
```

Runs `ply-ui-cli add --yes`. Pro names need `PLY_LICENSE_KEY` on the MCP process (or `licenseKey` on the tool). The result includes `missingPackages` and, when something is missing, `installCommand`. `overwrite: true` asks the host to confirm before any file is replaced.

### `init_project`

```json
{ "cwd": "/path/to/your-app" }
```

Runs `ply-ui-cli init --yes`. Writes `ply-ui.json`, styles, icons, the Cursor rule, snippets, and the UI design skill at `.cursor/skills/ply-ui-design/` and `.agents/skills/ply-ui-design/` when those files are missing. `refreshEditorKit: true` replaces a kit that is already there.

### `doctor`

```json
{ "cwd": "/path/to/your-app" }
```

Read-only. The result lists each check. `isError` is set when `ply-ui-cli doctor` exits non-zero.

### `diff_components`

```json
{ "names": ["card"], "cwd": "/path/to/your-app" }
```

Omit `names` (or pass `[]`) to diff every tracked component. Read-only.

### `update_components`

```json
{ "names": ["card"], "cwd": "/path/to/your-app", "force": false, "overwriteLocal": false, "merge": false }
```

Runs `ply-ui-cli update --yes`. The result lists one row per file. `force` takes upstream on conflicts. `merge` applies a 3-way merge. `overwriteLocal` reverts files you edited that upstream did not change. `force` or `overwriteLocal` asks the host to confirm before replace.

## Prompts

| Prompt | Arguments | Description |
|--------|-----------|-------------|
| `ply_recipe` | `recipe` | Scaffold a complete zoneless Angular 22 + Tailwind v4 page from a curated blueprint |
| `ply_theme` | `preset?`, `radius?` | Apply a curated Ply brand palette and radius to the project |

## Resources

| URI | Description |
|-----|-------------|
| `ply-ui://registry/index` | Public registry index JSON |
| `ply-ui://docs/llms` | Live `llms.txt` |
| `ply-ui://docs/catalog` | Live AI component catalog |
| `ply-ui://docs/cursor-rules` | Cursor / Windsurf project rule |
| `ply-ui://docs/snippets` | VS Code / Cursor usage snippets |
| `ply-ui://component/{name}` | Per-component metadata + public API signatures (no Pro source) |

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

MIT for this MCP server package. Free-tier components installed via the registry are also MIT. Pro components are a paid license — see [LICENSE.md](https://github.com/ply-ui-ng/ply/blob/main/LICENSE.md) and [LICENSE-PRO.md](https://github.com/ply-ui-ng/ply/blob/main/LICENSE-PRO.md).

## Support

Bugs and feature requests: [github.com/ply-ui-ng/ply/issues](https://github.com/ply-ui-ng/ply/issues). Email support@ply-ui.com.
