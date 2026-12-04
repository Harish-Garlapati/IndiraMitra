import { describe, expect, it } from 'vitest';
import { formatCurrencyINR, formatDateShort } from '../lib/utils';

describe('Web Utility Helpers', () => {
  it('formats INR currency amounts accurately', () => {
    expect(formatCurrencyINR('50000.00')).toBe('₹50,000.00');
    expect(formatCurrencyINR(1250.5)).toBe('₹1,250.50');
    expect(formatCurrencyINR(null)).toBe('₹0.00');
  });

  it('formats ISO dates cleanly', () => {
    expect(formatDateShort(null)).toBe('—');
    expect(formatDateShort('2026-12-04T00:00:00.000Z')).toContain('2026');
  });
});
