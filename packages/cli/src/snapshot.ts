import fs from 'fs';
import path from 'path';
import { hashContent } from './lockfile';
import { isSafeFileName } from './path-safety';
import { LEGACY_SNAPSHOT_ROOT, SNAPSHOT_ROOT } from './paths';

function isSafeScope(scope: string): boolean {
  return /^[a-zA-Z0-9._-]+$/.test(scope) && scope !== '.' && scope !== '..';
}

function componentSnapshotDir(component: string, root: string, projectScope?: string, cwd = process.cwd()): string {
  if (projectScope && isSafeScope(projectScope)) {
    return path.resolve(cwd, root, '_projects', projectScope, component);
  }
  return path.resolve(cwd, root, component);
}

function snapshotPath(component: string, file: string, root: string, projectScope?: string): string {
  return path.resolve(componentSnapshotDir(component, root, projectScope), file);
}

/** Persist the installed (ancestor) bytes so later conflicts can 3-way merge. */
export function writeSnapshot(
  component: string,
  file: string,
  content: string,
  projectScope?: string
): void {
  if (!isSafeFileName(file) || !isSafeFileName(component)) return;
  if (projectScope && !isSafeScope(projectScope)) return;
  const dest = snapshotPath(component, file, SNAPSHOT_ROOT, projectScope);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, content, 'utf8');
}

export function readSnapshot(
  component: string,
  file: string,
  expectedHash?: string,
  projectScope?: string
): string | undefined {
  for (const root of [SNAPSHOT_ROOT, LEGACY_SNAPSHOT_ROOT]) {
    const dest = snapshotPath(component, file, root, projectScope);
    if (!fs.existsSync(dest)) continue;
    const content = fs.readFileSync(dest, 'utf8');
    if (expectedHash && hashContent(content) !== expectedHash) continue;
    return content;
  }
  return undefined;
}

/** Remove stored install snapshots for a component when `remove` uninstalls it. */
export function deleteSnapshot(
  component: string,
  projectScope?: string,
  cwd = process.cwd()
): boolean {
  if (!isSafeFileName(component)) return false;
  if (projectScope && !isSafeScope(projectScope)) return false;
  let removed = false;
  for (const root of [SNAPSHOT_ROOT, LEGACY_SNAPSHOT_ROOT]) {
    const dir = componentSnapshotDir(component, root, projectScope, cwd);
    if (fs.existsSync(dir)) {
      fs.rmSync(dir, { recursive: true, force: true });
      removed = true;
    }
  }
  return removed;
}
