import { formatTaka } from '@easypos/shared';
import { describe, expect, it } from 'vitest';
import { assertPoisha } from '../../../src/lib/money';

describe('money', () => {
  it('shows taka with lakh grouping', () => {
    expect(formatTaka(12500000)).toBe('৳1,25,000');
    expect(formatTaka(99900)).toBe('৳999');
    expect(formatTaka(12550)).toBe('৳125.50');
    expect(formatTaka(-5000)).toBe('-৳50');
  });

  it('accepts only whole poisha', () => {
    expect(assertPoisha(1250)).toBe(1250);
    expect(() => assertPoisha(12.5)).toThrow();
    expect(() => assertPoisha('12')).toThrow();
  });
});
