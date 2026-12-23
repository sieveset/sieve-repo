/**
 * Every error thrown by domain code is a DomainError subclass with a stable `code`.
 * Callers branch on `code` (or `instanceof`), never on `message`.
 */
export type DomainErrorCode =
  | 'illegal-transition'
  | 'actor-not-allowed'
  | 'guard-violation'
  | 'validation-failed'
  | 'invariant-violation';

export abstract class DomainError extends Error {
  abstract readonly code: DomainErrorCode;

  protected constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}

/** No transition row exists for (current state, event). */
export class IllegalTransitionError extends DomainError {
  readonly code = 'illegal-transition';
  readonly machine: string;
  readonly from: string;
  readonly event: string;

  constructor(machine: string, from: string, event: string) {
    super(`${machine}: event "${event}" is not allowed in state "${from}"`);
    this.machine = machine;
    this.from = from;
    this.event = event;
  }
}

export type ActorNotAllowedReason = 'actor-kind' | 'not-owner';

/** The actor's kind may not fire this event, or the actor does not own the entity. */
export class ActorNotAllowedError extends DomainError {
  readonly code = 'actor-not-allowed';
  readonly machine: string;
  readonly event: string;
  readonly actorKind: string;
  readonly reason: ActorNotAllowedReason;

  constructor(machine: string, event: string, actorKind: string, reason: ActorNotAllowedReason) {
    super(`${machine}: actor "${actorKind}" may not fire "${event}" (${reason})`);
    this.machine = machine;
    this.event = event;
    this.actorKind = actorKind;
    this.reason = reason;
  }
}

/** A business rule blocks the command. `violations` holds stable kebab-case codes. */
export class GuardViolationError extends DomainError {
  readonly code = 'guard-violation';
  readonly violations: readonly string[];

  constructor(violations: readonly string[]) {
    super(`Guard violation: ${violations.join(', ')}`);
    this.violations = violations;
  }
}

export interface ValidationIssue {
  readonly path: string;
  readonly code: string;
}

/** Input data is malformed (wrong range, missing field, inconsistent shape). */
export class ValidationError extends DomainError {
  readonly code = 'validation-failed';
  readonly issues: readonly ValidationIssue[];

  constructor(issues: readonly ValidationIssue[]) {
    super(`Validation failed: ${issues.map((i) => `${i.path}:${i.code}`).join(', ')}`);
    this.issues = issues;
  }
}

/** Something that must never happen happened (programming error or corrupt data). */
export class InvariantViolationError extends DomainError {
  readonly code = 'invariant-violation';
  readonly invariant: string;

  constructor(invariant: string) {
    super(`Invariant violated: ${invariant}`);
    this.invariant = invariant;
  }
}

/** Throws GuardViolationError when `violations` is non-empty. */
export function throwIfViolations(violations: readonly string[]): void {
  if (violations.length > 0) {
    throw new GuardViolationError(violations);
  }
}

/** Throws ValidationError when `issues` is non-empty. */
export function throwIfIssues(issues: readonly ValidationIssue[]): void {
  if (issues.length > 0) {
    throw new ValidationError(issues);
  }
}
