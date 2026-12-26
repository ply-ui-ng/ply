import { describe, expect, it } from 'vitest';
import { SchematicTree, ngAdd } from './index';

class MemoryTree implements SchematicTree {
  private readonly files = new Map<string, Buffer>();

  constructor(initial: Record<string, string> = {}) {
    for (const [k, v] of Object.entries(initial)) {
      this.files.set(this.norm(k), Buffer.from(v, 'utf8'));
    }
  }

  private norm(p: string): string {
    return p.replace(/\\/g, '/').replace(/^\/+/, '');
  }

  exists(filePath: string): boolean {
    return this.files.has(this.norm(filePath));
  }

  read(filePath: string): Buffer | null {
    return this.files.get(this.norm(filePath)) ?? null;
  }

  create(filePath: string, content: Buffer | string): void {
    const k = this.norm(filePath);
    if (this.files.has(k)) throw new Error(`File already exists: ${k}`);
    this.files.set(k, Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8'));
  }

  overwrite(filePath: string, content: Buffer | string): void {
    const k = this.norm(filePath);
    if (!this.files.has(k)) throw new Error(`File does not exist: ${k}`);
    this.files.set(k, Buffer.isBuffer(content) ? content : Buffer.from(content, 'utf8'));
  }

  readText(filePath: string): string {
    const buf = this.read(filePath);
    if (!buf) throw new Error(`Missing file: ${filePath}`);
    return buf.toString('utf8');
  }
}

describe('ngAdd schematic', () => {
  it('initializes ply-ui.json, ply-ui.css, Tailwind @source, theme tokens, and editor kit in a virtual Tree', async () => {
    const tree = new MemoryTree({
      'angular.json': JSON.stringify({
        projects: {
          web: {
            projectType: 'application',
            sourceRoot: 'src',
            architect: {
              build: {
                options: {
                  assets: ['public'],
                  styles: ['src/tailwind.css', 'src/styles.scss'],
                },
              },
            },
          },
          admin: {
            projectType: 'application',
            root: 'projects/admin',
            sourceRoot: 'projects/admin/src',
            architect: {
              build: {
                options: {
                  assets: ['projects/admin/public'],
                  styles: ['projects/admin/src/tailwind.css', 'projects/admin/src/styles.scss'],
                },
              },
            },
          },
        },
      }),
      'projects/admin/src/tailwind.css': '@import "tailwindcss";\n',
      'projects/admin/src/styles.scss': 'body { margin: 0; }\n',
    });

    const rule = ngAdd({ project: 'admin', theme: 'supabase', skipIcons: true });
    await rule(tree);

    const cfg = JSON.parse(tree.readText('ply-ui.json'));
    expect(cfg.aliases.components).toBe('projects/admin/src/app/components');
    expect(cfg.projects.admin.aliases.components).toBe('projects/admin/src/app/components');
    expect(tree.exists('ply-ui-lock.json')).toBe(true);
    expect(tree.exists('projects/admin/src/ply-ui.css')).toBe(true);
    expect(tree.readText('projects/admin/src/styles.scss')).toContain("@import './ply-ui.css';");

    const tw = tree.readText('projects/admin/src/tailwind.css');
    expect(tw).toContain('@source "./app/components";');
    expect(tw).toContain('Ply theme (supabase)');
    expect(tree.exists('.cursor/rules/ply-ui.mdc')).toBe(true);
    expect(tree.exists('.agents/skills/ply-ui-design/SKILL.md')).toBe(true);
  });
});
