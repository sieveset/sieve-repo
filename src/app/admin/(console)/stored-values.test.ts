import { describe, expect, it } from 'vitest';
import { storedDate, storedText } from './stored-values';

describe('storedText', () => {
  it('returns stored text', () => {
    expect(storedText('Ada', 'No name')).toBe('Ada');
  });

  it.each([undefined, null, '', 1, ['Ada'], { name: 'Ada' }])('falls back for %j', (value) => {
    expect(storedText(value, 'No name')).toBe('No name');
  });
});

describe('storedDate', () => {
  it('returns the date of a stored timestamp', () => {
    const date = new Date('2026-12-08T10:00:00Z');
    expect(storedDate({ toDate: () => date })).toEqual(date);
  });

  it.each([undefined, null, 'x', 1, {}, { toDate: 'x' }])('returns null for %j', (value) => {
    expect(storedDate(value)).toBeNull();
  });
});
