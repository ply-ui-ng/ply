import { afterEach, describe, expect, it } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { THEME_BLOCK_END, THEME_BLOCK_START } from '../theme';
import { theme } from './theme';

function tempDir(): string {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'ply-ui-theme-'));
}

describe('theme command', () => {
  afterEach(() => {
    process.exitCode = 0;
  });

  it('inserts and then idempotently replaces the ply-theme block in src/tailwind.css', async () => {
    const cwd = tempDir();
    const tw = path.join(cwd, 'src/tailwind.css');
    fs.mkdirSync(path.dirname(tw), { recursive: true });
    fs.writeFileSync(tw, '@import "tailwindcss";\n@source "./app/components";\n', 'utf8');
    fs.writeFileSync(
      path.join(cwd, 'ply-ui.json'),
      JSON.stringify({
        tailwind: { config: 'src/tailwind.css', css: 'src/styles.scss' },
        aliases: { components: 'src/app/components' },
      }),
      'utf8'
    );

    await theme(['supabase'], { cwd, radius: '0.75rem', font: 'inter', yes: true });
    const first = fs.readFileSync(tw, 'utf8');
    expect(first).toContain(THEME_BLOCK_START);
    expect(first).toContain(THEME_BLOCK_END);
    expect(first).toContain('Ply theme (supabase)');
    expect(first).toContain('--radius-lg: 0.75rem;');
    expect(first).toContain('--font-sans: Inter');

    // Second run replaces the block instead of duplicating it.
    await theme(['nord'], { cwd, contrast: 'strong', density: 'compact', yes: true });
    const second = fs.readFileSync(tw, 'utf8');
    expect(second.split(THEME_BLOCK_START).length - 1).toBe(1);
    expect(second).toContain('Ply theme (nord)');
    expect(second).not.toContain('Ply theme (supabase)');
    expect(second).toContain('--spacing: 0.22rem;');
  });

  it('does not touch disk when --dry-run is set', async () => {
    const cwd = tempDir();
    const tw = path.join(cwd, 'src/tailwind.css');
    fs.mkdirSync(path.dirname(tw), { recursive: true });
    const initial = '@import "tailwindcss";\n';
    fs.writeFileSync(tw, initial, 'utf8');

    await theme(['tokyo-night'], { cwd, dryRun: true, yes: true });
    expect(fs.readFileSync(tw, 'utf8')).toBe(initial);
  });

  it('resolves a secondary monorepo project via --project', async () => {
    const cwd = tempDir();
    const adminTw = path.join(cwd, 'apps/admin/src/tailwind.css');
    fs.mkdirSync(path.dirname(adminTw), { recursive: true });
    fs.writeFileSync(adminTw, '@import "tailwindcss";\n', 'utf8');
    fs.writeFileSync(
      path.join(cwd, 'ply-ui.json'),
      JSON.stringify({
        tailwind: { config: 'apps/web/src/tailwind.css', css: 'apps/web/src/styles.scss' },
        aliases: { components: 'apps/web/src/app/components' },
        projects: {
          admin: {
            tailwind: { config: 'apps/admin/src/tailwind.css', css: 'apps/admin/src/styles.scss' },
            aliases: { components: 'apps/admin/src/app/components' },
          },
        },
      }),
      'utf8'
    );

    await theme(['linear'], { cwd, project: 'admin', yes: true });
    expect(fs.readFileSync(adminTw, 'utf8')).toContain('Ply theme (linear)');
  });

  it('sets exitCode = 1 on an unknown preset', async () => {
    const cwd = tempDir();
    await theme(['not-a-preset'], { cwd, yes: true });
    expect(process.exitCode).toBe(1);
  });
});
