/**
 * Pure Tailwind v4 + Ply theme token generator.
 * Shared logic with Theme Studio (https://ply-ui.com/theme/); zero Node I/O so
 * it bundles cleanly on Cloudflare Workers (hosted catalog MCP) and Node stdio.
 */
import { SITE_URL } from './registry';

export type ThemeRadius = '0' | '0.3rem' | '0.5rem' | '0.75rem' | '1.0rem';
export type ThemeFontId = 'system' | 'inter' | 'ibm-plex' | 'outfit' | 'source-serif';
export type ThemeDensityId = 'compact' | 'comfortable' | 'spacious';
export type ThemeContrast = 'subtle' | 'default' | 'strong';

export interface ThemePreset {
  name: string;
  slug: string;
  colors: Record<string, string>;
}

export interface ThemeFont {
  id: ThemeFontId;
  name: string;
  cssFamily: string;
  href?: string;
}

export interface ThemeDensity {
  id: ThemeDensityId;
  name: string;
  spacing: string;
}

export interface ThemeOptionsInput {
  preset?: string | null;
  hue?: number | string | null;
  radius?: string | null;
  font?: string | null;
  density?: string | null;
  contrast?: string | null;
}

export interface ResolvedThemeOptions {
  preset: ThemePreset;
  hue: number | null;
  radius: ThemeRadius;
  font: ThemeFont;
  density: ThemeDensity;
  contrast: ThemeContrast;
}

export const THEME_BLOCK_START = '/* ply-theme:start */';
export const THEME_BLOCK_END = '/* ply-theme:end */';

export const THEME_RADII: readonly ThemeRadius[] = ['0', '0.3rem', '0.5rem', '0.75rem', '1.0rem'];

export const THEME_FONTS: readonly ThemeFont[] = [
  {
    id: 'system',
    name: 'System',
    cssFamily: 'ui-sans-serif, system-ui, sans-serif',
  },
  {
    id: 'inter',
    name: 'Inter',
    cssFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
    href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap',
  },
  {
    id: 'ibm-plex',
    name: 'IBM Plex',
    cssFamily: '"IBM Plex Sans", ui-sans-serif, system-ui, sans-serif',
    href: 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans:wght@400;500;600;700&display=swap',
  },
  {
    id: 'outfit',
    name: 'Outfit',
    cssFamily: 'Outfit, ui-sans-serif, system-ui, sans-serif',
    href: 'https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700&display=swap',
  },
  {
    id: 'source-serif',
    name: 'Source Serif',
    cssFamily: '"Source Serif 4", ui-serif, Georgia, serif',
    href: 'https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;600;700&display=swap',
  },
];

export const THEME_DENSITIES: readonly ThemeDensity[] = [
  { id: 'compact', name: 'Compact', spacing: '0.22rem' },
  { id: 'comfortable', name: 'Comfortable', spacing: '0.25rem' },
  { id: 'spacious', name: 'Spacious', spacing: '0.28rem' },
];

export const THEME_CONTRASTS: readonly ThemeContrast[] = ['subtle', 'default', 'strong'];

