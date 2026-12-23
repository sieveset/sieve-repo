import { describe, expect, it } from 'vitest';
import {
  ActorNotAllowedError,
  DomainError,
  GuardViolationError,
  IllegalTransitionError,
  InvariantViolationError,
  ValidationError,
  throwIfIssues,
  throwIfViolations,
} from './index';

describe('errors', () => {
  it('IllegalTransitionError carries machine, from, event and code', () => {
    const e = new IllegalTransitionError('Job', 'draft', 'publish');
    expect(e).toBeInstanceOf(DomainError);
    expect(e).toBeInstanceOf(Error);
    expect(e.code).toBe('illegal-transition');
    expect([e.machine, e.from, e.event]).toEqual(['Job', 'draft', 'publish']);
    expect(e.name).toBe('IllegalTransitionError');
    expect(e.message).toContain('publish');
  });

  it('ActorNotAllowedError carries machine, event, actorKind, reason and code', () => {
    const e = new ActorNotAllowedError('Job', 'submit', 'reviewer', 'not-owner');
    expect(e.code).toBe('actor-not-allowed');
    expect([e.machine, e.event, e.actorKind, e.reason]).toEqual([
      'Job',
      'submit',
      'reviewer',
      'not-owner',
    ]);
    expect(e.name).toBe('ActorNotAllowedError');
  });

  it('GuardViolationError carries violations', () => {
    const e = new GuardViolationError(['a', 'b']);
    expect(e.code).toBe('guard-violation');
    expect(e.violations).toEqual(['a', 'b']);
    expect(e.message).toContain('a, b');
  });

  it('ValidationError carries issues', () => {
    const e = new ValidationError([{ path: 'x', code: 'required' }]);
    expect(e.code).toBe('validation-failed');
    expect(e.issues).toEqual([{ path: 'x', code: 'required' }]);
    expect(e.message).toContain('x:required');
  });

  it('InvariantViolationError carries the invariant', () => {
    const e = new InvariantViolationError('posting-unbalanced');
    expect(e.code).toBe('invariant-violation');
    expect(e.invariant).toBe('posting-unbalanced');
  });

  it('throwIfViolations / throwIfIssues throw only when non-empty', () => {
    expect(() => {
      throwIfViolations([]);
    }).not.toThrow();
    expect(() => {
      throwIfViolations(['x']);
    }).toThrow(GuardViolationError);
    expect(() => {
      throwIfIssues([]);
    }).not.toThrow();
    expect(() => {
      throwIfIssues([{ path: 'p', code: 'c' }]);
    }).toThrow(ValidationError);
  });
});
