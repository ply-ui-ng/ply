import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { resolveProjectCwd } from '../cli';
import {
  buildThemeStudioUrl,
  resolveThemeOptions,
  upsertThemeBlock,
} from '../theme';
import { getThemeCssInput } from './get-theme-css';
import { failJson, okJson } from '../result';

export const setThemeInput = {
  ...getThemeCssInput,
  cssFile: z
    .string()
    .optional()
    .describe(
      'Relative path to the Tailwind v4 CSS entry file inside cwd (e.g. src/tailwind.css). Auto-detected when omitted.'
    ),
  cwd: z
    .string()
    .optional()
    .describe('Project root containing ply-ui.json (defaults to MCP process cwd / PLY_CWD).'),
};

export const setThemeOutput = {
  ok: z.boolean(),
  error: z.string().optional(),
  cwd: z.string().optional(),
  file: z.string().optional(),
  replaced: z.boolean().optional(),
  preset: z.string().optional(),
  hue: z.number().nullable().optional(),
  radius: z.string().optional(),
  font: z.string().optional(),
  density: z.string().optional(),
  contrast: z.string().optional(),
  fontHref: z.string().nullable().optional(),
  themeStudioUrl: z.string().optional(),
};

function hasTailwindImport(content: string): boolean {
  return content.includes('@import "tailwindcss"') || content.includes("@import 'tailwindcss'");
}

function isInsideRoot(root: string, target: string): boolean {
  const rel = path.relative(root, target);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function discoverTailwindEntry(cwd: string, explicitRel?: string): string {
  if (explicitRel?.trim()) {
    const abs = path.resolve(cwd, explicitRel.trim());
    if (!isInsideRoot(cwd, abs)) {
      throw new Error(`cssFile '${explicitRel}' must stay inside the project root.`);
    }
    return abs;
  }

  // 1. Check ply-ui.json / base-ui.json tailwind.css or tailwind.config
  for (const cfgName of ['ply-ui.json', 'base-ui.json']) {
    const cfgPath = path.join(cwd, cfgName);
    if (fs.existsSync(cfgPath)) {
      try {
        const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
        const candidate = cfg?.tailwind?.css || cfg?.tailwind?.config;
        if (typeof candidate === 'string' && candidate.trim()) {
          const abs = path.resolve(cwd, candidate.trim());
          if (isInsideRoot(cwd, abs) && fs.existsSync(abs)) {
            const text = fs.readFileSync(abs, 'utf8');
            if (hasTailwindImport(text)) return abs;
          }
        }
      } catch {
        // Ignore malformed config and fall through to standard candidates
      }
    }
  }

  // 2. Check angular.json listed styles + standard paths for @import "tailwindcss"
  const candidates: string[] = [];
  const angularJsonPath = path.join(cwd, 'angular.json');
  if (fs.existsSync(angularJsonPath)) {
    try {
      const ng = JSON.parse(fs.readFileSync(angularJsonPath, 'utf8'));
      for (const proj of Object.values<any>(ng?.projects ?? {})) {
        const styles: unknown[] = proj?.architect?.build?.options?.styles ?? [];
        for (const s of styles) {
          const rel = typeof s === 'string' ? s : (s as { input?: string })?.input;
          if (typeof rel === 'string' && !candidates.includes(rel)) candidates.push(rel);
        }
      }
    } catch {
      // Ignore malformed angular.json
    }
  }

  for (const std of ['src/tailwind.css', 'src/styles.css', 'src/styles.scss']) {
    if (!candidates.includes(std)) candidates.push(std);
  }

  for (const rel of candidates) {
    const abs = path.resolve(cwd, rel);
    if (!isInsideRoot(cwd, abs) || !fs.existsSync(abs)) continue;
    if (hasTailwindImport(fs.readFileSync(abs, 'utf8'))) return abs;
  }

  // Fallback to src/tailwind.css inside cwd if src/ exists
  const defaultTailwind = path.join(cwd, 'src', 'tailwind.css');
  if (fs.existsSync(path.join(cwd, 'src'))) {
    return defaultTailwind;
  }

  throw new Error(
    'Could not locate a Tailwind v4 entry stylesheet (e.g. src/tailwind.css). Pass cssFile explicitly or run init_project first.'
  );
}

export async function setTheme(args: {
  preset?: string;
  hue?: number;
  radius?: string;
  font?: string;
  density?: 'compact' | 'comfortable' | 'spacious';
  contrast?: 'subtle' | 'default' | 'strong';
  cssFile?: string;
  cwd?: string;
} = {}) {
  try {
    const cwd = resolveProjectCwd(args.cwd);
    const resolved = resolveThemeOptions(args);
    const targetAbs = discoverTailwindEntry(cwd, args.cssFile);
    const existing = fs.existsSync(targetAbs) ? fs.readFileSync(targetAbs, 'utf8') : '';
    const { content, replaced } = upsertThemeBlock(existing, resolved);

    fs.mkdirSync(path.dirname(targetAbs), { recursive: true });
    fs.writeFileSync(targetAbs, content, 'utf8');

    const relFile = path.relative(cwd, targetAbs).replace(/\\/g, '/');
    return okJson({
      ok: true,
      cwd,
      file: relFile,
      replaced,
      preset: resolved.preset.slug,
      hue: resolved.hue,
      radius: resolved.radius,
      font: resolved.font.id,
      density: resolved.density.id,
      contrast: resolved.contrast,
      fontHref: resolved.font.href || null,
      themeStudioUrl: buildThemeStudioUrl(resolved),
    });
  } catch (err: any) {
    return failJson(err.message || String(err));
  }
}
