import fs from 'fs';
import path from 'path';
import { CLI_NPX } from './brand';
import { CONFIG_FILE, LEGACY_CONFIG_FILE, configFilePath } from './paths';
import { resolveWorkspaceProject } from './workspace';

export interface ProjectConfigEntry {
  tailwind?: {
    config?: string;
    css?: string;
    baseColor?: string;
    cssVariables?: boolean;
  };
  aliases: {
    components: string;
  };
}

export interface Config extends ProjectConfigEntry {
  $schema?: string;
  style?: string;
  projects?: Record<string, ProjectConfigEntry>;
  /** Populated when resolved for `--project <name>`. */
  activeProject?: string;
  /** True when `--project <name>` resolves to a different `aliases.components` than the root default. */
  projectScope?: string;
}

export interface ReadConfigOptions {
  cwd?: string;
  project?: string;
}

export function readConfig(options: ReadConfigOptions = {}): Config | null {
  const cwd = options.cwd || process.cwd();
  const resolved = configFilePath(cwd);
  if (!resolved) {
    const initHint = options.project
      ? `${CLI_NPX} init --project ${options.project}`
      : `${CLI_NPX} init`;
    console.error(
      `${CONFIG_FILE} not found (also looked for ${LEGACY_CONFIG_FILE}). Please run "${initHint}" first.`,
    );
    return null;
  }
  try {
    const config = JSON.parse(fs.readFileSync(resolved, 'utf8')) as Config;
    if (!config || !config.aliases || !config.aliases.components) {
      throw new Error(`Missing aliases.components in ${path.basename(resolved)}`);
    }

    const projectName = options.project?.trim();
    if (!projectName) {
      return config;
    }

    const entry = config.projects?.[projectName];
    if (entry?.aliases?.components) {
      const isSecondary =
        path.resolve(cwd, entry.aliases.components) !== path.resolve(cwd, config.aliases.components);
      return {
        ...config,
        tailwind: entry.tailwind ? { ...config.tailwind, ...entry.tailwind } : config.tailwind,
        aliases: { ...config.aliases, ...entry.aliases },
        activeProject: projectName,
        projectScope: isSecondary ? projectName : undefined,
      };
    }

    // Check if the named project exists in angular.json / Nx project.json and already matches root aliases.components.
    const wsProject = resolveWorkspaceProject(cwd, projectName);
    if (wsProject) {
      const expectedAlias = `${wsProject.sourceRoot.replace(/\/+$/, '')}/app/components`;
      if (path.resolve(cwd, expectedAlias) === path.resolve(cwd, config.aliases.components)) {
        return {
          ...config,
          activeProject: projectName,
          projectScope: undefined,
        };
      }
    }

    console.error(
      `Project "${projectName}" is not configured in ${path.basename(resolved)}. Run "${CLI_NPX} init --project ${projectName}" first.`,
    );
    return null;
  } catch (err: any) {
    console.error(`Error reading ${path.basename(resolved)}: ${err.message}`);
    return null;
  }
}
