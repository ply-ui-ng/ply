export interface Flags {
  yes: boolean;
  overwrite: boolean;
  force: boolean;
  overwriteLocal: boolean;
  merge: boolean;
  refreshEditorKit: boolean;
  dryRun: boolean;
  list: boolean;
  help: boolean;
  version: boolean;
  project?: string;
  theme?: string;
  preset?: string;
  hue?: string;
  radius?: string;
  font?: string;
  density?: string;
  contrast?: string;
  tailwind?: string;
}

export interface ParsedArgs {
  command: string | undefined;
  positionals: string[];
  flags: Flags;
}

const VALUE_FLAGS = new Map<string, keyof Flags>([
  ['-p', 'project'],
  ['--project', 'project'],
  ['--theme', 'theme'],
  ['--preset', 'preset'],
  ['--hue', 'hue'],
  ['--radius', 'radius'],
  ['--font', 'font'],
  ['--density', 'density'],
  ['--contrast', 'contrast'],
  ['--tailwind', 'tailwind'],
]);

export function parseArgs(argv: string[]): ParsedArgs {
  const flags: Flags = {
    yes: false,
    overwrite: false,
    force: false,
    overwriteLocal: false,
    merge: false,
    refreshEditorKit: false,
    dryRun: false,
    list: false,
    help: false,
    version: false,
  };
  const positionals: string[] = [];

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];

    // Support --option=value syntax for value-taking flags.
    if (arg.startsWith('--') && arg.includes('=')) {
      const eq = arg.indexOf('=');
      const key = arg.slice(0, eq);
      const val = arg.slice(eq + 1);
      const target = VALUE_FLAGS.get(key);
      if (target) {
        (flags as any)[target] = val;
        continue;
      }
      throw new Error(`Unknown option: ${key}`);
    }

    const valueKey = VALUE_FLAGS.get(arg);
    if (valueKey) {
      const next = argv[i + 1];
      if (next === undefined || (next.startsWith('-') && !/^-\d/.test(next))) {
        throw new Error(`Option ${arg} requires a value.`);
      }
      (flags as any)[valueKey] = next;
      i++;
      continue;
    }

    switch (arg) {
      case '-y':
      case '--yes':
        flags.yes = true;
        break;
      case '-o':
      case '--overwrite':
        flags.overwrite = true;
        break;
      case '-f':
      case '--force':
        flags.force = true;
        break;
      case '--overwrite-local':
        flags.overwriteLocal = true;
        break;
      case '--merge':
        flags.merge = true;
        break;
      case '--refresh-editor-kit':
        flags.refreshEditorKit = true;
        break;
      case '-n':
      case '--dry-run':
        flags.dryRun = true;
        break;
      case '--list':
        flags.list = true;
        break;
      case '-h':
      case '--help':
        flags.help = true;
        break;
      case '-V':
      case '--version':
        flags.version = true;
        break;
      default:
        if (arg.startsWith('-')) {
          throw new Error(`Unknown option: ${arg}`);
        }
        positionals.push(arg);
    }
  }

  return { command: positionals[0], positionals: positionals.slice(1), flags };
}
