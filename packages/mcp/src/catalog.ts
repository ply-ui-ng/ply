import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { registerResources } from './resources';
import { getComponent, getComponentInput } from './tools/get-component';
import { listComponents, listComponentsInput } from './tools/list-components';
import { searchComponents, searchComponentsInput } from './tools/search-components';
import { getThemeCss, getThemeCssInput } from './tools/get-theme-css';
import { getRecipe, getRecipeInput } from './tools/get-recipe';
import { PLY_RECIPES, findRecipe } from './recipes';
import { THEME_PRESETS, generateThemeTokensBlock, resolveThemeOptions } from './theme';
import { PACKAGE_VERSION } from './version';
import { CLI_NPX, MCP_SERVER_NAME } from './brand';

/**
 * One instructions string for every Ply server. Hosted catalog and local
 * install share it. It is not a second llms.txt.
 */
export const SERVER_INSTRUCTIONS =
  'list_components browses the catalog by tier, category, or substring. search_components ranks a fuzzy match when the name is uncertain. get_component reads one known name and returns its typed API signatures (inputs, models, outputs, selectors, importExample) for both Free and Pro items. get_recipe returns multi-component page blueprints and layout rules. get_theme_css generates Tailwind v4 @theme + :root tokens; set_theme writes them locally. init_project creates missing project files. add_components installs named components into a project that already has ply-ui.json. update_components refreshes tracked copies. diff_components reports that drift and writes nothing. doctor checks setup. The hosted catalog cannot write files. When PLY_LICENSE_KEY is already set, leave it in the environment and out of the tool call.';

/** ChatGPT treats tools as writes unless readOnlyHint is set. */
const catalogAnnotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: true,
} as const;

/** Catalog-only server: safe to bundle on Cloudflare Workers (no child_process). */
export function createCatalogMcpServer(): McpServer {
  const server = new McpServer(
    {
      name: MCP_SERVER_NAME,
      version: PACKAGE_VERSION,
    },
    { instructions: SERVER_INSTRUCTIONS },
  );

  server.registerTool(
    'list_components',
    {
      title: 'List Ply components',
      description:
        `List Ply registry components filtered by tier, category, or a case-insensitive substring, sorted by name. Not a fuzzy match: search_components ranks uncertain names, and get_component reads one known name. Does not install. To copy a component into a project, tell the user to run ${CLI_NPX} add <name>.`,
      inputSchema: listComponentsInput,
      annotations: catalogAnnotations,
    },
    async (args) => listComponents(args)
  );

  server.registerTool(
    'get_component',
    {
      title: 'Get component details',
      description:
        `Get registry metadata and public API signatures (inputs, models, outputs, selectors, importExample) for one known component. Use search_components when the name is uncertain. Free source only when includeSource=true. Pro source is never streamed via MCP. Does not install; returns installCommand (${CLI_NPX} add <name>).`,
      inputSchema: getComponentInput,
      annotations: catalogAnnotations,
    },
    async (args) => getComponent(args)
  );

  server.registerTool(
    'search_components',
    {
      title: 'Search Ply components',
      description:
        `Rank Ply registry components by a fuzzy or token match when the name is uncertain (for example "dialog modal"). Not a category browse: list_components filters by tier, category, or substring, and get_component reads one known name. Does not install. To copy a match into a project, tell the user to run ${CLI_NPX} add <name> (or local stdio add_components).`,
      inputSchema: searchComponentsInput,
      annotations: catalogAnnotations,
    },
    async (args) => searchComponents(args)
  );

  server.registerTool(
    'get_theme_css',
    {
      title: 'Generate Ply Tailwind v4 theme CSS',
      description:
        'Generate Tailwind v4 @theme and :root --ply-* CSS tokens for a curated Ply preset (blue, supabase, linear, tokyo-night, vercel, catppuccin, nord, violet, emerald, rose, orange) or a custom primary hue, radius, font, density, and contrast. Read-only; use set_theme on local stdio MCP to write tokens into src/tailwind.css.',
      inputSchema: getThemeCssInput,
      annotations: catalogAnnotations,
    },
    async (args) => getThemeCss(args)
  );

  server.registerTool(
    'get_recipe',
    {
      title: 'Get multi-component page blueprint',
      description:
        `Get a multi-component Angular 22 + Tailwind v4 page blueprint (${PLY_RECIPES.map((r) => r.slug).join(', ')}) with exact ${CLI_NPX} add commands, zoneless signal wiring, and Ply layout rules (such as keeping composite controls outside ply-input-group). Omit recipe to list all blueprints.`,
      inputSchema: getRecipeInput,
      annotations: catalogAnnotations,
    },
    async (args) => getRecipe(args)
  );

  server.registerPrompt(
    'ply_recipe',
    {
      title: 'Scaffold a Ply Angular page from a blueprint',
      description: `Generate a complete zoneless Angular 22 + Tailwind v4 page using a curated Ply blueprint (${PLY_RECIPES.map((r) => r.slug).join(', ')}).`,
      argsSchema: {
        recipe: z
          .string()
          .describe(`Blueprint slug: ${PLY_RECIPES.map((r) => r.slug).join(', ')}`),
      },
    },
    async ({ recipe }) => {
      const found = findRecipe(recipe) ?? PLY_RECIPES[0];
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Scaffold the "${found.title}" (${found.slug}) in my Angular 22 + Tailwind v4 app using Ply.`,
                '',
                `Components to install: ${found.installCommand}`,
                '',
                'Mandatory Ply rules:',
                ...found.rules.map((r) => `- ${r}`),
                '',
                'Reference TypeScript:',
                '```ts',
                found.typescriptExample,
                '```',
                '',
                'Reference Template:',
                '```html',
                found.templateExample,
                '```',
              ].join('\n'),
            },
          },
        ],
      };
    }
  );

  server.registerPrompt(
    'ply_theme',
    {
      title: 'Apply a Ply brand theme preset',
      description: `Apply a Ply Tailwind v4 brand palette (${THEME_PRESETS.map((p) => p.slug).join(', ')}) and radius to the current Angular project.`,
      argsSchema: {
        preset: z
          .string()
          .optional()
          .describe(`Preset slug (${THEME_PRESETS.map((p) => p.slug).join(', ')}). Defaults to 'supabase'.`),
        radius: z.string().optional().describe("Optional corner radius (e.g. '0.5rem', '0.75rem')."),
      },
    },
    async ({ preset, radius }) => {
      const resolved = resolveThemeOptions({ preset: preset || 'supabase', radius });
      return {
        messages: [
          {
            role: 'user',
            content: {
              type: 'text',
              text: [
                `Apply the Ply "${resolved.preset.name}" (${resolved.preset.slug}) theme with radius ${resolved.radius} to my Angular + Tailwind v4 project.`,
                'If the set_theme MCP tool is available, call set_theme; otherwise update src/tailwind.css with this token block:',
                '',
                '```css',
                generateThemeTokensBlock(resolved),
                '```',
              ].join('\n'),
            },
          },
        ],
      };
    }
  );

  registerResources(server);
  return server;
}
