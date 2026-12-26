import fs from 'fs';
import crypto from 'crypto';
import { LOCKFILE_NAME, lockfilePath } from './paths';

export { LOCKFILE_NAME };
const LOCKFILE_VERSION = 1;

export interface LockComponent {
  tier: 'free' | 'pro';
  installedAt: string;
  /** relative file path (as installed) -> sha256 of the content fetched from the registry */
  files: Record<string, string>;
}

export interface LockFile {
  version: number;
  components: Record<string, LockComponent>;
  /** Optional per-project component maps for secondary apps in a monorepo (`--project <name>`). */
  projects?: Record<string, Record<string, LockComponent>>;
}

export function hashContent(content: string): string {
  return crypto.createHash('sha256').update(content, 'utf8').digest('hex');
}

function readRawLockFile(cwd = process.cwd()): LockFile {
  const p = lockfilePath(cwd);
  if (!fs.existsSync(p)) {
    return { version: LOCKFILE_VERSION, components: {} };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(p, 'utf8'));
    if (parsed && typeof parsed === 'object' && parsed.components) {
      return {
        version: parsed.version ?? LOCKFILE_VERSION,
        components: parsed.components,
        ...(parsed.projects && typeof parsed.projects === 'object' ? { projects: parsed.projects } : {}),
      };
    }
  } catch {
    // fall through to a fresh lockfile — better to start clean than crash on a corrupt file
  }
  return { version: LOCKFILE_VERSION, components: {} };
}

export function readLockFile(projectScope?: string, cwd = process.cwd()): LockFile {
  const raw = readRawLockFile(cwd);
  if (!projectScope) {
    return raw;
  }
  return {
    version: raw.version,
    components: { ...(raw.projects?.[projectScope] ?? {}) },
    projects: raw.projects,
  };
}

export function writeLockFile(lock: LockFile, projectScope?: string, cwd = process.cwd()): void {
  if (!projectScope) {
    const out: LockFile = {
      version: lock.version ?? LOCKFILE_VERSION,
      components: lock.components,
      ...(lock.projects && Object.keys(lock.projects).length ? { projects: lock.projects } : {}),
    };
    fs.writeFileSync(lockfilePath(cwd), JSON.stringify(out, null, 2) + '\n', 'utf8');
    return;
  }

  const raw = readRawLockFile(cwd);
  const projects = { ...(raw.projects ?? {}) };
  projects[projectScope] = lock.components;
  const out: LockFile = {
    version: raw.version ?? LOCKFILE_VERSION,
    components: raw.components,
    projects,
  };
  fs.writeFileSync(lockfilePath(cwd), JSON.stringify(out, null, 2) + '\n', 'utf8');
}

/** Record (or overwrite) the installed-file hashes for one component. */
export function recordComponent(
  lock: LockFile,
  name: string,
  tier: 'free' | 'pro',
  files: { name: string; content: string }[]
): void {
  const fileHashes: Record<string, string> = {};
  for (const f of files) {
    fileHashes[f.name] = hashContent(f.content);
  }
  lock.components[name] = {
    tier,
    installedAt: new Date().toISOString(),
    files: fileHashes,
  };
}
