import path from 'path';
import { CLI_NPX } from '../../brand';
import {
  CONFIG_FILE,
  CSS_FILE,
  LEGACY_CONFIG_FILE,
  LEGACY_CSS_FILE,
  LOCKFILE_NAME,
} from '../../paths';
import { SITE_URL } from '../../registry';
import { buildThemeStudioUrl, resolveThemeOptions, upsertThemeBlock } from '../../theme';
import {
  BASE_CSS,
  ICON_SPRITES,
  getEditorKitEntries,
  insertComponentSource,
} from '../../commands/init';

/**
 * Minimal duck-typed Angular DevKit Schematic `Tree` & `SchematicContext`
 * interfaces so `ply-ui-cli` ships zero runtime npm dependencies.
 */
export interface SchematicTree {
  exists(filePath: string): boolean;
  read(filePath: string): Buffer | null;
  create(filePath: string, content: Buffer | string): void;
  overwrite(filePath: string, content: Buffer | string): void;
}

export interface SchematicLogger {
  info(message: string): void;
  warn(message: string): void;
  error(message: string): void;
}

export interface SchematicContext {
  logger?: SchematicLogger;
}

export interface NgAddOptions {
  project?: string;
  theme?: string;
  refreshEditorKit?: boolean;
  skipIcons?: boolean;
}

function toPosix(p: string): string {
  return p.replace(/\\/g, '/').replace(/^\/+/, '');
}

function readTreeText(tree: SchematicTree, relPath: string): string | null {
  const norm = toPosix(relPath);
  if (!tree.exists(norm)) return null;
  const buf = tree.read(norm);
  return buf ? buf.toString('utf8') : null;
}

