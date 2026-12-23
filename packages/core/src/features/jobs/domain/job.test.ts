import { describe, expect, it } from 'vitest';
import { jobIn } from '../../../test-support/job-builders';
import { requirePolicy, requirePricing } from './index';

describe('requirePolicy / requirePricing', () => {
  it('return the frozen values or throw before approval', () => {
    expect(requirePolicy(jobIn('awaiting-payment')).occcThreshold).toBe(0.7);
    expect(requirePricing(jobIn('awaiting-payment')).tier).toBe('standard');
    expect(() => requirePolicy(jobIn('draft'))).toThrow('job-policy-missing');
    expect(() => requirePricing(jobIn('draft'))).toThrow('job-pricing-missing');
  });
});
