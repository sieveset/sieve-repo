import type { PanelTier } from '../features/jobs';
import type { VolunteerAgreement } from '../features/reviews';
import { UserRepository, type User } from '../features/users';
import { asRoleId, asUserId, type Role, type UserId } from '../shared/domain';
import { docRef } from '../shared/infra/uow';
import { seedAccount, type SeedAuth } from './accounts';
import { resetDocuments, type SeedDocumentsDeps } from './documents';
import type { SeedOptions } from './options';
import type { SeedChange } from './report';
import { SEEDED_AT } from './seeded-at';

/** The role every seeded Reviewer is qualified on. */
export const SEED_ROLE_ID = asRoleId('seed-role-data-analyst');

/** The only seeded user with the `admin` claim, which is never recorded as a Role. */
const SEED_ADMIN_ID = asUserId('seed-admin');

function user(id: string, ...roles: Role[]): User {
  return { id: asUserId(id), roles, reviewer: null };
}

function reviewer(
  id: string,
  tier: PanelTier,
  volunteerAgreement: VolunteerAgreement | null = null,
): User {
  return {
    ...user(id, 'reviewer'),
    reviewer: {
      active: true,
      qualifications: [{ roleId: SEED_ROLE_ID, tier }],
      conflictClientIds: [],
      volunteerAgreement,
    },
  };
}

/**
 * Six Seniors, because nobody is assigned to the same Job twice: a Senior panel that loses a Reviewer
 * and then expands to five uses six. One Standard Reviewer is enough to be refused as tier-too-low.
 */
const SEED_USERS: readonly User[] = [
  user(SEED_ADMIN_ID),
  user('seed-client', 'client'),
  user('seed-professional', 'professional'),
  reviewer('seed-reviewer-1', 'standard'),
  reviewer('seed-reviewer-2', 'senior'),
  reviewer('seed-reviewer-3', 'senior'),
  reviewer('seed-reviewer-4', 'senior'),
  reviewer('seed-reviewer-5', 'senior'),
  reviewer('seed-reviewer-6', 'senior'),
  reviewer('seed-reviewer-volunteer', 'senior', {
    program: 'pilot',
    termsVersion: 'dev-placeholder',
    agreedAt: SEEDED_AT,
    recordedBy: 'reviewer',
    revokedAt: null,
  }),
];

export interface SeededUsers {
  readonly changes: readonly SeedChange[];
  /** The users whose account already existed, and so kept its password. */
  readonly passwordKeptFor: readonly UserId[];
}

export async function seedUsers(
  deps: SeedDocumentsDeps & { readonly auth: SeedAuth },
  options: SeedOptions,
): Promise<SeededUsers> {
  const users = new UserRepository(deps);
  const documents = await resetDocuments(
    deps,
    SEED_USERS.map(({ id }) => docRef('users', id)),
    (tx) => {
      for (const seeded of SEED_USERS) users.save(tx, seeded);
    },
  );

  const accountDeps = { auth: deps.auth, loadRoles: (uid: UserId) => users.loadRoles(uid) };
  const accounts: SeedChange[] = [];
  const passwordKeptFor: UserId[] = [];
  for (const { id } of SEED_USERS) {
    const change = await seedAccount(accountDeps, options, id, id === SEED_ADMIN_ID);
    accounts.push(change);
    if (change.outcome !== 'created') passwordKeptFor.push(id);
  }
  return { changes: [...documents, ...accounts], passwordKeptFor };
}
