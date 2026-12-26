import fs from 'fs';
import path from 'path';

export interface ResolvedWorkspaceProject {
  name: string;
  root: string;
  sourceRoot: string;
  projectType?: string;
  buildOptions?: any;
  origin: 'angular.json' | 'project.json';
  angularJson?: any;
  angularJsonPath?: string;
}

interface DiscoveredNxProject {
  name: string;
  filePath: string;
  dirRel: string;
  json: any;
}

const NX_CONTAINER_DIRS = ['apps', 'libs', 'packages', 'projects'];

function toPosix(filePath: string): string {
  return filePath.replace(/\\/g, '/');
}

function trimSlashes(p: string): string {
  return toPosix(p).replace(/^\/+|\/+$/g, '');
}

function readJsonSafe(filePath: string): any | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

function extractBuildOptions(project: any): any | undefined {
  return project?.architect?.build?.options ?? project?.targets?.build?.options;
}

function hasBuildTarget(project: any): boolean {
  return Boolean(project?.architect?.build ?? project?.targets?.build);
}

function discoverNxProjects(cwd: string): DiscoveredNxProject[] {
  const found: DiscoveredNxProject[] = [];

  const rootProjectPath = path.join(cwd, 'project.json');
  if (fs.existsSync(rootProjectPath)) {
    const json = readJsonSafe(rootProjectPath);
    if (json && typeof json === 'object') {
      found.push({
        name: typeof json.name === 'string' && json.name.trim() ? json.name.trim() : path.basename(cwd),
        filePath: rootProjectPath,
        dirRel: '',
        json,
      });
    }
  }

  for (const container of NX_CONTAINER_DIRS) {
    const containerAbs = path.join(cwd, container);
    if (!fs.existsSync(containerAbs)) continue;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(containerAbs, { withFileTypes: true });
    } catch {
      continue;
    }
    for (const entry of entries) {
      if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
      const firstDir = path.join(containerAbs, entry.name);
      const directProj = path.join(firstDir, 'project.json');
      if (fs.existsSync(directProj)) {
        const json = readJsonSafe(directProj);
        if (json && typeof json === 'object') {
          const dirRel = `${container}/${entry.name}`;
          found.push({
            name: typeof json.name === 'string' && json.name.trim() ? json.name.trim() : entry.name,
            filePath: directProj,
            dirRel,
            json,
          });
        }
        continue;
      }
      // Support 2-level nested Nx folders (e.g. apps/web/admin/project.json).
      let nestedEntries: fs.Dirent[];
      try {
        nestedEntries = fs.readdirSync(firstDir, { withFileTypes: true });
      } catch {
        continue;
      }
      for (const nested of nestedEntries) {
        if (!nested.isDirectory() || nested.name.startsWith('.')) continue;
        const nestedProj = path.join(firstDir, nested.name, 'project.json');
        if (!fs.existsSync(nestedProj)) continue;
        const json = readJsonSafe(nestedProj);
        if (json && typeof json === 'object') {
          const dirRel = `${container}/${entry.name}/${nested.name}`;
          found.push({
            name:
              typeof json.name === 'string' && json.name.trim()
                ? json.name.trim()
                : `${entry.name}-${nested.name}`,
            filePath: nestedProj,
            dirRel,
            json,
          });
        }
      }
    }
  }

  return found;
}

function normalizeProjectRecord(
  name: string,
  project: any,
  fallbackRoot: string,
  origin: 'angular.json' | 'project.json',
  angularJson?: any,
  angularJsonPath?: string
): ResolvedWorkspaceProject {
  const root =
    typeof project?.root === 'string' ? trimSlashes(project.root) : trimSlashes(fallbackRoot);
  const rawSourceRoot = typeof project?.sourceRoot === 'string' ? trimSlashes(project.sourceRoot) : '';
  const sourceRoot = rawSourceRoot || (root ? `${root}/src` : 'src');
  return {
    name,
    root,
    sourceRoot,
    projectType: project?.projectType,
    buildOptions: extractBuildOptions(project),
    origin,
    angularJson,
    angularJsonPath,
  };
}

/**
 * Resolve an Angular CLI (`angular.json`) or Nx (`project.json`) project.
 * Throws when `projectName` is explicitly provided and does not match any workspace project.
 */
