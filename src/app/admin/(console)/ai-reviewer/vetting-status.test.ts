import { describe, expect, it } from 'vitest';
import { aiVettingLabel } from './vetting-status';

describe('aiVettingLabel', () => {
  it.each([
    [undefined, 'Not run'],
    ['Completed', 'Completed'],
    ['In Progress', 'Did not finish'],
    ['Error', 'Did not finish'],
  ])('labels a stored status of %s as "%s"', (stored, label) => {
    expect(aiVettingLabel(stored)).toBe(label);
  });
});
