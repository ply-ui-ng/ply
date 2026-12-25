import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { THEME_BLOCK_END, THEME_BLOCK_START } from '../theme';
import { getThemeCss } from './get-theme-css';
import { setTheme } from './set-theme';
import { getRecipe } from './get-recipe';

const tempDirs: string[] = [];

function makeTempProject(): string {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ply-mcp-theme-'));
  tempDirs.push(dir);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  return dir;
}

afterEach(() => {
  while (tempDirs.length) {
    const dir = tempDirs.pop();
    if (dir) fs.rmSync(dir, { recursive: true, force: true });
  }
});

describe('get_theme_css and set_theme tools', () => {
  it('generates Tailwind v4 @theme and :root tokens for curated presets and custom options', async () => {
    const res = await getThemeCss({
      preset: 'supabase',
      radius: 'lg',
      density: 'compact',
      contrast: 'strong',
      font: 'inter',
    });
    expect(res.isError).toBeUndefined();
    const payload = res.structuredContent as Record<string, any>;
    expect(payload.ok).toBe(true);
    expect(payload.preset).toBe('supabase');
    expect(payload.radius).toBe('0.75rem');
    expect(payload.tokensBlock).toContain(THEME_BLOCK_START);
    expect(payload.tokensBlock).toContain('--ply-brand: rgb(36 180 126);');
    expect(payload.tokensBlock).toContain('--spacing: 0.22rem;');
    expect(payload.themeStudioUrl).toContain('theme=supabase');
    expect(payload.themeStudioUrl).toContain('radius=0.75');
  });

  it('idempotently writes and replaces the theme block in src/tailwind.css without duplicating @import', async () => {
    const cwd = makeTempProject();
    const cssPath = path.join(cwd, 'src', 'tailwind.css');
    fs.writeFileSync(
      cssPath,
      '@import "tailwindcss";\n@source "../src/**/*.{html,ts}";\n',
      'utf8'
    );

    const first = await setTheme({ cwd, preset: 'linear', radius: '0.3rem' });
    expect(first.isError).toBeUndefined();
    expect((first.structuredContent as any).replaced).toBe(false);

    const afterFirst = fs.readFileSync(cssPath, 'utf8');
    expect(afterFirst.match(/@import "tailwindcss"/g)).toHaveLength(1);
    expect(afterFirst).toContain('Ply theme (linear)');
    expect(afterFirst).toContain('--ply-radius: 0.3rem;');

    const second = await setTheme({ cwd, preset: 'tokyo-night', radius: '0.75rem' });
    expect(second.isError).toBeUndefined();
    expect((second.structuredContent as any).replaced).toBe(true);

    const afterSecond = fs.readFileSync(cssPath, 'utf8');
    expect(afterSecond.match(/@import "tailwindcss"/g)).toHaveLength(1);
    expect(afterSecond).not.toContain('Ply theme (linear)');
    expect(afterSecond).toContain('Ply theme (tokyo-night)');
    expect(afterSecond).toContain('--ply-radius: 0.75rem;');
    expect(afterSecond.match(/\/\* ply-theme:start \*\//g)).toHaveLength(1);
  });

  it('rejects path traversal in cssFile', async () => {
    const cwd = makeTempProject();
    const res = await setTheme({ cwd, cssFile: '../outside.css', preset: 'nord' });
    expect(res.isError).toBe(true);
    expect((res.structuredContent as any).error).toMatch(/inside the project root/);
  });
});

describe('get_recipe tool', () => {
  it('lists all available multi-component blueprints when recipe is omitted', async () => {
    const res = await getRecipe({});
    expect(res.isError).toBeUndefined();
    const payload = res.structuredContent as Record<string, any>;
    expect(payload.ok).toBe(true);
    expect(payload.recipes.map((r: any) => r.slug)).toEqual(
      expect.arrayContaining([
        'ops-data-table',
        'saas-settings',
        'auth-login-signup',
        'ai-chat-copilot',
        'dashboard-shell',
      ])
    );
  });

  it('returns the full blueprint with installCommand and anti-footgun rules for a slug', async () => {
    const res = await getRecipe({ recipe: 'saas-settings' });
    expect(res.isError).toBeUndefined();
    const payload = res.structuredContent as Record<string, any>;
    expect(payload.slug).toBe('saas-settings');
    expect(payload.installCommand).toContain('npx ply-ui-cli add');
    expect(payload.rules.join(' ')).toContain('ply-input-group');
    expect(payload.templateExample).toContain('<ply-combobox');
  });

  it('returns an error with availableRecipes for unknown slugs', async () => {
    const res = await getRecipe({ recipe: 'nonexistent-blueprint' });
    expect(res.isError).toBe(true);
    expect((res.structuredContent as any).availableRecipes).toContain('ops-data-table');
  });
});
