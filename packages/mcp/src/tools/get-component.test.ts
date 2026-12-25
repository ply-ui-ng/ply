import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as registry from '../registry';
import { getComponent } from './get-component';

const MOCK_INDEX: registry.RegistryIndexEntry[] = [
  {
    name: 'drawer',
    tier: 'free',
    category: 'component',
    dependencies: ['@angular/cdk'],
    registryDependencies: ['icon'],
    description: 'Slide-over drawer overlay.',
    usage: 'npx ply-ui-cli add drawer',
    keywords: ['sheet', 'drawer'],
  },
  {
    name: 'data-table',
    tier: 'pro',
    category: 'widget',
    dependencies: [],
    registryDependencies: ['icon', 'paginator'],
    description: 'Enterprise data table.',
    usage: 'npx ply-ui-cli add data-table',
    keywords: ['grid', 'table'],
  },
];

const MOCK_API_REF: registry.ApiReferenceFile = {
  generatedAt: '2026-12-25T00:00:00.000Z',
  pageToItem: { 'drawer-page': 'drawer', 'data-table-page': 'data-table' },
  items: {
    drawer: {
      name: 'drawer',
      importExample: "import { DrawerComponent } from './drawer/drawer.component';",
      apis: [
        {
          className: 'DrawerComponent',
          selector: 'ply-drawer',
          kind: 'component',
          description: 'Slide-over panel.',
          file: 'components/drawer/drawer.component.ts',
          members: [
            {
              kind: 'input',
              name: 'position',
              type: "'left' | 'right' | 'top' | 'bottom'",
              default: "'right'",
              description: 'Edge to slide from.',
            },
          ],
        },
      ],
    },
    'data-table': {
      name: 'data-table',
      importExample: "import { DataTableComponent } from './data-table/data-table.component';",
      apis: [
        {
          className: 'DataTableComponent',
          selector: 'ply-data-table',
          kind: 'component',
          description: 'Feature-rich data table.',
          file: 'components/data-table/data-table.component.ts',
          members: [
            {
              kind: 'input',
              name: 'virtualize',
              type: 'boolean',
              default: 'false',
              description: 'Enable windowed virtualization.',
            },
            {
              kind: 'output',
              name: '(sortChange)',
              type: 'DataTableSortChange',
              default: null,
              description: 'Emits active sort column and direction.',
            },
          ],
        },
      ],
    },
  },
};

describe('getComponent API reference enrichment', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    registry.resetApiReferenceCache();
  });

  it('returns public API signatures and importExample for Pro items without exposing source', async () => {
    vi.spyOn(registry, 'fetchIndex').mockResolvedValue(MOCK_INDEX);
    vi.spyOn(registry, 'fetchApiReference').mockResolvedValue(MOCK_API_REF);
    const freeSpy = vi.spyOn(registry, 'fetchFreeItem');

    const res = await getComponent({ name: 'data-table', includeSource: true });
    expect(res.isError).toBeUndefined();
    const payload = res.structuredContent as Record<string, any>;
    expect(payload.ok).toBe(true);
    expect(payload.tier).toBe('pro');
    expect(payload.source).toBeNull();
    expect(payload.files).toBeUndefined();
    expect(freeSpy).not.toHaveBeenCalled();

    expect(payload.importExample).toContain('DataTableComponent');
    expect(payload.apis).toHaveLength(1);
    expect(payload.apis[0].selector).toBe('ply-data-table');
    expect(payload.apis[0].members.map((m: any) => m.name)).toEqual(['virtualize', '(sortChange)']);
  });

  it('resolves aliases and includes API signatures on Free items without requiring includeSource', async () => {
    vi.spyOn(registry, 'fetchIndex').mockResolvedValue(MOCK_INDEX);
    vi.spyOn(registry, 'fetchApiReference').mockResolvedValue(MOCK_API_REF);
    vi.spyOn(registry, 'fetchFreeItem').mockResolvedValue({
      name: 'drawer',
      tier: 'free',
      category: 'component',
      dependencies: ['@angular/cdk'],
      registryDependencies: ['icon'],
      description: 'Slide-over drawer overlay.',
      usage: 'npx ply-ui-cli add drawer',
      keywords: ['sheet'],
      files: [{ name: 'drawer.component.ts', content: 'export class DrawerComponent {}' }],
    });

    const res = await getComponent({ name: 'sheet', includeSource: false });
    const payload = res.structuredContent as Record<string, any>;
    expect(payload.ok).toBe(true);
    expect(payload.name).toBe('drawer');
    expect(payload.requestedName).toBe('sheet');
    expect(payload.apis[0].selector).toBe('ply-drawer');
    expect(payload.files[0].content).toBeUndefined();
  });

  it('degrades gracefully when api-reference.json is unreachable', async () => {
    vi.spyOn(registry, 'fetchIndex').mockResolvedValue(MOCK_INDEX);
    vi.spyOn(registry, 'fetchApiReference').mockResolvedValue(null);

    const res = await getComponent({ name: 'data-table' });
    const payload = res.structuredContent as Record<string, any>;
    expect(payload.ok).toBe(true);
    expect(payload.importExample).toBeNull();
    expect(payload.apis).toEqual([]);
  });
});
