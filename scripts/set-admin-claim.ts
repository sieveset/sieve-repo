// Grants or removes the `admin` claim, which opens the admin console.
// Usage: npx tsx scripts/set-admin-claim.ts <uid|email> [--remove]
// Needs the same environment as the app: SIEVE_ENV, FIREBASE_PROJECT_ID and a credential.
import { parseArgs } from 'node:util';
import { setAdminClaim, type AdminClaimWarning } from '@sieve/core/infra/auth';
import { getConfig } from '@sieve/core/infra/config';
import { auth, firestore } from '@sieve/core/infra/firebase';
import { FirestoreDocumentReader } from '@sieve/core/infra/uow';
import { UserRepository } from '@sieve/core/users';

const WARNINGS: Readonly<Record<AdminClaimWarning, string>> = {
  'email-unverified': 'their email is not verified',
  'corrupt-users-document':
    'their users document is in the legacy shape (delete it if it holds only test data)',
};

async function main(): Promise<void> {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { remove: { type: 'boolean', default: false } },
  });
  const [user, ...extra] = positionals;
  if (user === undefined || extra.length > 0) {
    throw new Error('Usage: npx tsx scripts/set-admin-claim.ts <uid|email> [--remove]');
  }

  const { sieveEnv, firebase } = getConfig();
  const users = new UserRepository({ reader: new FirestoreDocumentReader(firestore()) });
  const { uid, warnings } = await setAdminClaim(
    { auth: auth(), loadRoles: (id) => users.loadRoles(id) },
    user,
    !values.remove,
  );

  const where = `${firebase.projectId} (${sieveEnv})`;
  console.log(
    values.remove
      ? `Removed the admin claim from ${uid} in ${where} and ended their sessions.`
      : `Granted the admin claim to ${uid} in ${where}. It takes effect at their next sign-in.`,
  );
  for (const warning of warnings) {
    console.warn(`Warning: they can't open the console yet, because ${WARNINGS[warning]}.`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
