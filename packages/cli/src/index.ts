#!/usr/bin/env node

import { CLI_BIN } from './brand';
import { ParsedArgs, parseArgs } from './args';

declare const __CLI_VERSION__: string;

function printHelp(): void {
  console.log(`Usage: ${CLI_BIN} <command> [options]

Commands:
  init                   Initialize your project (ply-ui.json, styles, icons, editor kit)
  add [components...]    Add components; omit names to pick from the catalog
  remove <components...> Remove installed components (checks reverse dependencies)
  theme [preset]         Write or update Tailwind v4 @theme tokens in your project
  list                   List all available components (free and pro)
  diff [components...]   Show upstream changes for installed components since you added them
  update [components...] Pull in upstream changes, preserving local edits
  changelog <name>       Print product changelog entries for one component (or cli / mcp)
  doctor                 Check that your project is set up correctly for Ply

Options:
  -p, --project <name>   Target a specific Angular CLI or Nx project in a monorepo
  -n, --dry-run          Preview planned file changes without modifying disk
  -y, --yes              Skip prompts. Leaves existing components, ply-ui.json, and ply-ui.css in place
  -o, --overwrite        Replace components that already exist (add)
  -f, --force            Take upstream on conflict (update) or bypass dependency checks (remove)
      --overwrite-local  On update, also revert files you edited that upstream did not change
      --merge            On conflict, 3-way merge using the installed snapshot as ancestor
      --refresh-editor-kit  Replace the Cursor rule, snippets, and design skill (.cursor/skills and .agents/skills)
      --theme <preset>   Apply a theme preset during init (e.g. supabase, linear, nord)
      --preset <slug>    Theme preset slug for "theme" (or pass as first argument)
      --hue <0-360>      Custom primary hue for "theme" / "init"
      --radius <rem>     Border radius (0, 0.3rem, 0.5rem, 0.75rem, 1.0rem)
      --font <id>        Font family (system, inter, ibm-plex, outfit, source-serif)
      --density <id>     Spacing density (compact, comfortable, spacious)
      --contrast <id>    Border contrast (subtle, default, strong)
      --tailwind <path>  Explicit Tailwind v4 CSS entry path for "theme"
      --list             List available theme presets ("theme --list")
  -V, --version          Print version
  -h, --help             Show help

https://ply-ui.com
Issues: https://github.com/ply-ui-ng/ply/issues
`);
}

async function main(): Promise<void> {
  let parsed: ParsedArgs;
  try {
    parsed = parseArgs(process.argv.slice(2));
  } catch (err: any) {
    console.error(err instanceof Error ? err.message : String(err));
    printHelp();
    process.exit(1);
  }

  const { command, positionals, flags } = parsed;

  if (flags.version && !command) {
    console.log(__CLI_VERSION__);
    return;
  }
  if (flags.help || !command) {
    printHelp();
    return;
  }

  switch (command) {
    case 'init': {
      const { init } = await import('./commands/init.js');
      await init({
        yes: flags.yes,
        refreshEditorKit: flags.refreshEditorKit,
        project: flags.project,
        theme: flags.theme ?? flags.preset,
        themeOptions: {
          preset: flags.theme ?? flags.preset,
          hue: flags.hue,
          radius: flags.radius,
          font: flags.font,
          density: flags.density,
          contrast: flags.contrast,
        },
        dryRun: flags.dryRun,
      });
      return;
    }
    case 'add': {
      const { add } = await import('./commands/add.js');
      await add(positionals, {
        yes: flags.yes,
        overwrite: flags.overwrite,
        project: flags.project,
        dryRun: flags.dryRun,
      });
      return;
    }
    case 'remove':
    case 'rm': {
      const { remove } = await import('./commands/remove.js');
      await remove(positionals, {
        yes: flags.yes,
        force: flags.force,
        project: flags.project,
        dryRun: flags.dryRun,
      });
      return;
    }
    case 'theme': {
      const { theme } = await import('./commands/theme.js');
      await theme(positionals, {
        project: flags.project,
        preset: flags.preset ?? flags.theme,
        hue: flags.hue,
        radius: flags.radius,
        font: flags.font,
        density: flags.density,
        contrast: flags.contrast,
        tailwind: flags.tailwind,
        yes: flags.yes,
        dryRun: flags.dryRun,
        list: flags.list,
      });
      return;
    }
    case 'list': {
      const { list } = await import('./commands/list.js');
      await list();
      return;
    }
    case 'diff': {
      const { diff } = await import('./commands/diff.js');
      await diff(positionals, { project: flags.project });
      return;
    }
    case 'update': {
      const { update } = await import('./commands/update.js');
      await update(positionals, {
        yes: flags.yes,
        force: flags.force,
        overwriteLocal: flags.overwriteLocal,
        merge: flags.merge,
        project: flags.project,
        dryRun: flags.dryRun,
      });
      return;
    }
    case 'changelog': {
      const { changelog } = await import('./commands/changelog.js');
      await changelog(positionals);
      return;
    }
    case 'doctor': {
      const { doctor } = await import('./commands/doctor.js');
      await doctor({ project: flags.project });
      return;
    }
    case '--version':
    case '-V':
      console.log(__CLI_VERSION__);
      return;
    default:
      console.error(`Unknown command: ${command}`);
      printHelp();
      process.exitCode = 1;
  }
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
