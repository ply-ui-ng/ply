import fs from 'fs';
import path from 'path';
import { ora } from '../vendor';
import { SITE_URL } from '../registry';
import { CLI_NPX } from '../brand';
import {
  CONFIG_FILE,
  CSS_FILE,
  LEGACY_CONFIG_FILE,
  LEGACY_CSS_FILE,
  configFilePath,
  cssImportCandidates,
  sourceDirectiveCovers,
} from '../paths';
import {
  ResolvedWorkspaceProject,
  resolveProjectAssetsTarget,
  resolveWorkspaceProject,
} from '../workspace';

type CheckStatus = 'ok' | 'warn' | 'error';

interface Check {
  name: string;
  status: CheckStatus;
  message: string;
}

interface DoctorProjectEntry {
  aliases?: { components?: string; utils?: string };
  tailwind?: { config?: string; css?: string };
}

interface DoctorConfig extends DoctorProjectEntry {
  projects?: Record<string, DoctorProjectEntry>;
}

const ICON_SPRITES = ['icons.svg', 'icons-filled.svg'];

function readJsonSafe<T = any>(filePath: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8')) as T;
  } catch {
    return null;
  }
}

function readTextSafe(filePath: string): string | null {
  try {
    return fs.readFileSync(filePath, 'utf8');
  } catch {
    return null;
  }
}

const NODE_BAR = 'Node.js 22.22+ or 24.15+';

/** Documented runtime bar from llms.txt. Newer majors than 24 pass. */
export function nodeMeetsDocumentedBar(version: string): boolean {
  const [major, minor] = version.split('.').map((part) => Number(part));
  if (!Number.isFinite(major) || !Number.isFinite(minor)) return false;
  if (major > 24) return true;
  if (major === 24) return minor >= 15;
  if (major === 22) return minor >= 22;
  return false;
}

/** Major from a package.json range such as ^22.2.1 or ~21.0.0. */
export function angularMajorFromRange(range: string | undefined): number | null {
  if (!range) return null;
  const match = range.match(/(\d+)\./);
  return match ? Number(match[1]) : null;
}

function listedStyleFiles(resolved: ResolvedWorkspaceProject | null): string[] {
  const styles: any[] = resolved?.buildOptions?.styles || [];
  const files: string[] = [];
  for (const entry of styles) {
    if (typeof entry === 'string') files.push(entry);
    else if (entry && typeof entry.input === 'string') files.push(entry.input);
  }
  return files;
}

function stylesArrayIncludes(cwd: string, listed: string[], stylesPath: string): boolean {
  const target = path.resolve(stylesPath);
  return listed.some((rel) => path.resolve(cwd, rel) === target);
}

export interface DoctorOptions {
  cwd?: string;
  project?: string;
}

