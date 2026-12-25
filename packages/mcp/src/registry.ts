/**
 * Thin registry client — mirrors packages/cli/src/registry.ts URLs/schemas
 * so the MCP server can return structured JSON without parsing CLI stdout.
 * Install/write side effects still go through ply-ui-cli (canonical path).
 */
import { z } from 'zod';

export const SITE_URL = 'https://ply-ui.com';
export const GITHUB_HUB_URL = 'https://github.com/ply-ui-ng/ply';

const env =
  typeof process !== 'undefined' && process.env ? process.env : ({} as Record<string, string | undefined>);

function firstEnv(...names: string[]): string | undefined {
  for (const name of names) {
    const v = env[name]?.trim();
    if (v) return v;
  }
}

export const FREE_REGISTRY_URL =
  firstEnv('PLY_REGISTRY_URL', 'BASE_UI_REGISTRY_URL') || `${SITE_URL}/registry`;

export const PRO_REGISTRY_URL =
  firstEnv('PLY_PRO_REGISTRY_URL', 'BASE_UI_PRO_REGISTRY_URL') ||
  'https://pro.ply-ui.com/registry';

export const API_REFERENCE_URL =
  firstEnv('PLY_API_REFERENCE_URL') || `${SITE_URL}/assets/api-reference.json`;

export const apiMemberSchema = z.object({
  kind: z.enum(['input', 'model', 'output', 'meta', 'method', 'property']),
  name: z.string(),
  type: z.string(),
  default: z.string().nullable().optional().default(null),
  description: z.string().optional().default(''),
});

export const apiEntrySchema = z.object({
  className: z.string(),
  selector: z.string(),
  kind: z.string(),
  description: z.string().optional().default(''),
  members: z.array(apiMemberSchema).default([]),
  file: z.string().optional().default(''),
});

export const apiItemDocSchema = z.object({
  name: z.string(),
  importExample: z.string().optional().default(''),
  apis: z.array(apiEntrySchema).default([]),
});

export const apiReferenceFileSchema = z.object({
  generatedAt: z.string().optional(),
  pageToItem: z.record(z.string(), z.string()).optional().default({}),
  items: z.record(z.string(), apiItemDocSchema).default({}),
});

export type ApiMember = z.infer<typeof apiMemberSchema>;
export type ApiEntry = z.infer<typeof apiEntrySchema>;
export type ApiItemDoc = z.infer<typeof apiItemDocSchema>;
export type ApiReferenceFile = z.infer<typeof apiReferenceFileSchema>;

const registryFileSchema = z.object({
  name: z.string(),
  content: z.string(),
});

export const registryItemSchema = z.object({
  name: z.string(),
  tier: z.enum(['free', 'pro']),
  category: z
    .enum(['application', 'page-layout', 'block', 'widget', 'shell', 'component'])
    .optional()
    .default('component'),
  dependencies: z.array(z.string()).default([]),
  registryDependencies: z.array(z.string()).default([]),
  description: z.string().optional().default(''),
  usage: z.string().optional().default(''),
  keywords: z.array(z.string()).optional().default([]),
  files: z.array(registryFileSchema),
  type: z.string().optional(),
  license: z.enum(['MIT', 'Ply Pro']).optional(),
});

export const registryIndexSchema = z.array(
  registryItemSchema.omit({ files: true }).extend({
    /** sha256 of the item payload, published by the build. Optional so an MCP
     * newer than the deployed registry keeps working. */
    digest: z.string().optional(),
  })
);

export type RegistryItem = z.infer<typeof registryItemSchema>;
export type RegistryIndexEntry = z.infer<typeof registryIndexSchema>[number];

export type Category = NonNullable<RegistryIndexEntry['category']>;

export function itemLicense(tier: 'free' | 'pro'): 'MIT' | 'Ply Pro' {
  return tier === 'pro' ? 'Ply Pro' : 'MIT';
}

export function hubSourceUrl(name: string): string {
  return `${GITHUB_HUB_URL}/tree/main/components/${name}`;
}

