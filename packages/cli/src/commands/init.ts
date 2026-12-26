import fs from 'fs';
import path from 'path';
import { ora, prompts } from '../vendor';
import { SITE_URL } from '../registry';
import { LOCKFILE_NAME, readLockFile, writeLockFile } from '../lockfile';
import { CODE_SNIPPETS, CURSOR_RULE, DESIGN_SKILL_FILES } from '../templates/editor-kit.generated';
import { CLI_NPX } from '../brand';
import {
  CONFIG_FILE,
  CSS_FILE,
  AGENTS_SKILL_DIR,
  CURSOR_RULE_REL,
  DESIGN_SKILL_DIR,
  DOCS_CURSOR_RULE,
  DOCS_DESIGN_SKILL,
  DOCS_SNIPPETS,
  LEGACY_CSS_FILE,
  SNIPPETS_REL,
  configFilePath,
  sourceDirectiveCovers,
} from '../paths';
import {
  ResolvedWorkspaceProject,
  resolveProjectAssetsTarget,
  resolveWorkspaceProject,
} from '../workspace';
import {
  ThemeOptionsInput,
  buildThemeStudioUrl,
  resolveThemeOptions,
  upsertThemeBlock,
} from '../theme';

/**
 * Global styles Ply components rely on. Written into the user's project
 * (no npm package required — components are copied in, so their global CSS
 * has to live in the project too).
 */
export const BASE_CSS = `/* Ply global styles — ${SITE_URL} */

/* Overlay positioning for dialogs, dropdowns and tooltips (Angular CDK). */
@import '@angular/cdk/overlay-prebuilt.css';

/*
 * Semantic tokens. Buttons, inputs, tabs, selects, combobox, toast, accordion,
 * and the command palette read --ply-*. Widgets that still use Tailwind blue-*
 * utilities follow the same hue: --color-blue-* aliases to this scale.
 * Set --ply-primary in a later :root, or paste a Theme Studio export
 * (--ply-brand and --ply-scale-*) — do not fork components to change brand color.
 */
:root {
  --ply-background: #ffffff;
  --ply-foreground: #0f172a;
  --ply-primary: var(--ply-brand, #2563eb);
  --ply-primary-hover: var(--ply-brand-hover, #1d4ed8);
  --ply-primary-active: var(--ply-brand-active, #1e40af);
  --ply-primary-foreground: #ffffff;
  --ply-primary-soft: color-mix(in srgb, var(--ply-primary) 14%, transparent);
  --ply-muted: #e2e8f0;
  --ply-muted-foreground: #334155;
  --ply-destructive: #dc2626;
  --ply-destructive-hover: #b91c1c;
  --ply-destructive-foreground: #ffffff;
  --ply-border: #cbd5e1;
  --ply-ring: var(--ply-primary);
  --color-blue-50: var(--ply-scale-50, color-mix(in srgb, var(--ply-primary) 8%, white));
  --color-blue-100: var(--ply-scale-100, color-mix(in srgb, var(--ply-primary) 14%, white));
  --color-blue-200: var(--ply-scale-200, color-mix(in srgb, var(--ply-primary) 26%, white));
  --color-blue-300: var(--ply-scale-300, color-mix(in srgb, var(--ply-primary) 42%, white));
  --color-blue-400: var(--ply-scale-400, color-mix(in srgb, var(--ply-primary) 68%, white));
  --color-blue-500: var(--ply-scale-500, var(--ply-primary));
  --color-blue-600: var(--ply-scale-600, var(--ply-primary-hover));
  --color-blue-700: var(--ply-scale-700, var(--ply-primary-active));
  --color-blue-800: var(--ply-scale-800, color-mix(in srgb, var(--ply-primary-active) 78%, black));
  --color-blue-900: var(--ply-scale-900, color-mix(in srgb, var(--ply-primary-active) 62%, black));
  --color-blue-950: var(--ply-scale-950, color-mix(in srgb, var(--ply-primary-active) 48%, black));
  --ply-radius: 0.5rem;
  --radius: var(--ply-radius);
  /* Compat for components copied before the Ply rename. */
  --base-background: var(--ply-background);
  --base-foreground: var(--ply-foreground);
  --base-primary: var(--ply-primary);
  --base-primary-hover: var(--ply-primary-hover);
  --base-primary-active: var(--ply-primary-active);
  --base-primary-foreground: var(--ply-primary-foreground);
  --base-primary-soft: var(--ply-primary-soft);
  --base-muted: var(--ply-muted);
  --base-muted-foreground: var(--ply-muted-foreground);
  --base-destructive: var(--ply-destructive);
  --base-destructive-hover: var(--ply-destructive-hover);
  --base-destructive-foreground: var(--ply-destructive-foreground);
  --base-border: var(--ply-border);
  --base-ring: var(--ply-ring);
  --base-radius: var(--ply-radius);
}

.dark {
  --ply-background: #0f172a;
  --ply-foreground: #f8fafc;
  --ply-muted: #1e293b;
  --ply-muted-foreground: #e2e8f0;
  --ply-border: #334155;
  --ply-primary-foreground: #ffffff;
  --ply-primary-soft: color-mix(in srgb, var(--ply-primary) 22%, transparent);
  --ply-destructive-foreground: #ffffff;
}

@keyframes fade-in-up {
  from {
    opacity: 0;
    transform: translateY(10px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.animate-fade-in-up {
  animation: fade-in-up 0.4s ease-out forwards;
}

@keyframes fadeInDown {
  from {
    opacity: 0;
    transform: translateY(-20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes fadeInUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }

  to {
    opacity: 1;
    transform: translateY(0);
  }
}

@keyframes shimmer {
  0% {
    transform: translateX(-100%);
  }

  100% {
    transform: translateX(100%);
  }
}

.animate-shimmer {
  animation: shimmer 2s linear infinite;
}

/* Chrome autofill fix for dark mode */
input:-webkit-autofill,
input:-webkit-autofill:hover,
input:-webkit-autofill:focus,
input:-webkit-autofill:active {
  -webkit-background-clip: text;
  -webkit-text-fill-color: #334155 !important; /* slate-700 */
  transition: background-color 5000s ease-in-out 0s;
  box-shadow: inset 0 0 20px 20px #ffffff;
}

.dark input:-webkit-autofill,
.dark input:-webkit-autofill:hover,
.dark input:-webkit-autofill:focus,
.dark input:-webkit-autofill:active {
  -webkit-text-fill-color: #e2e8f0 !important; /* slate-200 */
  -webkit-box-shadow: 0 0 0px 1000px #1e293b inset !important; /* slate-800 */
}

/* Hide the datalist arrow in Chrome; leave native date/time pickers visible. */
input[list]::-webkit-calendar-picker-indicator {
  display: none !important;
}
`;