function readTreeJson<T = any>(tree: SchematicTree, relPath: string): T | null {
  const raw = readTreeText(tree, relPath);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

function writeTreeFile(tree: SchematicTree, relPath: string, content: Buffer | string): void {
  const norm = toPosix(relPath);
  if (tree.exists(norm)) {
    tree.overwrite(norm, content);
  } else {
    tree.create(norm, content);
  }
}

function hasTailwindImport(content: string): boolean {
  return content.includes('@import "tailwindcss"') || content.includes("@import 'tailwindcss'");
}

const STYLE_EXTENSIONS = new Set(['.css', '.scss', '.sass', '.less']);

export function ngAdd(options: NgAddOptions = {}) {
  return async (tree: SchematicTree, context?: SchematicContext): Promise<SchematicTree> => {
    const log = context?.logger ?? {
      info: (msg: string) => console.log(msg),
      warn: (msg: string) => console.warn(msg),
      error: (msg: string) => console.error(msg),
    };

    const projectName = options.project?.trim() || undefined;
    const angularJson = readTreeJson<any>(tree, 'angular.json');

    let selectedProjectName: string | undefined;
    let selectedProject: any = null;
    if (angularJson?.projects && typeof angularJson.projects === 'object') {
      const projects = angularJson.projects;
      const names = Object.keys(projects);
      if (projectName) {
        if (!projects[projectName]) {
          throw new Error(
            `Project "${projectName}" not found in angular.json. Available projects: ${names.join(', ') || 'none'}.`
          );
        }
        selectedProjectName = projectName;
        selectedProject = projects[projectName];
      } else if (names.length > 0) {
        selectedProjectName =
          names.find((n) => projects[n]?.projectType === 'application' && projects[n]?.architect?.build) ||
          names.find((n) => projects[n]?.architect?.build) ||
          names[0];
        selectedProject = projects[selectedProjectName];
      }
    }

    const projectRoot =
      typeof selectedProject?.root === 'string'
        ? toPosix(selectedProject.root).replace(/\/+$/, '')
        : '';
    const sourceRoot =
      typeof selectedProject?.sourceRoot === 'string' && selectedProject.sourceRoot.trim()
        ? toPosix(selectedProject.sourceRoot).replace(/\/+$/, '')
        : projectRoot
          ? `${projectRoot}/src`
          : 'src';

    const buildOptions = selectedProject?.architect?.build?.options ?? selectedProject?.targets?.build?.options;
    const rawStyles: any[] = Array.isArray(buildOptions?.styles) ? buildOptions.styles : [];
    const listedStyles = rawStyles
      .map((entry) => (typeof entry === 'string' ? entry : entry?.input))
      .filter((entry): entry is string => typeof entry === 'string')
      .map((entry) => toPosix(entry))
      .filter((entry) => STYLE_EXTENSIONS.has(path.posix.extname(entry).toLowerCase()));

    const candidates = [...listedStyles];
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
      const content = readTreeText(tree, rel);
      if (content && hasTailwindImport(content)) {
        tailwindFound = rel;
        break;
      }
    }

    const existingNonTailwindStyle = tailwindFound
      ? listedStyles.find((rel) => rel !== tailwindFound && tree.exists(rel))
      : undefined;
    const existingStyles =
      existingNonTailwindStyle ?? listedStyles.find((rel) => tree.exists(rel));
    const stylesRel = existingStyles ?? tailwindFound ?? `${sourceRoot}/styles.scss`;
    const defaultTailwindRel = `${sourceRoot}/tailwind.css`;
    const tailwindRel =
      tailwindFound ?? (tree.exists(defaultTailwindRel) ? defaultTailwindRel : stylesRel);
    const componentsAlias = `${sourceRoot}/app/components`;

    const resolvedTheme = options.theme ? resolveThemeOptions({ preset: options.theme }) : null;

    // 1. ply-ui.json
    const existingConfigFile = tree.exists(CONFIG_FILE)
      ? CONFIG_FILE
      : tree.exists(LEGACY_CONFIG_FILE)
        ? LEGACY_CONFIG_FILE
        : null;
    const styleExt = path.posix.extname(stylesRel).replace('.', '');
    const projectBlock = {
      tailwind: {
        config: tailwindRel,
        css: stylesRel,
        baseColor: 'slate',
        cssVariables: true,
      },
      aliases: {
        components: componentsAlias,
      },
    };

    if (!existingConfigFile) {
      const cfg = {
        $schema: 'https://ply-ui.com/schema.json',
        style: styleExt === 'css' || styleExt === 'scss' ? styleExt : 'scss',
        ...projectBlock,
        ...(projectName ? { projects: { [projectName]: projectBlock } } : {}),
      };
      tree.create(CONFIG_FILE, JSON.stringify(cfg, null, 2) + '\n');
    } else if (projectName) {
      const existingObj = readTreeJson<any>(tree, existingConfigFile) || {};
      if (!existingObj?.projects?.[projectName]) {
        const updated = {
          ...existingObj,
          projects: {
            ...(existingObj.projects || {}),
            [projectName]: projectBlock,
          },
        };
        writeTreeFile(tree, existingConfigFile, JSON.stringify(updated, null, 2) + '\n');
      }
    }

    // 2. ply-ui-lock.json
    if (!tree.exists(LOCKFILE_NAME)) {
      tree.create(LOCKFILE_NAME, JSON.stringify({ version: 1, components: {} }, null, 2) + '\n');
    }

    // 3. Global styles & ply-ui.css
    const stylesDir = path.posix.dirname(stylesRel);
    const cssRel = stylesDir === '.' ? CSS_FILE : `${stylesDir}/${CSS_FILE}`;
    if (!tree.exists(cssRel)) {
      tree.create(cssRel, BASE_CSS);
    }

    const importLine = `@import './${CSS_FILE}';`;
    const legacyImport = `@import './${LEGACY_CSS_FILE}';`;
    const existingStylesText = readTreeText(tree, stylesRel);
    if (existingStylesText === null) {
      tree.create(stylesRel, `${importLine}\n`);
    } else if (existingStylesText.includes(legacyImport) && !existingStylesText.includes(importLine)) {
      tree.overwrite(stylesRel, existingStylesText.replace(legacyImport, importLine));
    } else if (!existingStylesText.includes(importLine)) {
      tree.overwrite(stylesRel, `${importLine}\n${existingStylesText}`);
    }

    // 4. Tailwind @source + optional --theme tokens
    const virtualRoot = '/workspace';
    const existingTailwindText = readTreeText(tree, tailwindRel);
    if (existingTailwindText !== null) {
      let nextTw = existingTailwindText;
      const sourceRes = insertComponentSource(
        nextTw,
        path.posix.join(virtualRoot, tailwindRel),
        path.posix.join(virtualRoot, componentsAlias)
      );
      let changed = sourceRes.inserted;
      nextTw = sourceRes.content;
      if (resolvedTheme) {
        nextTw = upsertThemeBlock(nextTw, resolvedTheme).content;
        changed = true;
      }
      if (changed) {
        tree.overwrite(tailwindRel, nextTw);
      }
    } else if (resolvedTheme) {
      let createdTw = upsertThemeBlock('', resolvedTheme).content;
      createdTw = insertComponentSource(
        createdTw,
        path.posix.join(virtualRoot, tailwindRel),
        path.posix.join(virtualRoot, componentsAlias)
      ).content;
      tree.create(tailwindRel, createdTw);
    }

    // 5. Icon sprites & angular.json assets
    const sourceAssetsRel = `${sourceRoot}/assets`;
    const publicRel = projectRoot ? `${projectRoot}/public` : 'public';
    let assetsRel = sourceAssetsRel;

    if (buildOptions) {
      const assets: any[] = Array.isArray(buildOptions.assets) ? buildOptions.assets : [];
      const matches = (target: string) =>
        assets.some(
          (a) =>
            (typeof a === 'string' && toPosix(a).replace(/\/+$/, '') === target) ||
            (typeof a === 'object' &&
              typeof a?.input === 'string' &&
              toPosix(a.input).replace(/\/+$/, '') === target)
        );
      if (matches(sourceAssetsRel) || matches('src/assets')) {
        assetsRel = matches(sourceAssetsRel) ? sourceAssetsRel : 'src/assets';
      } else if (matches(publicRel) || matches('public')) {
        assetsRel = `${matches(publicRel) ? publicRel : 'public'}/assets`;
      } else if (angularJson) {
        const nextAssets = [...assets];
        let addedAsset = false;
        for (const sprite of ICON_SPRITES) {
          const has = nextAssets.some(
            (a) => typeof a === 'object' && a?.glob === sprite && toPosix(String(a?.input || '')) === sourceAssetsRel
          );
          if (!has) {
            nextAssets.push({ glob: sprite, input: sourceAssetsRel, output: '/assets' });
            addedAsset = true;
          }
        }
        if (addedAsset) {
          buildOptions.assets = nextAssets;
          tree.overwrite('angular.json', JSON.stringify(angularJson, null, 2) + '\n');
        }
      }
    }

    if (!options.skipIcons) {
      for (const sprite of ICON_SPRITES) {
        const spriteRel = `${assetsRel}/${sprite}`;
        if (tree.exists(spriteRel)) continue;
        try {
          const res = await fetch(`${SITE_URL}/assets/${sprite}`);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const buf = Buffer.from(await res.arrayBuffer());
          tree.create(spriteRel, buf);
        } catch (err: any) {
          log.warn(
            `Could not download ${sprite} (${err.message}). Download it from ${SITE_URL}/assets/${sprite} into ${assetsRel}.`
          );
        }
      }
    }

    // 6. Editor kit (Cursor rule, VS Code snippets, AI UI design skills)
    for (const entry of getEditorKitEntries()) {
      if (tree.exists(entry.relPath) && !options.refreshEditorKit) continue;
      writeTreeFile(tree, entry.relPath, entry.content);
    }

    const projectFlag = projectName ? ` --project ${projectName}` : '';
    log.info(`Ply initialized! Add your first component with: ${CLI_NPX} add button${projectFlag}`);
    if (resolvedTheme) {
      log.info(`Theme "${resolvedTheme.preset.slug}" applied (${buildThemeStudioUrl(resolvedTheme)}).`);
    }

    return tree;
  };
}

export default ngAdd;
