import fs from 'fs';
import path from 'path';
import { prompts } from '../vendor';
import { CLI_NPX } from '../brand';
import { configFilePath } from '../paths';
import { readConfig } from '../config';
import { discoverProjectLayout } from './init';
import {
  THEME_PRESETS,
  ThemeOptionsInput,
  buildThemeStudioUrl,
  resolveThemeOptions,
  upsertThemeBlock,
} from '../theme';

export interface ThemeCommandOptions extends ThemeOptionsInput {
  cwd?: string;
  project?: string;
  tailwind?: string;
  yes?: boolean;
  dryRun?: boolean;
  list?: boolean;
}

function hasTailwindImport(content: string): boolean {
  return content.includes('@import "tailwindcss"') || content.includes("@import 'tailwindcss'");
}

function isInsideRoot(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

export function resolveTailwindTargetPath(
  cwd: string,
  options: { project?: string; tailwind?: string } = {}
): string {
  if (options.tailwind?.trim()) {
    const abs = path.resolve(cwd, options.tailwind.trim());
    if (!isInsideRoot(cwd, abs)) {
      throw new Error(`Tailwind path "${options.tailwind}" must stay inside the project root.`);
    }
    return abs;
  }

  if (configFilePath(cwd)) {
    const cfg = readConfig({ cwd, project: options.project });
    if (cfg?.tailwind?.config) {
      return path.resolve(cwd, cfg.tailwind.config);
    }
    if (cfg?.tailwind?.css) {
      const cssAbs = path.resolve(cwd, cfg.tailwind.css);
      if (fs.existsSync(cssAbs) && hasTailwindImport(fs.readFileSync(cssAbs, 'utf8'))) {
        return cssAbs;
      }
    }
  }

  const discovered = discoverProjectLayout(cwd, { project: options.project });
  return path.resolve(cwd, discovered.tailwind);
}

export async function theme(positionals: string[] = [], options: ThemeCommandOptions = {}): Promise<void> {
  const cwd = options.cwd || process.cwd();

  if (options.list) {
    console.log('Available Ply theme presets:\n');
    for (const preset of THEME_PRESETS) {
      console.log(`  ${preset.slug.padEnd(14)} ${preset.name}`);
    }
    console.log(`\nApply one with: ${CLI_NPX} theme <preset>`);
    return;
  }

  let presetArg = options.preset ?? positionals[0];
  const hasExplicitTokens =
    Boolean(presetArg) ||
    (options.hue !== undefined && options.hue !== null && options.hue !== '') ||
    Boolean(options.radius) ||
    Boolean(options.font) ||
    Boolean(options.density) ||
    Boolean(options.contrast);

  if (!hasExplicitTokens) {
    if (!options.yes && process.stdin.isTTY && process.stdout.isTTY) {
      const picked = await prompts({
        type: 'select',
        name: 'preset',
        message: 'Choose a Ply theme preset:',
        choices: THEME_PRESETS.map((p) => ({
          title: `${p.name} (${p.slug})`,
          value: p.slug,
        })),
      });
      if (!picked.preset) {
        console.log('Theme selection cancelled.');
        return;
      }
      presetArg = picked.preset;
    } else {
      presetArg = 'blue';
    }
  }

  let resolved;
  let targetAbs: string;
  try {
    resolved = resolveThemeOptions({
      preset: presetArg,
      hue: options.hue,
      radius: options.radius,
      font: options.font,
      density: options.density,
      contrast: options.contrast,
    });
    targetAbs = resolveTailwindTargetPath(cwd, {
      project: options.project,
      tailwind: options.tailwind,
    });
  } catch (err: any) {
    console.error(`✖ ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const relFile = path.relative(cwd, targetAbs).replace(/\\/g, '/');
  const exists = fs.existsSync(targetAbs);
  const existing = exists ? fs.readFileSync(targetAbs, 'utf8') : '';
  const { content, replaced } = upsertThemeBlock(existing, resolved);
  const label = resolved.hue != null ? `custom hue ${resolved.hue}°` : `${resolved.preset.name} (${resolved.preset.slug})`;

  if (options.dryRun) {
    const action = !exists ? 'CREATE' : replaced ? 'UPDATE (replace theme block)' : 'UPDATE (append theme block)';
    console.log(`[dry-run] ${action} ${relFile} — ${label}`);
    console.log('');
    console.log(content.trimEnd());
    return;
  }

  try {
    fs.mkdirSync(path.dirname(targetAbs), { recursive: true });
    fs.writeFileSync(targetAbs, content, 'utf8');
  } catch (err: any) {
    console.error(`✖ Failed to write ${relFile}: ${err.message}`);
    process.exitCode = 1;
    return;
  }

  const verb = !exists ? 'Created' : replaced ? 'Updated theme tokens in' : 'Added theme tokens to';
  console.log(`✔ ${verb} ${relFile} (${label})`);
  if (resolved.font.href) {
    console.log(`  Font stylesheet: ${resolved.font.href}`);
  }
  console.log(`  Preview in Theme Studio: ${buildThemeStudioUrl(resolved)}`);
}
