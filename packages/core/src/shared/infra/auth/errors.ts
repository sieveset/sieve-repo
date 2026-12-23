/**
 * Refusals from the auth layer, before any domain code runs. They are not DomainErrors; a controller
 * reports each one by its `code`.
 */

/** Nobody is signed in: no valid session, or an ID token that can't start one. */
export class UnauthenticatedError extends Error {
  readonly code = 'unauthenticated';

  constructor(message = 'No valid session', options?: ErrorOptions) {
    super(message, options);
    this.name = 'UnauthenticatedError';
  }
}

export type ForbiddenCode = 'forbidden' | 'email-unverified';

/** Signed in, but may not act in the capacity asked for. */
export class ForbiddenError extends Error {
  constructor(readonly code: ForbiddenCode) {
    super(
      code === 'email-unverified'
        ? 'The email address is not verified'
        : 'The user does not hold the required capacity',
    );
    this.name = 'ForbiddenError';
  }
}