export const THEME_PRESETS: readonly ThemePreset[] = [
  {
    name: 'Blue',
    slug: 'blue',
    colors: {
      '50': '239 246 255',
      '100': '219 234 254',
      '200': '191 219 254',
      '300': '147 197 253',
      '400': '96 165 250',
      '500': '59 130 246',
      '600': '37 99 235',
      '700': '29 78 216',
      '800': '30 64 175',
      '900': '30 58 138',
      '950': '23 37 84',
    },
  },
  {
    name: 'Violet',
    slug: 'violet',
    colors: {
      '50': '245 243 255',
      '100': '237 233 254',
      '200': '221 214 254',
      '300': '196 181 253',
      '400': '167 139 250',
      '500': '139 92 246',
      '600': '124 58 237',
      '700': '109 40 217',
      '800': '91 33 182',
      '900': '76 29 149',
      '950': '46 16 101',
    },
  },
  {
    name: 'Emerald',
    slug: 'emerald',
    colors: {
      '50': '236 253 245',
      '100': '209 250 229',
      '200': '167 243 208',
      '300': '110 231 183',
      '400': '52 211 153',
      '500': '16 185 129',
      '600': '5 150 105',
      '700': '4 120 87',
      '800': '6 95 70',
      '900': '6 78 59',
      '950': '2 44 34',
    },
  },
  {
    name: 'Rose',
    slug: 'rose',
    colors: {
      '50': '255 241 242',
      '100': '255 228 230',
      '200': '254 205 211',
      '300': '253 164 175',
      '400': '251 113 133',
      '500': '244 63 94',
      '600': '225 29 72',
      '700': '190 18 60',
      '800': '159 18 57',
      '900': '136 19 55',
      '950': '76 5 25',
    },
  },
  {
    name: 'Orange',
    slug: 'orange',
    colors: {
      '50': '255 247 237',
      '100': '255 237 213',
      '200': '254 215 170',
      '300': '253 186 116',
      '400': '251 146 60',
      '500': '249 115 22',
      '600': '234 88 12',
      '700': '194 65 12',
      '800': '154 52 18',
      '900': '124 45 18',
      '950': '67 20 7',
    },
  },
  {
    name: 'Supabase Emerald',
    slug: 'supabase',
    colors: {
      '50': '236 253 245',
      '100': '209 250 229',
      '200': '167 243 208',
      '300': '110 231 183',
      '400': '62 207 142',
      '500': '62 207 142',
      '600': '36 180 126',
      '700': '4 120 87',
      '800': '6 95 70',
      '900': '6 78 59',
      '950': '2 44 34',
    },
  },
  {
    name: 'Linear Zinc',
    slug: 'linear',
    colors: {
      '50': '250 250 250',
      '100': '244 244 245',
      '200': '228 228 231',
      '300': '212 212 216',
      '400': '161 161 170',
      '500': '113 113 122',
      '600': '82 82 91',
      '700': '63 63 70',
      '800': '39 39 42',
      '900': '24 24 27',
      '950': '9 9 11',
    },
  },
  {
    name: 'Tokyo Night',
    slug: 'tokyo-night',
    colors: {
      '50': '236 240 252',
      '100': '220 228 250',
      '200': '186 204 247',
      '300': '154 180 244',
      '400': '122 162 247',
      '500': '90 130 230',
      '600': '62 98 204',
      '700': '48 76 168',
      '800': '36 56 128',
      '900': '28 42 96',
      '950': '18 26 64',
    },
  },
  {
    name: 'Vercel Monochrome',
    slug: 'vercel',
    colors: {
      '50': '250 250 250',
      '100': '244 244 245',
      '200': '228 228 231',
      '300': '212 212 216',
      '400': '161 161 170',
      '500': '82 82 91',
      '600': '24 24 27',
      '700': '9 9 11',
      '800': '9 9 11',
      '900': '0 0 0',
      '950': '0 0 0',
    },
  },
  {
    name: 'Catppuccin Macchiato',
    slug: 'catppuccin',
    colors: {
      '50': '248 244 252',
      '100': '240 230 250',
      '200': '226 208 246',
      '300': '210 180 242',
      '400': '198 160 246',
      '500': '174 128 232',
      '600': '148 96 210',
      '700': '122 72 180',
      '800': '96 56 148',
      '900': '72 42 112',
      '950': '46 24 72',
    },
  },
  {
    name: 'Nord',
    slug: 'nord',
    colors: {
      '50': '236 242 248',
      '100': '216 228 240',
      '200': '180 204 224',
      '300': '148 180 208',
      '400': '129 161 193',
      '500': '94 129 172',
      '600': '76 110 150',
      '700': '58 90 128',
      '800': '46 72 104',
      '900': '36 54 80',
      '950': '24 36 56',
    },
  },
];

const SHADE_SL: Record<string, [number, number]> = {
  '50': [96, 97],
  '100': [93, 94],
  '200': [86, 88],
  '300': [78, 77],
  '400': [72, 64],
  '500': [70, 55],
  '600': [66, 47],
  '700': [64, 39],
  '800': [58, 31],
  '900': [50, 24],
  '950': [45, 15],
};

const CONTRAST_SLATE: Record<Exclude<ThemeContrast, 'default'>, Record<string, string>> = {
  subtle: {
    '200': '241 245 249',
    '300': '226 232 240',
    '600': '148 163 184',
    '700': '100 116 139',
  },
  strong: {
    '200': '203 213 225',
    '300': '148 163 184',
    '600': '71 85 105',
    '700': '51 65 85',
  },
};

