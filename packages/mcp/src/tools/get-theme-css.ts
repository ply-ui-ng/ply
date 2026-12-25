import { z } from 'zod';
import {
  THEME_CONTRASTS,
  THEME_DENSITIES,
  THEME_FONTS,
  THEME_PRESETS,
  THEME_RADII,
  buildThemeStudioUrl,
  generateFullTailwindCss,
  generateThemeTokensBlock,
  resolveThemeOptions,
} from '../theme';
import { failJson, okJson } from '../result';

export const getThemeCssInput = {
  preset: z
    .string()
    .optional()
    .describe(
      `Curated theme preset slug: ${THEME_PRESETS.map((p) => p.slug).join(', ')}. Defaults to 'blue'.`
    ),
  hue: z
    .number()
    .min(0)
    .max(360)
    .optional()
    .describe('Optional custom primary hue (0-360). Overrides the preset palette scale when set.'),
  radius: z
    .string()
    .optional()
    .describe(`Corner radius: ${THEME_RADII.join(', ')} (or none, sm, md, lg, xl). Defaults to '0.5rem'.`),
  font: z
    .string()
    .optional()
    .describe(`Font stack: ${THEME_FONTS.map((f) => f.id).join(', ')}. Defaults to 'system'.`),
  density: z
    .enum(['compact', 'comfortable', 'spacious'])
    .optional()
    .describe("Spacing density ('compact', 'comfortable', 'spacious'). Defaults to 'comfortable'."),
  contrast: z
    .enum(['subtle', 'default', 'strong'])
    .optional()
    .describe("Slate border/surface contrast ('subtle', 'default', 'strong'). Defaults to 'default'."),
};

export async function getThemeCss(args: {
  preset?: string;
  hue?: number;
  radius?: string;
  font?: string;
  density?: 'compact' | 'comfortable' | 'spacious';
  contrast?: 'subtle' | 'default' | 'strong';
} = {}) {
  try {
    const resolved = resolveThemeOptions(args);
    return okJson({
      ok: true,
      preset: resolved.preset.slug,
      presetName: resolved.preset.name,
      hue: resolved.hue,
      radius: resolved.radius,
      font: resolved.font.id,
      fontHref: resolved.font.href || null,
      density: resolved.density.id,
      contrast: resolved.contrast,
      themeStudioUrl: buildThemeStudioUrl(resolved),
      availablePresets: THEME_PRESETS.map((p) => ({ slug: p.slug, name: p.name })),
      availableFonts: THEME_FONTS.map((f) => f.id),
      availableRadii: [...THEME_RADII],
      availableDensities: THEME_DENSITIES.map((d) => d.id),
      availableContrasts: [...THEME_CONTRASTS],
      tokensBlock: generateThemeTokensBlock(resolved),
      fullCss: generateFullTailwindCss(resolved),
      note: 'Append tokensBlock into an existing src/tailwind.css (after @import "tailwindcss"), or use set_theme on local stdio MCP to write it automatically.',
    });
  } catch (err: any) {
    return failJson(err.message || String(err));
  }
}
