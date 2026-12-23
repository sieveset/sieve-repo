'use server';

import { z } from 'zod';
import { asUserId } from '@sieve/core/shared';
import { requireAdmin } from '@sieve/core/infra/auth';
import {
  decideReviewerAdmission as decide,
  REVIEWER_ADMISSION_DECISIONS,
} from '@sieve/core/users';
import { action } from '@/server/controller';
import { ids, logger } from '@/server/deps';
import { getNotifier } from '@/server/notifier';

/**
 * An Admin's Reviewer Admission decision. Until issue 07 it only sends the email; issue 07 makes it
 * record the decision too. Until then the page records the decision itself and calls this only
 * after that write succeeds, and this can't check that the User asked to become a Reviewer
 * (accepted risk, issue 02 task 7).
 */
export const decideReviewerAdmission = action({
  input: z.object({
    uid: z.string().min(1),
    decision: z.enum(REVIEWER_ADMISSION_DECISIONS),
  }),
  auth: requireAdmin,
  handler: ({ input, auth }) =>
    decide(
      { notifier: getNotifier(), ids, logger },
      { uid: asUserId(input.uid), decision: input.decision },
      auth,
    ),
});
