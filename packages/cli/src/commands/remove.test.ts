import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { hashContent, readLockFile, writeLockFile } from '../lockfile';

vi.mock('../registry', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../registry')>();
  return {
    ...actual,
    fetchIndex: vi.fn(async () => [
      {
        name: 'button',
        tier: 'free',
        category: 'component',
        description: '',
        usage: '',
        keywords: [],
        dependencies: [],
        registryDependencies: [],
      },
      {
        name: 'dialog',
        tier: 'free',
        category: 'component',
        description: '',
        usage: '',
        keywords: [],
        dependencies: [],
        registryDependencies: ['button'],
      },
    ]),
  };
});

import { remove } from './remove';

function setupWorkspace(): string {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'ply-ui-remove-'));
  fs.writeFileSync(
    path.join(cwd, 'ply-ui.json'),
    JSON.stringify({ aliases: { components: 'src/app/components' } }),
    'utf8'
  );
  for (const name of ['button', 'dialog']) {
    const compDir = path.join(cwd, 'src/app/components', name);
    fs.mkdirSync(compDir, { recursive: true });
    fs.writeFileSync(path.join(compDir, `${name}.ts`), `export class ${name} {}`, 'utf8');
    const snapDir = path.join(cwd, '.ply-ui/snapshots', name);
    fs.mkdirSync(snapDir, { recursive: true });
    fs.writeFileSync(path.join(snapDir, `${name}.ts`), `export class ${name} {}`, 'utf8');
  }
  writeLockFile(
    {
      version: 1,
      components: {
        button: {
          tier: 'free',
          installedAt: '2026-01-01T00:00:00.000Z',
          files: { 'button.ts': hashContent('export class button {}') },
        },
        dialog: {
          tier: 'free',
          installedAt: '2026-01-01T00:00:00.000Z',
          files: { 'dialog.ts': hashContent('export class dialog {}') },
        },
      },
    },
    undefined,
    cwd
  );
  return cwd;
}

describe('remove command', () => {
  beforeEach(() => {
    process.exitCode = 0;
  });

  afterEach(() => {
    process.exitCode = 0;
  });

  it('refuses to remove a component still required by another installed component unless --force is passed', async () => {
    const cwd = setupWorkspace();
    await remove(['button'], { cwd, yes: true });
    expect(process.exitCode).toBe(1);
    expect(fs.existsSync(path.join(cwd, 'src/app/components/button'))).toBe(true);

    process.exitCode = 0;
    await remove(['button'], { cwd, yes: true, force: true });
    expect(process.exitCode).toBe(0);
    expect(fs.existsSync(path.join(cwd, 'src/app/components/button'))).toBe(false);
    expect(fs.existsSync(path.join(cwd, '.ply-ui/snapshots/button'))).toBe(false);
    const lock = readLockFile(undefined, cwd);
    expect(lock.components.button).toBeUndefined();
    expect(lock.components.dialog).toBeDefined();
  });

  it('leaves files, snapshots, and lockfile untouched under --dry-run', async () => {
    const cwd = setupWorkspace();
    await remove(['dialog'], { cwd, yes: true, dryRun: true });
    expect(process.exitCode).toBe(0);
    expect(fs.existsSync(path.join(cwd, 'src/app/components/dialog'))).toBe(true);
    expect(fs.existsSync(path.join(cwd, '.ply-ui/snapshots/dialog'))).toBe(true);
    expect(readLockFile(undefined, cwd).components.dialog).toBeDefined();
  });

  it('removes dependent and dependency cleanly when uninstalled together', async () => {
    const cwd = setupWorkspace();
    await remove(['button', 'dialog'], { cwd, yes: true });
    expect(process.exitCode).toBe(0);
    expect(fs.existsSync(path.join(cwd, 'src/app/components/button'))).toBe(false);
    expect(fs.existsSync(path.join(cwd, 'src/app/components/dialog'))).toBe(false);
    expect(Object.keys(readLockFile(undefined, cwd).components)).toEqual([]);
  });
});
