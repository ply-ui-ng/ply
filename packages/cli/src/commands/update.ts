import fs from 'fs';
import path from 'path';
import { ora, prompts } from '../vendor';
import { readConfig } from '../config';
import { readLockFile, writeLockFile, hashContent } from '../lockfile';
import { isSafeFileName } from '../path-safety';
import { fetchIndex } from '../registry';
import {
  DEFAULT_DIFF_CONCURRENCY,
  computeComponentDiff,
  hasChanges,
  mapWithConcurrency,
  renderDiff,
  ComponentDiff,
  FileDiff,
} from '../sync';
import { add } from './add';
import { writeSnapshot } from '../snapshot';
import { mergeThreeWay } from '../merge';

export interface UpdateOptions {
  cwd?: string;
  project?: string;
  yes?: boolean;
  force?: boolean;
  /** Revert files that were edited locally while upstream stayed the same. */
  overwriteLocal?: boolean;
  /** On conflict, apply a 3-way merge using the installed snapshot as ancestor. */
  merge?: boolean;
  /** Preview planned updates without writing files or modifying ply-ui-lock.json. */
  dryRun?: boolean;
}

type ConflictChoice = 'keep' | 'upstream' | 'save-aside' | 'merge';

async function resolveConflict(name: string, file: FileDiff): Promise<ConflictChoice> {
  while (true) {
    const res = await prompts({
      type: 'select',
      name: 'choice',
      message: `${name}/${file.path} was edited both locally and upstream. What do you want to do?`,
      choices: [
        { title: 'Merge (3-way, installed snapshot as ancestor)', value: 'merge' },
        { title: 'Keep my version (skip)', value: 'keep' },
        { title: 'Take the upstream version (overwrite my edits)', value: 'upstream' },
        { title: `Save upstream as ${file.path}.upstream (merge by hand, keep my file as-is)`, value: 'save-aside' },
        { title: 'View diff', value: 'view' },
      ],
    });
    if (!res.choice || res.choice === 'keep') return 'keep';
    if (res.choice === 'view') {
      console.log(renderDiff(file.localContent, file.upstreamContent));
      continue;
    }
    return res.choice as ConflictChoice;
  }
}

