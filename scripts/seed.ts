// Fills a dev project with users, settings, prices and categories. Safe to run again.
// Usage: npm run seed:emulator (the running emulators), or npm run seed (the shell's environment:
// SIEVE_ENV, FIREBASE_PROJECT_ID, a credential and SEED_PASSWORD).
// --expect-no-changes fails if anything was created or repaired. CI uses it on a second run.
import { connect } from 'node:net';
import { parseArgs } from 'node:util';
import { SystemClock } from '@sieve/core/infra/clock';
import { getConfig, type FirebaseEmulators } from '@sieve/core/infra/config';
import { auth, firestore } from '@sieve/core/infra/firebase';
import { FirestoreAutoIdGenerator } from '@sieve/core/infra/ids';
import { createStdoutLogger } from '@sieve/core/infra/logger';
import { FirestoreDocumentReader, FirestoreUnitOfWork } from '@sieve/core/infra/uow';
import { runSeed, type SeedReport } from '@sieve/core/seed';

const START_EMULATORS =
  'npx firebase emulators:start --only auth,firestore,storage --project demo-sieve';

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: { 'expect-no-changes': { type: 'boolean', default: false } },
  });
  const config = getConfig();
  const { projectId, emulators } = config.firebase;
  console.log(`Target: ${projectId} (${emulators === undefined ? config.sieveEnv : 'emulators'})`);
  if (emulators !== undefined) await requireRunning(emulators);

  const db = firestore();
  const report = await runSeed({
    config,
    env: process.env,
    auth: auth(),
    uow: new FirestoreUnitOfWork({
      db,
      ids: new FirestoreAutoIdGenerator(),
      logger: createStdoutLogger(new SystemClock()),
    }),
    reader: new FirestoreDocumentReader(db),
  });
  print(report);

  const changed = report.changes.some(({ outcome }) => outcome !== 'unchanged');
  if (values['expect-no-changes'] && changed) {
    throw new Error('Expected no changes, but the seed created or repaired the records above.');
  }
}

/** Without this check, the Firestore client keeps retrying a closed port for a long time. */
async function requireRunning({ firestoreHost, authHost }: FirebaseEmulators): Promise<void> {
  const running = await Promise.all([firestoreHost, authHost].map(accepts));
  if (running.includes(false)) {
    throw new Error(`The emulators aren't running. Start them with:\n  ${START_EMULATORS}`);
  }
}

function accepts(address: string): Promise<boolean> {
  const { hostname, port } = new URL(`http://${address}`);
  return new Promise((resolve) => {
    const socket = connect({ host: hostname, port: Number(port), timeout: 2000 });
    const finish = (accepted: boolean) => {
      socket.destroy();
      resolve(accepted);
    };
    socket.once('connect', () => finish(true));
    socket.once('timeout', () => finish(false));
    socket.once('error', () => finish(false));
  });
}

function print({ changes, password }: SeedReport): void {
  for (const outcome of ['created', 'repaired', 'unchanged'] as const) {
    const records = changes.filter((change) => change.outcome === outcome);
    console.log(`${outcome}: ${records.length}`);
    if (outcome !== 'unchanged') for (const { record } of records) console.log(`  ${record}`);
  }
  const source =
    password.source === 'SEED_PASSWORD' ? 'SEED_PASSWORD' : 'the documented default (see README.md)';
  console.log(`Password for new accounts: ${source}`);
  if (password.keptFor.length > 0) {
    console.log(
      `Existing accounts that kept their password: ${password.keptFor.length}. To change one, delete the account and seed again.`,
    );
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
