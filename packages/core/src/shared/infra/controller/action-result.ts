import type { DomainErrorCode, ValidationIssue } from '../../domain';
import type { ForbiddenCode, UnauthenticatedError } from '../auth';

/**
 * Everything a controller tells the browser about a failure. A broken invariant is a bug or bad data
 * rather than a refusal, so it is reported as `internal`.
 */
export type ActionErrorCode =
  | UnauthenticatedError['code']
  | ForbiddenCode
  | 'invalid-input'
  | Exclude<DomainErrorCode, 'invariant-violation'>
  | 'internal';

export interface ActionError {
  readonly code: ActionErrorCode;
  /** What to fix: input fields, or the business rules that block the command (with an empty `path`). */
  readonly issues?: readonly ValidationIssue[];
  /** Set on `internal` only: the `requestId` of the matching log line. */
  readonly ref?: string;
}

export type ActionResult<Data> =
  { readonly ok: true; readonly data: Data } | { readonly ok: false; readonly error: ActionError };
