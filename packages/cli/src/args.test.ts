import { describe, expect, it } from 'vitest';
import { parseArgs } from './args';

describe('parseArgs', () => {
  it('parses value flags with space and = forms', () => {
    const parsed = parseArgs([
      'theme',
      'supabase',
      '--project',
      'admin',
      '--radius=0.75rem',
      '--hue',
      '210',
      '--dry-run',
    ]);
    expect(parsed.command).toBe('theme');
    expect(parsed.positionals).toEqual(['supabase']);
    expect(parsed.flags.project).toBe('admin');
    expect(parsed.flags.radius).toBe('0.75rem');
    expect(parsed.flags.hue).toBe('210');
    expect(parsed.flags.dryRun).toBe(true);
  });

  it('supports short aliases -p, -n, -y, -f, -o', () => {
    const parsed = parseArgs(['remove', 'card', '-p', 'portal', '-n', '-y', '-f', '-o']);
    expect(parsed.command).toBe('remove');
    expect(parsed.positionals).toEqual(['card']);
    expect(parsed.flags.project).toBe('portal');
    expect(parsed.flags.dryRun).toBe(true);
    expect(parsed.flags.yes).toBe(true);
    expect(parsed.flags.force).toBe(true);
    expect(parsed.flags.overwrite).toBe(true);
  });

  it('throws when a value flag omits its argument or an unknown flag is passed', () => {
    expect(() => parseArgs(['init', '--project'])).toThrow(/requires a value/);
    expect(() => parseArgs(['init', '--bogus'])).toThrow(/Unknown option/);
  });
});