export async function doctor(options: DoctorOptions = {}): Promise<void> {
  const cwd = options.cwd || process.cwd();
  const projectName = options.project?.trim() || undefined;
  const relative = (filePath: string) => path.relative(cwd, filePath) || '.';
  const spinner = ora('Checking Ply setup...').start();
  const checks: Check[] = [];

  // 1. ply-ui.json (or legacy base-ui.json)
  const configPath = configFilePath(cwd);
  let config: DoctorProjectEntry | null = null;
  if (!configPath) {
    checks.push({
      name: CONFIG_FILE,
      status: 'error',
      message: `Not found (also looked for ${LEGACY_CONFIG_FILE}). Run "${CLI_NPX} init${projectName ? ' --project ' + projectName : ''}" first.`,
    });
  } else {
    const rawConfig = readJsonSafe<DoctorConfig>(configPath);
    if (!rawConfig) {
      checks.push({
        name: CONFIG_FILE,
        status: 'error',
        message: `${relative(configPath)} exists but is not valid JSON.`,
      });
    } else if (projectName && rawConfig.projects?.[projectName]) {
      const projEntry = rawConfig.projects[projectName];
      config = {
        aliases: projEntry.aliases,
        tailwind: { ...rawConfig.tailwind, ...projEntry.tailwind },
      };
      if (!config.aliases?.components) {
        checks.push({
          name: CONFIG_FILE,
          status: 'error',
          message: `${relative(configPath)} projects["${projectName}"] is missing aliases.components.`,
        });
      } else {
        checks.push({
          name: CONFIG_FILE,
          status: 'ok',
          message: `${relative(configPath)} exists and projects["${projectName}"].aliases.components is set.`,
        });
      }
    } else if (!rawConfig.aliases?.components) {
      checks.push({
        name: CONFIG_FILE,
        status: 'error',
        message: `${relative(configPath)} is missing aliases.components.`,
      });
    } else {
      config = rawConfig;
      checks.push({
        name: CONFIG_FILE,
        status: 'ok',
        message: `${relative(configPath)} exists and aliases.components is set.`,
      });
    }
  }

  // 2. Angular / Nx workspace
  let wsProject: ResolvedWorkspaceProject | null = null;
  try {
    wsProject = resolveWorkspaceProject(cwd, projectName);
    if (!wsProject) {
      const angularJsonPath = path.resolve(cwd, 'angular.json');
      if (fs.existsSync(angularJsonPath)) {
        checks.push({
          name: 'Angular workspace',
          status: 'error',
          message: `${relative(angularJsonPath)} has no buildable project.`,
        });
      } else {
        checks.push({
          name: 'Angular workspace',
          status: 'warn',
          message: 'No angular.json or Nx project.json found. Is this an Angular workspace?',
        });
      }
    } else if (!wsProject.buildOptions) {
      checks.push({
        name: 'Angular workspace',
        status: 'error',
        message: `Project "${wsProject.name}" has no build options in ${wsProject.origin}.`,
      });
    } else {
      checks.push({
        name: 'Angular workspace',
        status: 'ok',
        message: `Buildable project "${wsProject.name}" found (${wsProject.origin}).`,
      });
    }
  } catch (err: any) {
    checks.push({
      name: 'Angular workspace',
      status: 'error',
      message: err.message,
    });
  }

  // 3. package.json dependencies
  const packageJsonPath = path.resolve(cwd, 'package.json');
  const packageJson = readJsonSafe(packageJsonPath);
  if (!packageJson) {
    checks.push({
      name: 'package.json',
      status: 'error',
      message: `${relative(packageJsonPath)} not found or invalid.`,
    });
  } else {
    const deps = {
      ...packageJson.dependencies,
      ...packageJson.devDependencies,
    };
    if (!deps['@angular/cdk']) {
      checks.push({
        name: 'Angular CDK',
        status: 'error',
        message: '@angular/cdk is not installed. Most components need it for overlays.',
      });
    } else {
      checks.push({
        name: 'Angular CDK',
        status: 'ok',
        message: `@angular/cdk ${deps['@angular/cdk']} installed.`,
      });
    }

    const angularMajor = angularMajorFromRange(deps['@angular/core']);
    if (angularMajor === null) {
      checks.push({
        name: 'Angular',
        status: 'error',
        message: '@angular/core is not installed. Ply expects Angular 22.',
      });
    } else if (angularMajor !== 22) {
      checks.push({
        name: 'Angular',
        status: 'error',
        message: `@angular/core ${deps['@angular/core']} is Angular ${angularMajor}. Ply expects Angular 22.`,
      });
    } else {
      checks.push({
        name: 'Angular',
        status: 'ok',
        message: `@angular/core ${deps['@angular/core']} is Angular 22.`,
      });
    }
  }

  const nodeVersion = process.versions.node;
  if (nodeMeetsDocumentedBar(nodeVersion)) {
    checks.push({
      name: 'Node.js',
      status: 'ok',
      message: `Node.js ${nodeVersion} meets ${NODE_BAR}.`,
    });
  } else {
    checks.push({
      name: 'Node.js',
      status: 'warn',
      message: `Node.js ${nodeVersion} is outside ${NODE_BAR}.`,
    });
  }

  // 4. Tailwind CSS entry
  const defaultSourceRoot = wsProject?.sourceRoot || 'src';
  const tailwindPath = path.resolve(cwd, config?.tailwind?.config || `${defaultSourceRoot}/tailwind.css`);
  const tailwindContent = readTextSafe(tailwindPath);
  if (!tailwindContent) {
    checks.push({
      name: 'Tailwind entry',
      status: 'error',
      message: `${relative(tailwindPath)} not found. Set tailwind.config in ${CONFIG_FILE} or create it.`,
    });
  } else {
    checks.push({
      name: 'Tailwind entry',
      status: 'ok',
      message: `${relative(tailwindPath)} exists.`,
    });

    // 5. Tailwind v4 setup
    if (!tailwindContent.includes('@import "tailwindcss"') && !tailwindContent.includes("@import 'tailwindcss'")) {
      checks.push({
        name: 'Tailwind v4',
        status: 'warn',
        message: `${relative(tailwindPath)} does not import "tailwindcss". Tailwind v4 is required.`,
      });
    } else {
      checks.push({
        name: 'Tailwind v4',
        status: 'ok',
        message: `${relative(tailwindPath)} imports Tailwind v4.`,
      });
    }

    // 6. @source paths
    const sourceMatches = tailwindContent.match(/@source\s+["']([^"']+)["']/g) || [];
    if (!sourceMatches.length) {
      checks.push({
        name: '@source paths',
        status: 'error',
        message: `No @source directives found in ${relative(tailwindPath)}. Components will not be scanned for classes.`,
      });
    } else {
      const componentsAlias = config?.aliases?.components || `${defaultSourceRoot}/app/components`;
      const componentsDir = path.resolve(cwd, componentsAlias);
      const tailwindDir = path.dirname(tailwindPath);
      const hasComponentSource = sourceMatches.some((m) => {
        const raw = m.match(/@source\s+["']([^"']+)["']/)?.[1];
        if (!raw) return false;
        return sourceDirectiveCovers(raw, tailwindDir, componentsDir);
      });

      if (!hasComponentSource) {
        checks.push({
          name: '@source paths',
          status: 'error',
          message: `@source directives exist but none point to ${componentsAlias}. Component classes will be missing.`,
        });
      } else {
        checks.push({
          name: '@source paths',
          status: 'ok',
          message: `@source covers ${componentsAlias}.`,
        });
      }
    }
  }

  // 7. Global styles and ply-ui.css
  const stylesPath = path.resolve(cwd, config?.tailwind?.css || `${defaultSourceRoot}/styles.scss`);
  const stylesContent = readTextSafe(stylesPath);
  if (!stylesContent) {
    checks.push({
      name: 'Global styles',
      status: 'error',
      message: `${relative(stylesPath)} not found. Set tailwind.css in ${CONFIG_FILE} or create it.`,
    });
  } else {
    const cssImports = cssImportCandidates();
    const hasCssImport = cssImports.some((line) => stylesContent.includes(line));
    if (!hasCssImport) {
      checks.push({
        name: 'Global styles',
        status: 'warn',
        message: `${relative(stylesPath)} does not import './${CSS_FILE}'. Ply global styles will be missing.`,
      });
    } else {
      checks.push({
        name: 'Global styles',
        status: 'ok',
        message: `${relative(stylesPath)} imports Ply global styles.`,
      });
    }

    const stylesDir = path.dirname(stylesPath);
    const cssPath = path.join(stylesDir, CSS_FILE);
    const legacyCssPath = path.join(stylesDir, LEGACY_CSS_FILE);
    const resolvedCss = fs.existsSync(cssPath) ? cssPath : fs.existsSync(legacyCssPath) ? legacyCssPath : null;
    if (!resolvedCss) {
      checks.push({
        name: CSS_FILE,
        status: 'error',
        message: `${relative(cssPath)} not found. Run "${CLI_NPX} init" to create it.`,
      });
    } else {
      checks.push({
        name: CSS_FILE,
        status: 'ok',
        message: `${relative(resolvedCss)} exists.`,
      });
    }

    if (wsProject && wsProject.buildOptions) {
      const listed = listedStyleFiles(wsProject);
      if (!stylesArrayIncludes(cwd, listed, stylesPath)) {
        checks.push({
          name: 'angular.json styles',
          status: 'error',
          message: `${relative(stylesPath)} is not in the ${wsProject.origin} styles array, so the global stylesheet is not built.`,
        });
      } else {
        checks.push({
          name: 'angular.json styles',
          status: 'ok',
          message: `${relative(stylesPath)} is listed in ${wsProject.origin} styles.`,
        });
      }
    }
  }

  // 8. Icon sprites
  const assetsDir = resolveProjectAssetsTarget(cwd, wsProject, ICON_SPRITES).assetsDir;
  const missingSprites = ICON_SPRITES.filter((s) => !fs.existsSync(path.join(assetsDir, s)));
  if (missingSprites.length) {
    checks.push({
      name: 'Icon sprites',
      status: 'error',
      message: `Missing ${missingSprites.join(', ')} in ${relative(assetsDir)}. Run "${CLI_NPX} init" to download them.`,
    });
  } else {
    checks.push({
      name: 'Icon sprites',
      status: 'ok',
      message: `${ICON_SPRITES.join(', ')} found in ${relative(assetsDir)}.`,
    });
  }

  // 9. Components directory
  const componentsAlias = config?.aliases?.components;
  if (componentsAlias) {
    const componentsDir = path.resolve(cwd, componentsAlias);
    if (!fs.existsSync(componentsDir)) {
      checks.push({
        name: 'Components directory',
        status: 'warn',
        message: `${relative(componentsDir)} does not exist yet. It will be created when you add a component.`,
      });
    } else {
      checks.push({
        name: 'Components directory',
        status: 'ok',
        message: `${relative(componentsDir)} exists.`,
      });
    }
  }

  spinner.succeed('Check complete.');
  printReport(checks);
}

function printReport(checks: Check[]): void {
  console.log('');
  for (const check of checks) {
    const symbol = check.status === 'ok' ? '✔' : check.status === 'warn' ? '⚠' : '✖';
    console.log(`${symbol} ${check.name}: ${check.message}`);
  }

  const errors = checks.filter((c) => c.status === 'error').length;
  const warnings = checks.filter((c) => c.status === 'warn').length;
  const ok = checks.filter((c) => c.status === 'ok').length;

  console.log('');
  if (errors === 0 && warnings === 0) {
    console.log(`✔ All ${ok} checks passed. Your project is ready for Ply.`);
  } else if (errors === 0) {
    console.log(`⚠ ${ok} passed, ${warnings} warning(s). Review the warnings above.`);
  } else {
    console.log(`✖ ${ok} passed, ${warnings} warning(s), ${errors} error(s). Fix errors before adding components.`);
    console.log(`  Need help? ${SITE_URL}/getting-started/`);
    process.exitCode = 1;
  }
}
