import type { Auth, UserRecord } from 'firebase-admin/auth';
import type { UserId } from '../shared/domain';
import { setAdminClaim, type SetAdminClaimDeps } from '../shared/infra/auth';
import type { SeedOptions } from './options';
import type { SeedChange } from './report';

export type SeedAuth = SetAdminClaimDeps['auth'] & Pick<Auth, 'createUser' | 'updateUser'>;

export interface SeedAccountsDeps extends SetAdminClaimDeps {
  readonly auth: SeedAuth;
}

/**
 * Creates the user's Auth account, or repairs its email, verified flag and admin claim. An existing
 * account keeps its password: setting it again would end the user's sessions.
 */
export async function seedAccount(
  deps: SeedAccountsDeps,
  { emailFor, password }: SeedOptions,
  uid: UserId,
  admin: boolean,
): Promise<SeedChange> {
  const { auth } = deps;
  const email = emailFor(uid);
  const stored = await findAccount(auth, uid);

  const detailsDiffer = stored?.email?.toLowerCase() !== email || !stored.emailVerified;
  if (stored === undefined) {
    await auth.createUser({ uid, email, password, emailVerified: true });
  } else if (detailsDiffer) {
    await auth.updateUser(uid, { email, emailVerified: true });
  }

  const claimDiffers = (stored?.customClaims?.['admin'] === true) !== admin;
  if (claimDiffers) await setAdminClaim(deps, uid, admin);

  const record = `auth/${uid}`;
  if (stored === undefined) return { record, outcome: 'created' };
  return { record, outcome: detailsDiffer || claimDiffers ? 'repaired' : 'unchanged' };
}

async function findAccount(auth: SeedAuth, uid: UserId): Promise<UserRecord | undefined> {
  try {
    return await auth.getUser(uid);
  } catch (error) {
    if ((error as { code?: unknown }).code === 'auth/user-not-found') return undefined;
    throw error;
  }
}