function hslToRgb(h: number, s: number, l: number): string {
  const sat = s / 100;
  const lig = l / 100;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const color = lig - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * color);
  };
  return `${f(0)} ${f(8)} ${f(4)}`;
}

export function scaleFromHue(hue: number): Record<string, string> {
  const h = ((hue % 360) + 360) % 360;
  const colors: Record<string, string> = {};
  for (const [shade, [s, l]] of Object.entries(SHADE_SL)) {
    colors[shade] = hslToRgb(h, s, l);
  }
  return colors;
}

export function findThemePreset(nameOrSlug?: string | null): ThemePreset | null {
  const key = (nameOrSlug ?? '').trim().toLowerCase();
  if (!key) return THEME_PRESETS[0];
  return THEME_PRESETS.find((p) => p.slug === key || p.name.toLowerCase() === key) ?? null;
}

export function resolveThemeOptions(input: ThemeOptionsInput = {}): ResolvedThemeOptions {
  const preset = findThemePreset(input.preset);
  if (!preset) {
    const valid = THEME_PRESETS.map((p) => p.slug).join(', ');
    throw new Error(`Unknown theme preset: '${input.preset}'. Available presets: ${valid}.`);
  }

  let hue: number | null = null;
  if (input.hue !== undefined && input.hue !== null && input.hue !== '') {
    const n = typeof input.hue === 'number' ? input.hue : Number.parseInt(String(input.hue), 10);
    if (!Number.isFinite(n)) {
      throw new Error(`Invalid hue: '${input.hue}'. Expected a number between 0 and 360.`);
    }
    hue = ((Math.round(n) % 360) + 360) % 360;
  }

  const rawRadius = (input.radius ?? '0.5rem').trim().toLowerCase();
  const radiusAliases: Record<string, ThemeRadius> = {
    none: '0',
    '0': '0',
    sm: '0.3rem',
    '0.3': '0.3rem',
    '0.3rem': '0.3rem',
    md: '0.5rem',
    default: '0.5rem',
    '0.5': '0.5rem',
    '0.5rem': '0.5rem',
    lg: '0.75rem',
    '0.75': '0.75rem',
    '0.75rem': '0.75rem',
    xl: '1.0rem',
    '1': '1.0rem',
    '1rem': '1.0rem',
    '1.0rem': '1.0rem',
  };
  const radius = radiusAliases[rawRadius];
  if (!radius) {
    throw new Error(
      `Invalid radius: '${input.radius}'. Supported values: ${THEME_RADII.join(', ')} (or none/sm/md/lg/xl).`
    );
  }

  const rawFont = (input.font ?? 'system').trim().toLowerCase();
  const font = THEME_FONTS.find((f) => f.id === rawFont || f.name.toLowerCase() === rawFont);
  if (!font) {
    throw new Error(
      `Invalid font: '${input.font}'. Supported fonts: ${THEME_FONTS.map((f) => f.id).join(', ')}.`
    );
  }

  const rawDensity = (input.density ?? 'comfortable').trim().toLowerCase();
  const density = THEME_DENSITIES.find((d) => d.id === rawDensity);
  if (!density) {
    throw new Error(
      `Invalid density: '${input.density}'. Supported densities: ${THEME_DENSITIES.map((d) => d.id).join(', ')}.`
    );
  }

  const rawContrast = (input.contrast ?? 'default').trim().toLowerCase();
  if (!THEME_CONTRASTS.includes(rawContrast as ThemeContrast)) {
    throw new Error(
      `Invalid contrast: '${input.contrast}'. Supported contrasts: ${THEME_CONTRASTS.join(', ')}.`
    );
  }
  const contrast = rawContrast as ThemeContrast;

  return { preset, hue, radius, font, density, contrast };
}

