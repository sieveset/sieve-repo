import { describe, expect, it } from 'vitest';
import {
  ActorNotAllowedError,
  adminActor,
  asUserId,
  clientActor,
  reviewerActor,
  SYSTEM_ACTOR,
} from '../../../shared/domain';
import { FakeIdGenerator } from '../../../test-support/fake-id-generator';
import { FakeLogger } from '../../../test-support/fake-logger';
import { FakeNotifier } from '../../../test-support/fake-notifier';
import { decideReviewerAdmission } from './reviewer-admission';

const ADMIN = adminActor(asUserId('admin-1'));
const ADA = asUserId('ada');

function setup() {
  const notifier = new FakeNotifier();
  const logger = new FakeLogger();
  const deps = { notifier, ids: new FakeIdGenerator('decision'), logger };
  return { notifier, logger, deps };
}

describe('decideReviewerAdmission', () => {
  it.each([
    ['admitted', 'reviewer-admitted'],
    ['turned-down', 'reviewer-turned-down'],
  ] as const)('emails a User who was %s', async (decision, kind) => {
    const { notifier, deps } = setup();

    const result = await decideReviewerAdmission(deps, { uid: ADA, decision }, ADMIN);

    expect(result).toEqual({ email: 'sent' });
    expect(notifier.sent).toEqual([{ kind, to: ADA, decisionId: 'decision-1' }]);
  });

  it.each([
    ['a Client', clientActor(asUserId('client-1'))],
    ['a Reviewer', reviewerActor(asUserId('reviewer-1'))],
    ['the system', SYSTEM_ACTOR],
  ])('refuses %s, sending nothing', async (_label, actor) => {
    const { notifier, deps } = setup();

    await expect(
      decideReviewerAdmission(deps, { uid: ADA, decision: 'admitted' }, actor),
    ).rejects.toThrow(ActorNotAllowedError);
    expect(notifier.sent).toEqual([]);
  });

  it.each([
    ['no-address', { email: 'not-sent', reason: 'no-address' }],
    ['unverified-address', { email: 'not-sent', reason: 'unverified-address' }],
    ['rejected', { email: 'not-sent', reason: 'rejected' }],
    ['not-delivered', { email: 'not-sent', reason: 'not-delivered' }],
    ['unavailable', { email: 'unknown' }],
  ] as const)('reports a send that failed as %s', async (reason, expected) => {
    const { notifier, deps } = setup();
    notifier.failWith(reason);

    const result = await decideReviewerAdmission(deps, { uid: ADA, decision: 'admitted' }, ADMIN);

    expect(result).toEqual(expected);
  });

  it('throws an unexpected error as it is', async () => {
    const { notifier, deps } = setup();
    const bug = new TypeError('a bug');
    notifier.failWith(bug);

    await expect(
      decideReviewerAdmission(deps, { uid: ADA, decision: 'turned-down' }, ADMIN),
    ).rejects.toBe(bug);
  });

  it('writes one audit line per send, naming who decided but no address or name', async () => {
    const { logger, deps } = setup();

    await decideReviewerAdmission(deps, { uid: ADA, decision: 'turned-down' }, ADMIN);

    expect(logger.entries).toEqual([
      {
        severity: 'INFO',
        message: 'Reviewer Admission email',
        context: {
          adminUid: 'admin-1',
          targetUid: 'ada',
          kind: 'reviewer-turned-down',
          decisionId: 'decision-1',
        },
      },
    ]);
  });
});
