import { describe, expect, it } from 'vitest';
import { CITIES, cleanSearch, isOneOf, parseBoundedNumber } from '@/lib/options';

describe('query parameter validation', () => {
  it('accepts only supported enum values', () => {
    expect(isOneOf('penang', CITIES)).toBe(true);
    expect(isOneOf('not-a-city', CITIES)).toBe(false);
  });

  it('clamps finite numbers and falls back for invalid input', () => {
    expect(parseBoundedNumber('150', 0, 0, 100)).toBe(100);
    expect(parseBoundedNumber('-1', 0, 0, 100)).toBe(0);
    expect(parseBoundedNumber('NaN', 25, 0, 100)).toBe(25);
  });

  it('trims and limits search input', () => {
    expect(cleanSearch('  nasi lemak  ')).toBe('nasi lemak');
    expect(cleanSearch('x'.repeat(120))).toHaveLength(100);
  });
});