export function generateThemeTokensBlock(resolved: ResolvedThemeOptions): string {
  const colors = resolved.hue != null ? scaleFromHue(resolved.hue) : resolved.preset.colors;
  const shades = Object.keys(THEME_PRESETS[0].colors);
  const blueScale = shades
    .map((shade) => `  --color-blue-${shade}: rgb(${colors[shade]});`)
    .join('\n');
  const slate = resolved.contrast === 'default' ? null : CONTRAST_SLATE[resolved.contrast];
  const slateScale = slate
    ? Object.entries(slate)
        .map(([shade, value]) => `  --color-slate-${shade}: rgb(${value});`)
        .join('\n') + '\n'
    : '';
  const spacing =
    resolved.density.id === 'comfortable' ? '' : `  --spacing: ${resolved.density.spacing};\n`;

  const primary = colors['600'];
  const hover = colors['700'];
  const active = colors['800'];
  const plyScale = shades
    .map((shade) => `  --ply-scale-${shade}: rgb(${colors[shade]});`)
    .join('\n');

  const label = resolved.hue != null ? `custom hue ${resolved.hue}` : resolved.preset.slug;

  return `${THEME_BLOCK_START}
/* Ply theme (${label}) — generated via Ply Theme Studio / MCP */
@theme {
  --font-sans: ${resolved.font.cssFamily};
  --radius-lg: ${resolved.radius};
  --radius-md: calc(var(--radius-lg) - 2px);
  --radius-sm: calc(var(--radius-lg) - 4px);
${spacing}${slateScale}${blueScale}
}

:root {
  --ply-brand: rgb(${primary});
  --ply-brand-hover: rgb(${hover});
  --ply-brand-active: rgb(${active});
  --ply-primary: rgb(${primary});
  --ply-primary-hover: rgb(${hover});
  --ply-primary-active: rgb(${active});
  --ply-primary-foreground: #ffffff;
  --ply-primary-soft: color-mix(in srgb, var(--ply-primary) 14%, transparent);
  --ply-ring: rgb(${primary});
${plyScale}
  --ply-radius: ${resolved.radius};
  --radius: var(--ply-radius);
  --base-primary: var(--ply-primary);
  --base-primary-hover: var(--ply-primary-hover);
  --base-primary-active: var(--ply-primary-active);
  --base-primary-foreground: var(--ply-primary-foreground);
  --base-primary-soft: var(--ply-primary-soft);
  --base-ring: var(--ply-ring);
  --base-radius: var(--ply-radius);
}
${THEME_BLOCK_END}`;
}

export function generateFullTailwindCss(resolved: ResolvedThemeOptions): string {
  return `/* Paste into src/tailwind.css */
@import "tailwindcss";

@source "./**/*.{html,ts}";

${generateThemeTokensBlock(resolved)}
`;
}

export function buildThemeStudioUrl(resolved: ResolvedThemeOptions): string {
  const params = new URLSearchParams();
  if (resolved.preset.slug !== 'blue') params.set('theme', resolved.preset.slug);
  if (resolved.hue != null) params.set('hue', String(resolved.hue));
  if (resolved.radius !== '0.5rem') {
    const r =
      resolved.radius === '0'
        ? '0'
        : resolved.radius === '1.0rem'
          ? '1'
          : resolved.radius.replace('rem', '');
    params.set('radius', r);
  }
  if (resolved.font.id !== 'system') params.set('font', resolved.font.id);
  if (resolved.density.id !== 'comfortable') params.set('density', resolved.density.id);
  if (resolved.contrast !== 'default') params.set('contrast', resolved.contrast);
  const qs = params.toString();
  return `${SITE_URL}/theme/${qs ? `?${qs}` : ''}`;
}

/**
 * Idempotently inserts or replaces the `/* ply-theme:start * / ... /* ply-theme:end * /`
 * block inside an existing Tailwind v4 CSS file.
 */
export function upsertThemeBlock(
  existingCss: string,
  resolved: ResolvedThemeOptions
): { content: string; replaced: boolean } {
  const block = generateThemeTokensBlock(resolved);
  const startIdx = existingCss.indexOf(THEME_BLOCK_START);
  const endIdx = existingCss.indexOf(THEME_BLOCK_END);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    const before = existingCss.slice(0, startIdx).replace(/[ \t]*$/, '');
    const after = existingCss.slice(endIdx + THEME_BLOCK_END.length);
    return {
      content: `${before}${block}${after.startsWith('\n') ? after : `\n${after}`}`,
      replaced: true,
    };
  }

  const trimmed = existingCss.trimEnd();
  if (!trimmed) {
    return { content: generateFullTailwindCss(resolved), replaced: false };
  }
  return {
    content: `${trimmed}\n\n${block}\n`,
    replaced: false,
  };
}