export const ICON_SPRITES = ['icons.svg', 'icons-filled.svg'] as const;

async function downloadSprite(name: string, targetDir: string): Promise<boolean> {
  const dest = path.join(targetDir, name);
  if (fs.existsSync(dest)) return true;
  try {
    const res = await fetch(`${SITE_URL}/assets/${name}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const body = Buffer.from(await res.arrayBuffer());
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(dest, body);
    return true;
  } catch (err: any) {
    console.warn(`\n⚠ Could not download ${name} (${err.message}). Download it manually from ${SITE_URL}/assets/${name} into ${targetDir}.`);
    return false;
  }
}

function writeEditorFile(
  dest: string,
  content: string,
  label: string,
  docsPath = DOCS_CURSOR_RULE,
  refresh = false,
): void {
  if (fs.existsSync(dest) && !refresh) return;
  try {
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, content, 'utf8');
  } catch (err: any) {
    console.warn(
      `\n⚠ Could not write ${label} (${err.message}). Copy it from ${SITE_URL}/${docsPath}.`,
    );
  }
}

export interface InitOptions {
  cwd?: string;
  yes?: boolean;
  /** Replace the Cursor rule, snippets, and both design-skill copies. */
  refreshEditorKit?: boolean;
  /** Target a specific Angular CLI or Nx project in a monorepo. */
  project?: string;
  /** Optional theme preset slug to apply into the Tailwind entry file during init. */
  theme?: string;
  themeOptions?: ThemeOptionsInput;
  /** Preview planned writes without modifying disk. */
  dryRun?: boolean;
}

export function getEditorKitEntries(): Array<{ relPath: string; content: string; docsPath: string }> {
  const entries: Array<{ relPath: string; content: string; docsPath: string }> = [
    { relPath: CURSOR_RULE_REL, content: CURSOR_RULE, docsPath: DOCS_CURSOR_RULE },
    { relPath: SNIPPETS_REL, content: CODE_SNIPPETS, docsPath: DOCS_SNIPPETS },
  ];
  for (const dir of [DESIGN_SKILL_DIR, AGENTS_SKILL_DIR]) {
    for (const [name, content] of Object.entries(DESIGN_SKILL_FILES)) {
      entries.push({
        relPath: `${dir}/${name}`,
        content,
        docsPath: `${DOCS_DESIGN_SKILL}/${name}`,
      });
    }
  }
  return entries;
}

/** Write the rule, snippets, and design skill. Existing files stay unless `refresh` is set. */
export function writeEditorKit(cwd: string, options: { refresh?: boolean } = {}): void {
  const refresh = options.refresh === true;
  for (const entry of getEditorKitEntries()) {
    writeEditorFile(
      path.resolve(cwd, entry.relPath),
      entry.content,
      entry.relPath,
      entry.docsPath,
      refresh,
    );
  }
}

const INIT_DEFAULTS = {
  componentsAlias: 'src/app/components',
  styles: 'src/styles.scss',
  tailwind: 'src/tailwind.css',
};

const STYLE_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less']);

export interface DiscoveredLayout {
  componentsAlias: string;
  styles: string;
  tailwind: string;
}

function hasTailwindImport(content: string): boolean {
  return content.includes('@import "tailwindcss"') || content.includes("@import 'tailwindcss'");
}

function listedStyleFilesForProject(resolved: ResolvedWorkspaceProject | null): string[] {
  const styles: any[] = resolved?.buildOptions?.styles || [];
  const files: string[] = [];
  for (const entry of styles) {
    if (typeof entry === 'string') files.push(entry);
    else if (entry && typeof entry.input === 'string') files.push(entry.input);
  }
  return files
    .map((file) => file.replace(/\\/g, '/'))
    .filter((file) => STYLE_EXTENSIONS.has(path.extname(file).toLowerCase()));
}

function toPosix(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

/** Paths init should record when ply-ui.json (or `--project <name>`) is initialized. */
export function discoverProjectLayout(
  cwd: string,
  options: { project?: string } = {}
): DiscoveredLayout {
  const resolved = resolveWorkspaceProject(cwd, options.project);
  const sourceRoot = resolved?.sourceRoot ? toPosix(resolved.sourceRoot).replace(/\/+$/, '') : 'src';
  const componentsAlias = resolved ? `${sourceRoot}/app/components` : INIT_DEFAULTS.componentsAlias;
  const defaultStyles = `${sourceRoot}/styles.scss`;
  const defaultTailwind = `${sourceRoot}/tailwind.css`;

  const listed = listedStyleFilesForProject(resolved);
  const candidates = [...listed];
  for (const extra of [
    `${sourceRoot}/tailwind.css`,
    `${sourceRoot}/styles.css`,
    `${sourceRoot}/styles.scss`,
    'src/tailwind.css',
    'src/styles.css',
    'src/styles.scss',
  ]) {
    if (!candidates.includes(extra)) candidates.push(extra);
  }

  let tailwindFound: string | null = null;
  for (const rel of candidates) {
    const abs = path.resolve(cwd, rel);
    if (!fs.existsSync(abs)) continue;
    if (hasTailwindImport(fs.readFileSync(abs, 'utf8'))) {
      tailwindFound = toPosix(rel);
      break;
    }
  }

  const existingNonTailwindStyle = tailwindFound
    ? listed.find((rel) => toPosix(rel) !== tailwindFound && fs.existsSync(path.resolve(cwd, rel)))
    : undefined;
  const existingStyles =
    existingNonTailwindStyle ?? listed.find((rel) => fs.existsSync(path.resolve(cwd, rel)));
  const styles = existingStyles ? toPosix(existingStyles) : tailwindFound || defaultStyles;
  const tailwind =
    tailwindFound ||
    (fs.existsSync(path.resolve(cwd, defaultTailwind)) ? defaultTailwind : styles);

  return { componentsAlias, styles, tailwind };
}

/**
 * Append `@source` for the components directory when no existing directive covers it.
 * Returns the file contents unchanged when the alias is already scanned.
 */
export function insertComponentSource(
  css: string,
  cssFile: string,
  componentsDir: string
): { content: string; inserted: boolean } {
  const cssDir = path.dirname(cssFile);
  const matches = css.match(/@source\s+["']([^"']+)["']/g) || [];
  const covers = matches.some((match) => {
    const raw = match.match(/@source\s+["']([^"']+)["']/)?.[1];
    return !!raw && sourceDirectiveCovers(raw, cssDir, componentsDir);
  });
  if (covers) return { content: css, inserted: false };

  let rel = path.relative(cssDir, componentsDir);
  if (!rel.startsWith('.')) rel = `.${path.sep}${rel}`;
  rel = toPosix(rel);
  const line = `@source "${rel}";`;
  const content = css.endsWith('\n') || css.length === 0 ? `${css}${line}\n` : `${css}\n${line}\n`;
  return { content, inserted: true };
}

export async function init(options: InitOptions = {}) {
  const cwd = options.cwd || process.cwd();
  const projectName = options.project?.trim() || undefined;

  let discovered: DiscoveredLayout;
  let wsProject: ResolvedWorkspaceProject | null = null;
  try {
    wsProject = resolveWorkspaceProject(cwd, projectName);
    discovered = discoverProjectLayout(cwd, { project: projectName });
  } catch (err: any) {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const hasThemeRequest =
    Boolean(options.theme) ||
    Boolean(options.themeOptions?.preset) ||
    (options.themeOptions?.hue !== undefined &&
      options.themeOptions?.hue !== null &&
      options.themeOptions?.hue !== '');

  let resolvedTheme = null;
  if (hasThemeRequest) {
    try {
      resolvedTheme = resolveThemeOptions({
        ...options.themeOptions,
        preset: options.theme ?? options.themeOptions?.preset,
      });
    } catch (err: any) {
      console.error(`✖ ${err.message}`);
      process.exitCode = 1;
      return;
    }
  }

  const existingConfigPath = configFilePath(cwd);
  let existingConfigObj: any = null;
  if (existingConfigPath) {
    try {
      existingConfigObj = JSON.parse(fs.readFileSync(existingConfigPath, 'utf8'));
    } catch {
      existingConfigObj = null;
    }
  }

  let response: DiscoveredLayout;
  let writeConfig = true;
  let updateExistingProjectEntry = false;

  if (existingConfigPath && existingConfigObj) {
    if (projectName) {
      const existingProj = existingConfigObj?.projects?.[projectName];
      if (existingProj) {
        writeConfig = false;
        response = {
          componentsAlias: existingProj?.aliases?.components || discovered.componentsAlias,
          styles: existingProj?.tailwind?.css || discovered.styles,
          tailwind: existingProj?.tailwind?.config || discovered.tailwind,
        };
      } else {
        // Add `projects[projectName]` to existing ply-ui.json while keeping root defaults intact.
        writeConfig = true;
        updateExistingProjectEntry = true;
        if (options.yes || options.dryRun) {
          response = discovered;
        } else {
          response = await promptForLayout(discovered, projectName);
        }
      }
    } else {
      writeConfig = false;
      response = {
        componentsAlias: existingConfigObj?.aliases?.components || discovered.componentsAlias,
        styles: existingConfigObj?.tailwind?.css || discovered.styles,
        tailwind: existingConfigObj?.tailwind?.config || discovered.tailwind,
      };
    }
  } else if (options.yes || options.dryRun) {
    response = discovered;
  } else {
    response = await promptForLayout(discovered, projectName);
  }

  if (!response.componentsAlias) {
    console.log('Initialization cancelled.');
    return;
  }

  const configPath = existingConfigPath || path.resolve(cwd, CONFIG_FILE);
  const styleExt = path.extname(response.styles).replace('.', '');
  const projectConfigBlock = {
    tailwind: {
      config: response.tailwind,
      css: response.styles,
      baseColor: 'slate',
      cssVariables: true,
    },
    aliases: {
      components: response.componentsAlias,
    },
  };

  let nextConfigObj: any = null;
  if (writeConfig) {
    if (updateExistingProjectEntry && existingConfigObj) {
      nextConfigObj = {
        ...existingConfigObj,
        projects: {
          ...(existingConfigObj.projects || {}),
          [projectName!]: projectConfigBlock,
        },
      };
    } else {
      nextConfigObj = {
        $schema: 'https://ply-ui.com/schema.json',
        style: styleExt === 'css' || styleExt === 'scss' ? styleExt : 'scss',
        ...projectConfigBlock,
        ...(projectName ? { projects: { [projectName]: projectConfigBlock } } : {}),
      };
    }
  }

  const stylesPath = path.resolve(cwd, response.styles);
  const stylesDir = path.dirname(stylesPath);
  const cssPath = path.join(stylesDir, CSS_FILE);
  const importLine = `@import './${CSS_FILE}';`;
  const legacyImport = `@import './${LEGACY_CSS_FILE}';`;
  const tailwindPath = path.resolve(cwd, response.tailwind);
  const lockPath = path.resolve(cwd, LOCKFILE_NAME);
  const assetsInfo = resolveProjectAssetsTarget(cwd, wsProject, ICON_SPRITES);

  if (options.dryRun) {
    const rel = (p: string) => path.relative(cwd, p).replace(/\\/g, '/');
    if (writeConfig) {
      console.log(`[dry-run] ${existingConfigPath ? 'UPDATE' : 'CREATE'} ${rel(configPath)}`);
    } else {
      console.log(`[dry-run] KEEP ${rel(configPath)}`);
    }
    if (!fs.existsSync(lockPath)) {
      console.log(`[dry-run] CREATE ${rel(lockPath)}`);
    }
    if (!fs.existsSync(cssPath)) {
      console.log(`[dry-run] CREATE ${rel(cssPath)}`);
    }
    if (!fs.existsSync(stylesPath)) {
      console.log(`[dry-run] CREATE ${rel(stylesPath)} (with ${importLine})`);
    } else {
      const stylesContent = fs.readFileSync(stylesPath, 'utf8');
      if (!stylesContent.includes(importLine)) {
        console.log(`[dry-run] UPDATE ${rel(stylesPath)} (add ${importLine})`);
      }
    }
    if (fs.existsSync(tailwindPath)) {
      const currentTw = fs.readFileSync(tailwindPath, 'utf8');
      const withSource = insertComponentSource(
        currentTw,
        tailwindPath,
        path.resolve(cwd, response.componentsAlias)
      );
      if (withSource.inserted || resolvedTheme) {
        const suffix = [
          withSource.inserted ? '@source' : null,
          resolvedTheme ? `theme: ${resolvedTheme.hue != null ? `hue ${resolvedTheme.hue}` : resolvedTheme.preset.slug}` : null,
        ]
          .filter(Boolean)
          .join(' + ');
        console.log(`[dry-run] UPDATE ${rel(tailwindPath)} (${suffix})`);
      }
    } else if (resolvedTheme) {
      console.log(`[dry-run] CREATE ${rel(tailwindPath)} (theme: ${resolvedTheme.preset.slug})`);
    }
    if (assetsInfo.updatedAngularJson && wsProject?.angularJsonPath) {
      console.log(`[dry-run] UPDATE ${rel(wsProject.angularJsonPath)} (icon sprite assets)`);
    }
    for (const sprite of ICON_SPRITES) {
      const spriteDest = path.join(assetsInfo.assetsDir, sprite);
      if (!fs.existsSync(spriteDest)) {
        console.log(`[dry-run] DOWNLOAD ${rel(spriteDest)}`);
      }
    }
    for (const entry of getEditorKitEntries()) {
      const abs = path.resolve(cwd, entry.relPath);
      if (!fs.existsSync(abs) || options.refreshEditorKit) {
        console.log(`[dry-run] ${fs.existsSync(abs) ? 'UPDATE' : 'CREATE'} ${entry.relPath}`);
      }
    }
    return;
  }

  const spinner = ora(
    writeConfig
      ? `Writing ${path.basename(configPath)}...`
      : `Keeping ${path.basename(existingConfigPath!)}...`
  ).start();

  if (writeConfig && nextConfigObj) {
    fs.writeFileSync(configPath, JSON.stringify(nextConfigObj, null, 2), 'utf8');
  }

  // ─── Lockfile ─────────────────────────────────────────────────
  if (!fs.existsSync(lockPath)) {
    writeLockFile(readLockFile(undefined, cwd), undefined, cwd);
  }

  // ─── Global styles ────────────────────────────────────────────
  spinner.text = fs.existsSync(cssPath) ? `Keeping ${CSS_FILE}...` : 'Writing global styles...';
  try {
    fs.mkdirSync(stylesDir, { recursive: true });
    if (!fs.existsSync(cssPath)) {
      fs.writeFileSync(cssPath, BASE_CSS, 'utf8');
    }
    if (fs.existsSync(stylesPath)) {
      let stylesContent = fs.readFileSync(stylesPath, 'utf8');
      if (stylesContent.includes(legacyImport) && !stylesContent.includes(importLine)) {
        stylesContent = stylesContent.replace(legacyImport, importLine);
        fs.writeFileSync(stylesPath, stylesContent, 'utf8');
      } else if (!stylesContent.includes(importLine)) {
        fs.writeFileSync(stylesPath, `${importLine}\n${stylesContent}`, 'utf8');
      }
    } else {
      fs.writeFileSync(stylesPath, `${importLine}\n`, 'utf8');
      console.warn(
        `\n⚠ ${response.styles} did not exist — created it. Make sure it is listed in the "styles" array of angular.json / project.json.`
      );
    }
  } catch (error: any) {
    console.warn(
      `\n⚠ Could not update global styles (${error.message}). Add "${importLine}" to ${response.styles} manually and create ${CSS_FILE} next to it.`
    );
  }

  if (fs.existsSync(tailwindPath)) {
    let current = fs.readFileSync(tailwindPath, 'utf8');
    const next = insertComponentSource(
      current,
      tailwindPath,
      path.resolve(cwd, response.componentsAlias)
    );
    let modified = next.inserted;
    current = next.content;
    if (resolvedTheme) {
      current = upsertThemeBlock(current, resolvedTheme).content;
      modified = true;
    }
    if (modified) {
      fs.writeFileSync(tailwindPath, current, 'utf8');
    }
  } else if (resolvedTheme) {
    fs.mkdirSync(path.dirname(tailwindPath), { recursive: true });
    let created = upsertThemeBlock('', resolvedTheme).content;
    created = insertComponentSource(
      created,
      tailwindPath,
      path.resolve(cwd, response.componentsAlias)
    ).content;
    fs.writeFileSync(tailwindPath, created, 'utf8');
  } else {
    console.warn(
      `\n⚠ ${response.tailwind} was not found, so @source was not inserted. Create that Tailwind entry and re-run init.`
    );
  }

  // ─── Icon sprites ─────────────────────────────────────────────
  spinner.text = 'Setting up icon sprites...';
  try {
    if (!wsProject) {
      console.warn('\n⚠ No angular.json or Nx project.json found — continuing with default src/assets.');
    } else if (!wsProject.buildOptions) {
      console.warn(
        `\n⚠ Could not find build options for "${wsProject.name}" — serve the icon sprites at /assets/icons.svg and /assets/icons-filled.svg yourself.`
      );
    } else if (assetsInfo.updatedAngularJson && wsProject.angularJsonPath) {
      fs.writeFileSync(
        wsProject.angularJsonPath,
        JSON.stringify(assetsInfo.updatedAngularJson, null, 2),
        'utf8'
      );
    }
  } catch (error: any) {
    console.warn(
      `\n⚠ Could not update workspace assets config (${error.message}). Make sure the icon sprites are served at /assets/icons.svg and /assets/icons-filled.svg.`
    );
  }

  spinner.text = 'Downloading icon sprites...';
  for (const sprite of ICON_SPRITES) {
    await downloadSprite(sprite, assetsInfo.assetsDir);
  }

  spinner.text = options.refreshEditorKit
    ? 'Refreshing editor rules, snippets, and the UI design skill...'
    : 'Writing editor rules, snippets, and the UI design skill...';
  writeEditorKit(cwd, { refresh: options.refreshEditorKit });

  const projectFlag = projectName ? ` --project ${projectName}` : '';
  spinner.succeed(
    `Project initialized! Add your first component with "${CLI_NPX} add button${projectFlag}".`
  );
  if (resolvedTheme) {
    console.log(`  Applied theme "${resolvedTheme.preset.slug}" → ${buildThemeStudioUrl(resolvedTheme)}`);
  }
}

async function promptForLayout(
  discovered: DiscoveredLayout,
  projectName?: string
): Promise<DiscoveredLayout> {
  const suffix = projectName ? ` (${projectName})` : '';
  return prompts([
    {
      type: 'text',
      name: 'componentsAlias',
      message: `Configure the import alias for components${suffix}:`,
      initial: discovered.componentsAlias,
    },
    {
      type: 'text',
      name: 'styles',
      message: `Where is your global CSS file${suffix}?`,
      initial: discovered.styles,
    },
    {
      type: 'text',
      name: 'tailwind',
      message: `Path to your Tailwind CSS entry file${suffix}:`,
      initial: discovered.tailwind,
    },
  ]);
}
