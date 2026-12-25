import { z } from 'zod';
import {
  SITE_URL,
  fetchApiReference,
  fetchFreeItem,
  fetchIndex,
  hubSourceUrl,
  isSafeItemName,
  itemLicense,
  resolveApiItemDoc,
  suggestNames,
} from '../registry';
import { canonicalComponentName } from '../aliases';
import { cliAddCommand, installHint } from '../install-hint';
import { failJson, okJson } from '../result';
import { utf8ByteLength } from '../utf8';

export const getComponentInput = {
  name: z.string().describe('Registry component name (e.g. button, card, data-table)'),
  includeSource: z
    .boolean()
    .optional()
    .default(false)
    .describe(
      'If true, include free-tier source file contents. Public API signatures (inputs, models, outputs, selectors, importExample) are always returned when available. Pro source is never returned via MCP.'
    ),
};

export async function getComponent(args: { name: string; includeSource?: boolean }) {
  try {
    const rawName = args.name.trim();
    const name = canonicalComponentName(rawName);
    if (!isSafeItemName(name)) {
      return failJson(`Invalid component name: '${rawName}'.`);
    }

    const [index, apiRef] = await Promise.all([fetchIndex(), fetchApiReference()]);
    const entry = index.find((i) => i.name === name);
    if (!entry) {
      const suggestions = suggestNames(
        name,
        index.map((i) => i.name)
      );
      return failJson(`Unknown component: '${rawName}'.`, {
        suggestions,
        listHint: 'Call list_components or search_components.',
      });
    }

    const apiDoc = resolveApiItemDoc(apiRef, entry.name);

    const base = {
      ok: true as const,
      name: entry.name,
      ...(rawName !== entry.name ? { requestedName: rawName } : {}),
      tier: entry.tier,
      license: entry.license || itemLicense(entry.tier),
      category: entry.category || 'component',
      description: entry.description || '',
      usage: entry.usage || '',
      keywords: entry.keywords || [],
      dependencies: entry.dependencies,
      registryDependencies: entry.registryDependencies,
      importExample: apiDoc?.importExample || null,
      apis: apiDoc?.apis || [],
      docsUrl: `${SITE_URL}/base-elements/${entry.name}/`,
      pricingUrl: `${SITE_URL}/pricing`,
    };

    if (entry.tier === 'pro') {
      return okJson({
        ...base,
        source: null,
        sourceUrl: null,
        installCommand: cliAddCommand(entry.name),
        note: `Pro component — public API signatures included, implementation source omitted. ${installHint(entry.name)} Pro install also needs PLY_LICENSE_KEY. Buy at ${SITE_URL}/pricing.`,
      });
    }

    const item = await fetchFreeItem(entry.name);
    const files = item.files.map((f) => ({
      path: f.name,
      bytes: utf8ByteLength(f.content),
      ...(args.includeSource ? { content: f.content } : {}),
    }));

    return okJson({
      ...base,
      files,
      includeSource: Boolean(args.includeSource),
      sourceUrl: hubSourceUrl(entry.name),
      installCommand: cliAddCommand(entry.name),
      note: args.includeSource
        ? `Free source and API signatures included. ${installHint(entry.name)}`
        : `Public API signatures included; source omitted by default. Pass includeSource=true to read free files here. ${installHint(entry.name)}`,
    });
  } catch (err: any) {
    return failJson(err.message || String(err));
  }
}