export async function update(components: string[], options: UpdateOptions = {}) {
  const cwd = options.cwd || process.cwd();
  const config = readConfig({ cwd, project: options.project });
  if (!config) {
    process.exitCode = 1;
    return;
  }
  const componentsRoot = path.resolve(cwd, config.aliases.components);

  const lock = readLockFile(config.projectScope, cwd);
  const tracked = Object.keys(lock.components).sort();
  if (!tracked.length) {
    console.log('No components are tracked yet. Components installed with "add" (after this version of the CLI) are tracked automatically.');
    return;
  }

  const targets = components.length ? components : tracked;
  const unknown = targets.filter((n) => !tracked.includes(n));
  if (unknown.length) {
    console.error(`✖ Not tracked: ${unknown.join(', ')}`);
    console.error(`  Tracked components: ${tracked.join(', ')}`);
    process.exitCode = 1;
    return;
  }

  const spinner = ora(`Checking ${targets.length} component${targets.length === 1 ? '' : 's'} against upstream...`).start();
  let index;
  try {
    index = await fetchIndex();
  } catch (err: any) {
    spinner.fail(err.message);
    process.exitCode = 1;
    return;
  }
  const diffs: ComponentDiff[] = await mapWithConcurrency(targets, DEFAULT_DIFF_CONCURRENCY, (name) =>
    computeComponentDiff(name, componentsRoot, lock, index, config.projectScope)
  );
  spinner.stop();

  const prefix = options.dryRun ? '[dry-run] ' : '  ';
  let updated = 0;
  let added = 0;
  let keptLocal = 0;
  let overwrittenLocal = 0;
  let conflictsToUpstream = 0;
  let conflictsSavedAside = 0;
  let conflictsSkipped = 0;
  let conflictsMerged = 0;
  let conflictsMergeDirty = 0;
  const errored: string[] = [];
  const appliedComponents = new Set<string>();
  let lockChanged = false;

  for (const result of diffs) {
    if (result.error) {
      errored.push(result.name);
      console.log(`✖ ${result.name}: ${result.error}`);
      continue;
    }
    if (!hasChanges(result)) continue;

    for (const file of result.files) {
      const localPath = path.join(componentsRoot, result.name, file.path);

      if (file.status === 'unchanged') {
        if (!options.dryRun && file.localContent !== undefined && !(file.path in lock.components[result.name].files)) {
          lock.components[result.name].files[file.path] = hashContent(file.localContent);
          lockChanged = true;
        }
        continue;
      }

      if (file.status === 'locally-modified') {
        if (options.overwriteLocal) {
          if (!isSafeFileName(file.path)) {
            console.warn(`⚠ Skipping unsafe file path from registry: ${result.name}/${file.path}`);
            continue;
          }
          if (!options.dryRun) {
            fs.mkdirSync(path.dirname(localPath), { recursive: true });
            fs.writeFileSync(localPath, file.upstreamContent ?? '', 'utf8');
            lock.components[result.name].files[file.path] = hashContent(file.upstreamContent ?? '');
            writeSnapshot(result.name, file.path, file.upstreamContent ?? '', config.projectScope);
            lockChanged = true;
          }
          overwrittenLocal++;
          console.log(`${prefix}↓ ${result.name}/${file.path}  (reverted local edits; upstream unchanged)`);
        } else {
          keptLocal++;
        }
        continue;
      }

      if (file.status === 'removed-upstream' || file.status === 'missing-locally') {
        continue;
      }

      if (!isSafeFileName(file.path)) {
        console.warn(`⚠ Skipping unsafe file path from registry: ${result.name}/${file.path}`);
        continue;
      }

      if (file.status === 'upstream-changed' || file.status === 'new-upstream') {
        if (!options.dryRun) {
          fs.mkdirSync(path.dirname(localPath), { recursive: true });
          fs.writeFileSync(localPath, file.upstreamContent ?? '', 'utf8');
          lock.components[result.name].files[file.path] = hashContent(file.upstreamContent ?? '');
          writeSnapshot(result.name, file.path, file.upstreamContent ?? '', config.projectScope);
          lockChanged = true;
        }
        appliedComponents.add(result.name);
        if (file.status === 'new-upstream') added++;
        else updated++;
        console.log(`${prefix}${file.status === 'new-upstream' ? '+' : '↑'} ${result.name}/${file.path}`);
        continue;
      }

      if (file.status === 'conflict') {
        let choice: ConflictChoice;
        if (options.force) {
          choice = 'upstream';
        } else if (options.merge) {
          choice = 'merge';
        } else if (options.yes || options.dryRun) {
          choice = 'keep';
        } else {
          choice = await resolveConflict(result.name, file);
        }

        if (choice === 'merge') {
          const ancestor = file.ancestorContent;
          if (ancestor === undefined) {
            conflictsSkipped++;
            console.log(
              `${prefix}= ${result.name}/${file.path}  (no install snapshot — cannot 3-way merge; re-add the component to start tracking ancestors)`
            );
          } else {
            const merged = mergeThreeWay({
              ancestor,
              local: file.localContent ?? '',
              upstream: file.upstreamContent ?? '',
            });
            if (!options.dryRun) {
              fs.writeFileSync(localPath, merged.text, 'utf8');
              lock.components[result.name].files[file.path] = hashContent(merged.text);
              writeSnapshot(result.name, file.path, merged.text, config.projectScope);
              lockChanged = true;
            }
            appliedComponents.add(result.name);
            if (merged.clean) {
              conflictsMerged++;
              console.log(`${prefix}⋈ ${result.name}/${file.path}  (3-way merge, clean)`);
            } else {
              conflictsMergeDirty++;
              console.log(
                `${prefix}⚠ ${result.name}/${file.path}  (3-way merge left conflict markers — edit the file)`
              );
            }
          }
        } else if (choice === 'upstream') {
          if (!options.dryRun) {
            fs.writeFileSync(localPath, file.upstreamContent ?? '', 'utf8');
            lock.components[result.name].files[file.path] = hashContent(file.upstreamContent ?? '');
            writeSnapshot(result.name, file.path, file.upstreamContent ?? '', config.projectScope);
            lockChanged = true;
          }
          appliedComponents.add(result.name);
          conflictsToUpstream++;
          console.log(`${prefix}↑ ${result.name}/${file.path}  (took upstream, your edits were overwritten)`);
        } else if (choice === 'save-aside') {
          if (!options.dryRun) {
            fs.writeFileSync(`${localPath}.upstream`, file.upstreamContent ?? '', 'utf8');
          }
          conflictsSavedAside++;
          console.log(`${prefix}⇄ ${result.name}/${file.path}.upstream  (merge by hand — your file was left untouched)`);
        } else {
          conflictsSkipped++;
          console.log(`${prefix}= ${result.name}/${file.path}  (kept your version)`);
        }
      }
    }
  }

  if (!options.dryRun && lockChanged) {
    writeLockFile(lock, config.projectScope, cwd);
  }

  // Install any newly added registryDependencies required by updated components.
  if (appliedComponents.size) {
    const missingDeps = new Set<string>();
    for (const name of appliedComponents) {
      const entry = index.find((i) => i.name === name);
      for (const dep of entry?.registryDependencies ?? []) {
        if (!(dep in lock.components)) missingDeps.add(dep);
      }
    }
    if (missingDeps.size) {
      const depsList = [...missingDeps].sort();
      if (options.dryRun) {
        console.log(`\n[dry-run] Would also install newly required component${depsList.length === 1 ? '' : 's'}: ${depsList.join(', ')}`);
      } else {
        console.log(`\nInstalling newly required component${depsList.length === 1 ? '' : 's'}: ${depsList.join(', ')}`);
        await add(depsList, { yes: true, cwd: options.cwd, project: options.project });
      }
    }
  }

  console.log('');
  if (options.dryRun) {
    console.log('[dry-run] No files were modified.');
  }
  if (updated) console.log(`✔ ${updated} file${updated === 1 ? '' : 's'} ${options.dryRun ? 'would be ' : ''}updated from upstream.`);
  if (added) console.log(`✔ ${added} new file${added === 1 ? '' : 's'} ${options.dryRun ? 'would be ' : ''}added.`);
  if (overwrittenLocal) {
    console.log(
      `✔ ${overwrittenLocal} local edit${overwrittenLocal === 1 ? '' : 's'} ${options.dryRun ? 'would be ' : ''}overwritten (--overwrite-local).`
    );
  }
  if (keptLocal) {
    console.log(
      `— ${keptLocal} local edit${keptLocal === 1 ? '' : 's'} kept (upstream unchanged). Re-run with --overwrite-local to discard them.`
    );
  }
  if (conflictsMerged) console.log(`⋈ ${conflictsMerged} conflict${conflictsMerged === 1 ? '' : 's'} ${options.dryRun ? 'would be ' : ''}resolved with a 3-way merge.`);
  if (conflictsMergeDirty) {
    console.log(
      `⚠ ${conflictsMergeDirty} conflict${conflictsMergeDirty === 1 ? '' : 's'} merged with leftover markers — edit those files.`
    );
    if (!options.dryRun) process.exitCode = 1;
  }
  if (conflictsToUpstream) console.log(`↑ ${conflictsToUpstream} conflict${conflictsToUpstream === 1 ? '' : 's'} ${options.dryRun ? 'would be ' : ''}resolved by taking upstream.`);
  if (conflictsSavedAside) console.log(`⇄ ${conflictsSavedAside} conflict${conflictsSavedAside === 1 ? '' : 's'} ${options.dryRun ? 'would be ' : ''}saved as .upstream for manual merge.`);
  if (conflictsSkipped) {
    console.log(`= ${conflictsSkipped} conflict${conflictsSkipped === 1 ? '' : 's'} skipped (kept local). Re-run without --yes, or with --force, to resolve.`);
    if (!options.dryRun) process.exitCode = 1;
  }
  if (!updated && !added && !overwrittenLocal && !conflictsToUpstream && !conflictsSavedAside && !conflictsSkipped && !conflictsMerged && !conflictsMergeDirty) {
    console.log('Everything is up to date.');
  }

  if (errored.length) {
    process.exitCode = 1;
  }
}
