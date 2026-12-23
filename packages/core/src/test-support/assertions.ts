// Assertion helpers for the domain tests.
import { expect } from 'vitest';
import {
  ActorNotAllowedError,
  GuardViolationError,
  IllegalTransitionError,
  InvariantViolationError,
  ValidationError,
  type ActorNotAllowedReason,
} from '../shared/domain';

function capture(fn: () => unknown): unknown {
  try {
    fn();
  } catch (e) {
    return e;
  }
  throw new Error('expected the call to throw, but it returned normally');
}

/** The GuardViolationError codes thrown by `fn` (fails if something else is thrown). */
export function guardViolationsOf(fn: () => unknown): readonly string[] {
  const e = capture(fn);
  expect(e).toBeInstanceOf(GuardViolationError);
  return (e as GuardViolationError).violations;
}

/** The ValidationError issues thrown by `fn`, as 'path:code' strings. */
export function validationIssuesOf(fn: () => unknown): readonly string[] {
  const e = capture(fn);
  expect(e).toBeInstanceOf(ValidationError);
  return (e as ValidationError).issues.map((i) => `${i.path}:${i.code}`);
}

/** The InvariantViolationError invariant thrown by `fn`. */
export function invariantOf(fn: () => unknown): string {
  const e = capture(fn);
  expect(e).toBeInstanceOf(InvariantViolationError);
  return (e as InvariantViolationError).invariant;
}

export function expectIllegalTransition(fn: () => unknown): void {
  expect(capture(fn)).toBeInstanceOf(IllegalTransitionError);
}

export function expectActorNotAllowed(fn: () => unknown, reason: ActorNotAllowedReason): void {
  const e = capture(fn);
  expect(e).toBeInstanceOf(ActorNotAllowedError);
  expect((e as ActorNotAllowedError).reason).toBe(reason);
}
