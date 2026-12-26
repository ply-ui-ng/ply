import fs from 'fs';
import path from 'path';
import { ora, prompts } from '../vendor';
import { canonicalComponentName } from '../aliases';
import { CLI_NPX } from '../brand';
import { readConfig } from '../config';
import { hashContent, readLockFile, writeLockFile } from '../lockfile';
import { RegistryIndexEntry, fetchIndex, isSafeItemName } from '../registry';
import { deleteSnapshot } from '../snapshot';

export interface RemoveOptions {
  cwd?: string;
  project?: string;
  yes?: boolean;
  force?: boolean;
  dryRun?: boolean;
}

function isStrictSubpath(parent: string, child: string): boolean {
  const rel = path.relative(parent, child);
  return Boolean(rel) && !rel.startsWith('..') && !path.isAbsolute(rel);
}

function discoverInstalledSet(componentsRoot: string, trackedNames: string[]): Set<string> {
  const installed = new Set<string>(trackedNames);
  if (fs.existsSync(componentsRoot)) {
    try {
      for (const entry of fs.readdirSync(componentsRoot, { withFileTypes: true })) {
        if (entry.isDirectory() && isSafeItemName(entry.name)) {
          installed.add(entry.name);
        }
      }
    } catch {
      // Fall back to lockfile names when directory cannot be listed.
    }
  }
  return installed;
}

function hasLocalEdits(
  componentDir: string,
  trackedFiles: Record<string, string> | undefined
): boolean {
  if (!trackedFiles || !fs.existsSync(componentDir)) return false;
  for (const [relFile, expectedHash] of Object.entries(trackedFiles)) {
    const abs = path.join(componentDir, relFile);
    if (!fs.existsSync(abs)) continue;
    try {
      const actualHash = hashContent(fs.readFileSync(abs, 'utf8'));
      if (actualHash !== expectedHash) return true;
    } catch {
      return true;
    }
  }
  return false;
}

export async function remove(components: string[], options: RemoveOptions = {}): Promise<void> {
  const cwd = options.cwd || process.cwd();
  let names = (components || []).map((n) => n.trim()).filter(Boolean);
  names = names.map((name) => {
    const canonical = canonicalComponentName(name);
    if (canonical !== name) {
      console.log(`ℹ ${name} → ${canonical}`);
    }
    return canonical;
  });
  names = [...new Set(names)];

  if (!names.length) {
    console.error(`✖ Specify at least one component to remove (e.g. "${CLI_NPX} remove card").`);
    process.exitCode = 1;
    return;
  }

  for (const name of names) {
    if (!isSafeItemName(name)) {
      console.error(`✖ Invalid component name: '${name}'.`);
      process.exitCode = 1;
      return;
    }
  }

  const config = readConfig({ cwd, project: options.project });
  if (!config) {
    process.exitCode = 1;
    return;
  }

  const componentsRoot = path.resolve(cwd, config.aliases.components);
  const lock = readLockFile(config.projectScope, cwd);
  const trackedNames = Object.keys(lock.components);
  const installed = discoverInstalledSet(componentsRoot, trackedNames);

  const missing = names.filter((n) => !installed.has(n));
  if (missing.length) {
    console.error(`✖ Component(s) not installed: ${missing.join(', ')}`);
    if (installed.size) {
      console.error(`  Installed components: ${[...installed].sort().join(', ')}`);
    }
    process.exitCode = 1;
    return;
  }

  // Inspect registryDependencies of remaining installed components unless --force bypasses the check.
  let index: RegistryIndexEntry[] | null = null;
  const remainingInstalled = [...installed].filter((n) => !names.includes(n));
  if (remainingInstalled.length > 0) {
    const spinner = ora('Checking component dependency graph...').start();
    try {
      index = await fetchIndex();
      spinner.stop();
    } catch (err: any) {
      spinner.stop();
      if (!options.force) {
        console.error(
          `✖ Could not load registry dependency graph (${err.message}). Re-run online or pass --force to remove anyway.`
        );
        process.exitCode = 1;
        return;
      }
      console.warn(`⚠ Could not verify reverse dependencies (${err.message}); proceeding because --force was set.`);
    }
  }

  if (index && remainingInstalled.length > 0) {
    const byName = new Map(index.map((entry) => [entry.name, entry]));
    const dependentsByTarget = new Map<string, string[]>();

    for (const other of remainingInstalled) {
      const deps = byName.get(other)?.registryDependencies ?? [];
      for (const target of names) {
        if (deps.includes(target)) {
          const list = dependentsByTarget.get(target) ?? [];
          list.push(other);
          dependentsByTarget.set(target, list);
        }
      }
    }

    if (dependentsByTarget.size > 0 && !options.force) {
      for (const [target, dependents] of dependentsByTarget) {
        console.error(
          `✖ Cannot remove '${target}': still depended on by installed component(s): ${dependents.sort().join(', ')}.`
        );
      }
      const allTogether = [...new Set([...names, ...[...dependentsByTarget.values()].flat()])].join(' ');
      console.error(`  Remove them together ("${CLI_NPX} remove ${allTogether}") or pass --force.`);
      process.exitCode = 1;
      return;
    }

    if (dependentsByTarget.size > 0 && options.force) {
      for (const [target, dependents] of dependentsByTarget) {
        console.warn(
          `⚠ Removing '${target}' even though ${dependents.sort().join(', ')} depend(s) on it (--force).`
        );
      }
    }
  }

  const toRemove: string[] = [];
  for (const name of names) {
    const targetDir = path.join(componentsRoot, name);
    if (!isStrictSubpath(componentsRoot, targetDir)) {
      console.error(`✖ Refusing to delete unsafe path for '${name}'.`);
      process.exitCode = 1;
      return;
    }

    if (!options.yes && !options.force && !options.dryRun && process.stdin.isTTY && process.stdout.isTTY) {
      const edited = hasLocalEdits(targetDir, lock.components[name]?.files);
      const rel = path.relative(cwd, targetDir);
      const res = await prompts({
        type: 'confirm',
        name: 'confirm',
        message: edited
          ? `Remove ${rel} (contains local edits)?`
          : `Remove ${rel}?`,
        initial: !edited,
      });
      if (!res.confirm) {
        console.log(`  Skipped ${name}.`);
        continue;
      }
    }

    toRemove.push(name);
  }

  if (!toRemove.length) {
    console.log('Nothing removed.');
    return;
  }

  if (options.dryRun) {
    for (const name of toRemove) {
      const targetDir = path.join(componentsRoot, name);
      if (fs.existsSync(targetDir)) {
        console.log(`[dry-run] DELETE ${path.relative(cwd, targetDir).replace(/\\/g, '/')}`);
      }
      if (name in lock.components) {
        console.log(`[dry-run] UNTRACK ${name} from lockfile & snapshots`);
      }
    }
    return;
  }

  let lockChanged = false;
  const removed: string[] = [];

  for (const name of toRemove) {
    const targetDir = path.join(componentsRoot, name);
    if (fs.existsSync(targetDir)) {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }
    deleteSnapshot(name, config.projectScope, cwd);
    if (name in lock.components) {
      delete lock.components[name];
      lockChanged = true;
    }
    removed.push(name);
    console.log(`✔ Removed ${name} (${path.relative(cwd, targetDir).replace(/\\/g, '/')})`);
  }

  if (lockChanged) {
    writeLockFile(lock, config.projectScope, cwd);
  }

  console.log(
    `\n✔ Removed ${removed.length} ${removed.length === 1 ? 'component' : 'components'}: ${removed.join(', ')}`
  );
}