export function resolveWorkspaceProject(
  cwd: string,
  projectName?: string
): ResolvedWorkspaceProject | null {
  const requested = projectName?.trim();
  const availableNames = new Set<string>();

  const angularJsonPath = path.resolve(cwd, 'angular.json');
  let angularJson: any = null;
  if (fs.existsSync(angularJsonPath)) {
    angularJson = readJsonSafe(angularJsonPath);
    const projects = angularJson?.projects && typeof angularJson.projects === 'object'
      ? angularJson.projects
      : {};
    const names = Object.keys(projects);
    names.forEach((n) => availableNames.add(n));

    if (requested) {
      if (projects[requested]) {
        return normalizeProjectRecord(
          requested,
          projects[requested],
          '',
          'angular.json',
          angularJson,
          angularJsonPath
        );
      }
    } else if (names.length > 0) {
      const picked =
        names.find((n) => projects[n]?.projectType === 'application' && hasBuildTarget(projects[n])) ||
        names.find((n) => hasBuildTarget(projects[n])) ||
        names[0];
      return normalizeProjectRecord(
        picked,
        projects[picked],
        '',
        'angular.json',
        angularJson,
        angularJsonPath
      );
    }
  }

  const nxProjects = discoverNxProjects(cwd);
  for (const nx of nxProjects) {
    availableNames.add(nx.name);
  }

  if (requested) {
    const matched = nxProjects.find(
      (p) =>
        p.name === requested ||
        p.dirRel === trimSlashes(requested) ||
        path.basename(p.dirRel) === requested
    );
    if (matched) {
      return normalizeProjectRecord(matched.name, matched.json, matched.dirRel, 'project.json');
    }
    const list = [...availableNames].sort();
    throw new Error(
      list.length
        ? `Project "${requested}" not found in workspace. Available projects: ${list.join(', ')}.`
        : `Project "${requested}" not found (no angular.json or Nx project.json discovered in ${cwd}).`
    );
  }

  if (nxProjects.length > 0) {
    const picked =
      nxProjects.find((p) => p.json?.projectType === 'application' && hasBuildTarget(p.json)) ||
      nxProjects.find((p) => hasBuildTarget(p.json)) ||
      nxProjects[0];
    return normalizeProjectRecord(picked.name, picked.json, picked.dirRel, 'project.json');
  }

  return null;
}

/**
 * Determine where icon sprites (`icons.svg`, `icons-filled.svg`) should live
 * for the resolved project and whether `angular.json` needs explicit asset globs.
 */
export function resolveProjectAssetsTarget(
  cwd: string,
  resolved: ResolvedWorkspaceProject | null,
  spriteNames: readonly string[]
): {
  assetsDir: string;
  assetsRel: string;
  updatedAngularJson: any | null;
} {
  const sourceAssetsRel = resolved ? `${resolved.sourceRoot}/assets` : 'src/assets';
  const publicRel = resolved?.root ? `${resolved.root}/public` : 'public';
  const publicAssetsRel = `${publicRel}/assets`;

  const buildOptions = resolved?.buildOptions;
  if (!buildOptions) {
    return {
      assetsDir: path.resolve(cwd, sourceAssetsRel),
      assetsRel: sourceAssetsRel,
      updatedAngularJson: null,
    };
  }

  const assets: any[] = Array.isArray(buildOptions.assets) ? buildOptions.assets : [];
  const matchesInput = (candidate: string) =>
    assets.some(
      (a) =>
        (typeof a === 'string' && trimSlashes(a) === trimSlashes(candidate)) ||
        (typeof a === 'object' && typeof a?.input === 'string' && trimSlashes(a.input) === trimSlashes(candidate))
    );

  if (matchesInput(sourceAssetsRel) || matchesInput('src/assets')) {
    const rel = matchesInput(sourceAssetsRel) ? sourceAssetsRel : 'src/assets';
    return {
      assetsDir: path.resolve(cwd, rel),
      assetsRel: rel,
      updatedAngularJson: null,
    };
  }

  if (matchesInput(publicRel) || matchesInput('public')) {
    const rel = matchesInput(publicRel) ? publicAssetsRel : 'public/assets';
    return {
      assetsDir: path.resolve(cwd, rel),
      assetsRel: rel,
      updatedAngularJson: null,
    };
  }

  let modified = false;
  if (resolved?.origin === 'angular.json' && resolved.angularJson) {
    const nextAssets = [...assets];
    for (const sprite of spriteNames) {
      const exists = nextAssets.some(
        (a) =>
          typeof a === 'object' &&
          a?.glob === sprite &&
          trimSlashes(String(a?.input || '')) === trimSlashes(sourceAssetsRel)
      );
      if (!exists) {
        nextAssets.push({ glob: sprite, input: sourceAssetsRel, output: '/assets' });
        modified = true;
      }
    }
    if (modified) {
      buildOptions.assets = nextAssets;
    }
  }

  return {
    assetsDir: path.resolve(cwd, sourceAssetsRel),
    assetsRel: sourceAssetsRel,
    updatedAngularJson: modified ? resolved?.angularJson ?? null : null,
  };
}