export function itemHaystack(
  item: Pick<RegistryIndexEntry, 'name' | 'description' | 'usage' | 'keywords'>
): string {
  return [item.name, item.description, item.usage, ...(item.keywords ?? [])]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

export function isSafeItemName(name: string): boolean {
  return /^[a-z0-9][a-z0-9-.]*$/i.test(name) && !name.includes('..');
}

const FETCH_TIMEOUT_MS = 15_000;

async function fetchJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { headers, signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch (err: any) {
    const reason = err?.name === 'TimeoutError' ? `request timed out after ${FETCH_TIMEOUT_MS / 1000}s` : err?.message;
    throw new Error(
      `Network error while contacting the registry (${reason}). Check your connection and try again.`
    );
  }
  if (res.status === 401 || res.status === 403) {
    throw new Error(
      `License rejected (HTTP ${res.status}). Check PLY_LICENSE_KEY, or see ${SITE_URL}/pricing.`
    );
  }
  if (res.status === 404) {
    const e: any = new Error('Not found');
    e.code = 'NOT_FOUND';
    throw e;
  }
  if (!res.ok) {
    throw new Error(`Registry request failed (HTTP ${res.status}) for ${url}.`);
  }
  return res.json();
}

export async function fetchIndex(): Promise<RegistryIndexEntry[]> {
  const data = await fetchJson(`${FREE_REGISTRY_URL}/index.json`);
  return registryIndexSchema.parse(data);
}

/** Free registry item only — V1 never streams Pro source through MCP. */
export async function fetchFreeItem(name: string): Promise<RegistryItem> {
  if (!isSafeItemName(name)) {
    throw new Error(`Invalid component name: '${name}'.`);
  }
  const data = await fetchJson(`${FREE_REGISTRY_URL}/styles/default/${name}.json`);
  return registryItemSchema.parse(data);
}

const API_REF_CACHE_TTL_MS = 5 * 60 * 1000;
let apiReferenceCache: { data: ApiReferenceFile; expiresAt: number } | null = null;

export function resetApiReferenceCache(): void {
  apiReferenceCache = null;
}

/**
 * Fetches the public API reference (inputs, models, outputs, methods, selectors,
 * importExample) for both Free and Pro items. Never contains implementation source.
 * Returns `null` if offline or unavailable so callers degrade gracefully.
 */
export async function fetchApiReference(): Promise<ApiReferenceFile | null> {
  const now = Date.now();
  if (apiReferenceCache && apiReferenceCache.expiresAt > now) {
    return apiReferenceCache.data;
  }
  try {
    const raw = await fetchJson(API_REFERENCE_URL);
    const parsed = apiReferenceFileSchema.parse(raw);
    apiReferenceCache = { data: parsed, expiresAt: now + API_REF_CACHE_TTL_MS };
    return parsed;
  } catch {
    return null;
  }
}

export function resolveApiItemDoc(
  ref: ApiReferenceFile | null | undefined,
  name: string
): ApiItemDoc | null {
  if (!ref || !name) return null;
  const mapped = ref.pageToItem[name] || ref.pageToItem[`${name}-page`];
  return ref.items[name] || (mapped ? ref.items[mapped] : undefined) || null;
}

export async function fetchText(url: string): Promise<string> {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(FETCH_TIMEOUT_MS) });
  } catch (err: any) {
    const reason = err?.name === 'TimeoutError' ? `request timed out after ${FETCH_TIMEOUT_MS / 1000}s` : err?.message;
    throw new Error(`Network error fetching ${url}: ${reason}`);
  }
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url} (HTTP ${res.status}).`);
  }
  return res.text();
}

/** Closest names to `query`, for search / suggestions. */
export function suggestNames(query: string, names: string[], limit = 8): string[] {
  const q = query.toLowerCase().trim();
  if (!q) return [];
  const scored = names
    .map((name) => {
      const n = name.toLowerCase();
      let score: number;
      if (n === q) score = 0;
      else if (n.startsWith(q) || q.startsWith(n)) score = 1;
      else if (n.includes(q) || q.includes(n)) score = 2;
      else score = 3 + levenshtein(q, n);
      return { name, score };
    })
    .filter((s) => s.score <= 6)
    .sort((a, b) => a.score - b.score || a.name.localeCompare(b.name));
  return scored.slice(0, limit).map((s) => s.name);
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (!m) return n;
  if (!n) return m;
  let prev = Array.from({ length: n + 1 }, (_, i) => i);
  for (let i = 1; i <= m; i++) {
    const curr = [i];
    for (let j = 1; j <= n; j++) {
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)
      );
    }
    prev = curr;
  }
  return prev[n];
}
