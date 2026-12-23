import { describe, expect, it } from 'vitest';
import { isBlank } from './index';

describe('text', () => {
  it('isBlank: null, empty and whitespace-only text is blank', () => {
    expect(isBlank(null)).toBe(true);
    expect(isBlank('')).toBe(true);
    expect(isBlank(' \t\n')).toBe(true);
    expect(isBlank(' a ')).toBe(false);
  });
});
