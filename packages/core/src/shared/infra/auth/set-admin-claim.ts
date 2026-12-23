import type { Auth } from 'firebase-admin/auth';
import { asUserId, type UserId } from '../../domain';
import { CorruptDocumentError } from '../persistence';
import type { VerifySessionDeps } from './session';

export interface SetAdminClaimDeps {
  readonly auth: Pick<
    Auth,
    'getUser' | 'getUserByEmail' | 'setCustomUserClaims' | 'revokeRefreshTokens'
  >;
  readonly loadRoles: VerifySessionDeps['loadRoles'];
}

/** Something that still keeps an admin out of the console. */
export type AdminClaimWarning = 'email-unverified' | 'corrupt-users-document';

export interface AdminClaimResult {
  readonly uid: UserId;
  readonly warnings: readonly AdminClaimWarning[];
}

/**
 * Grants or removes the `admin` claim of a user, named by uid or email, and keeps their other claims.
 * A grant takes effect at their next sign-in. A removal also ends their sessions, which would
 * otherwise carry the claim until they expire.
 */
export async function setAdminClaim(
  deps: SetAdminClaimDeps,
  uidOrEmail: string,
  admin: boolean,
): Promise<AdminClaimResult> {
  const { auth } = deps;
  const user = uidOrEmail.includes('@')
    ? await auth.getUserByEmail(uidOrEmail)
    : await auth.getUser(uidOrEmail);
  const uid = asUserId(user.uid);

  if (!admin) {
    // Claims are stored as JSON, which drops an undefined field.
    await auth.setCustomUserClaims(uid, { ...user.customClaims, admin: undefined });
    await auth.revokeRefreshTokens(uid);
    return { uid, warnings: [] };
  }

  const warnings: AdminClaimWarning[] = [];
  if (!user.emailVerified) warnings.push('email-unverified');
  if (await hasCorruptUsersDocument(deps, uid)) warnings.push('corrupt-users-document');
  await auth.setCustomUserClaims(uid, { ...user.customClaims, admin: true });
  return { uid, warnings };
}

async function hasCorruptUsersDocument(
  { loadRoles }: SetAdminClaimDeps,
  uid: UserId,
): Promise<boolean> {
  try {
    await loadRoles(uid);
    return false;
  } catch (error) {
    if (error instanceof CorruptDocumentError) return true;
    throw error;
  }
}
