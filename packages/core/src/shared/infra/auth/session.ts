import type { Auth, DecodedIdToken } from 'firebase-admin/auth';
import { asUserId, DAY_MS, MINUTE_MS, type Role, type UserId } from '../../domain';
import type { Clock } from '../clock';
import { UnauthenticatedError } from './errors';
import type { Principal } from './principal';

/** The Firebase Admin Auth calls behind a session. */
export type SessionAuth = Pick<
  Auth,
  | 'verifySessionCookie'
  | 'verifyIdToken'
  | 'createSessionCookie'
  | 'getUser'
  | 'revokeRefreshTokens'
>;

export interface VerifySessionDeps {
  readonly auth: SessionAuth;
  /** The Roles recorded on a User; none when they have no users document yet. */
  readonly loadRoles: (uid: UserId) => Promise<readonly Role[]>;
}

/**
 * The Principal behind a session cookie, or null for an anonymous visitor: no cookie, one that is
 * malformed, expired or revoked, or a disabled or deleted user. Any other failure is rethrown,
 * including CorruptDocumentError from `loadRoles`.
 */
export async function verifySession(
  { auth, loadRoles }: VerifySessionDeps,
  cookie: string | undefined,
): Promise<Principal | null> {
  const claims = await verifyCookie(auth, cookie);
  if (claims === null) return null;
  const uid = asUserId(claims.uid);
  return {
    uid,
    roles: await loadRoles(uid),
    isAdmin: claims['admin'] === true,
    // The cookie keeps the claim it was minted with. Asking again lets a verification take effect on
    // the next request; verified users never pay for the extra call.
    emailVerified: claims.email_verified === true || (await auth.getUser(uid)).emailVerified,
  };
}

/** How long a session lasts before the user signs in again (ADR-0007). */
export const SESSION_DURATION_MS = 7 * DAY_MS;

/** A session starts only from a sign-in this recent, so a stolen older ID token can't start one. */
const MAX_SIGN_IN_AGE_MS = 5 * MINUTE_MS;

export interface MintSessionDeps {
  readonly auth: SessionAuth;
  readonly clock: Clock;
}

/**
 * The value of a new session cookie, from the ID token of a user who just signed in.
 * UnauthenticatedError when Firebase refuses the token or the sign-in is more than 5 minutes old.
 */
export async function mintSession(
  { auth, clock }: MintSessionDeps,
  idToken: string,
): Promise<string> {
  const { auth_time: signedInAt } = await verifyIdToken(auth, idToken);
  if (clock.now() - signedInAt * 1000 > MAX_SIGN_IN_AGE_MS) {
    throw new UnauthenticatedError('The sign-in is too old to start a session');
  }
  return auth.createSessionCookie(idToken, { expiresIn: SESSION_DURATION_MS });
}

/**
 * Ends every session of the cookie's user, on all their devices. A missing or refused cookie has
 * nothing to end. Roles are never loaded, so a corrupt users document can't block a sign-out.
 */
export async function endSession(
  { auth }: { readonly auth: SessionAuth },
  cookie: string | undefined,
): Promise<void> {
  const claims = await verifyCookie(auth, cookie);
  if (claims !== null) await auth.revokeRefreshTokens(claims.uid);
}

async function verifyIdToken(auth: SessionAuth, idToken: string): Promise<DecodedIdToken> {
  try {
    return await auth.verifyIdToken(idToken, true);
  } catch (error) {
    if (!isCredentialRefusal(error)) throw error;
    throw new UnauthenticatedError('Firebase refused the ID token', { cause: error });
  }
}

async function verifyCookie(
  auth: SessionAuth,
  cookie: string | undefined,
): Promise<DecodedIdToken | null> {
  if (cookie === undefined || cookie === '') return null;
  try {
    return await auth.verifySessionCookie(cookie, true);
  } catch (error) {
    if (isCredentialRefusal(error)) return null;
    throw error;
  }
}

const REFUSAL_CODES: ReadonlySet<unknown> = new Set([
  'auth/argument-error',
  'auth/id-token-expired',
  'auth/id-token-revoked',
  'auth/session-cookie-expired',
  'auth/session-cookie-revoked',
  'auth/user-disabled',
  'auth/user-not-found',
]);

/**
 * The SDK also reports `auth/argument-error`, the code of a malformed token, when it can't fetch
 * Google's public keys. Only the message tells them apart; if it ever changes, an outage reads as a
 * refusal, which fails closed.
 */
const KEY_FETCH_FAILURE = /^Error (?:while making request|fetching public keys)/;

/** Whether Firebase refused the cookie or ID token itself, rather than failing to check it. */
function isCredentialRefusal(error: unknown): boolean {
  return (
    error instanceof Error &&
    REFUSAL_CODES.has((error as { code?: unknown }).code) &&
    !KEY_FETCH_FAILURE.test(error.message)
  );
}
