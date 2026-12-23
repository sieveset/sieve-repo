// Browser-side callers for the security rules tests, which run only under `npm run test:emulator`.
import {
  initializeTestEnvironment,
  type RulesTestContext,
  type RulesTestEnvironment,
} from '@firebase/rules-unit-testing';
import { EMULATOR_PROJECT_ID } from '../shared/infra/config';

/**
 * No rules are passed in: the emulators run the files firebase.json names, so the tests also prove
 * that firebase.json points at them.
 */
export function rulesEnvironment(): Promise<RulesTestEnvironment> {
  return initializeTestEnvironment({ projectId: EMULATOR_PROJECT_ID });
}

/** A signed-in user without the admin claim. */
export function signedInAs(env: RulesTestEnvironment, uid: string): RulesTestContext {
  return env.authenticatedContext(uid, { email_verified: true });
}

export function admin(env: RulesTestEnvironment): RulesTestContext {
  return env.authenticatedContext('admin', { admin: true, email_verified: true });
}

/** Holds the claim, but requireAdmin refuses them until their email is verified. */
export function unverifiedAdmin(env: RulesTestEnvironment): RulesTestContext {
  return env.authenticatedContext('unverified-admin', { admin: true, email_verified: false });
}
