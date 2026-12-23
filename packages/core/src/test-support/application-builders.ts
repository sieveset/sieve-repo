// Entity builders for the domain tests.
import { addMinutes } from '../shared/domain';
import type { Application, ApplicationStatus } from '../features/applications/domain';
import { POLICY, PRO_ID, T0, USD, applicationId, evidencePackageId, jobId } from './fixtures';

const QUALIFIED_OR_LATER: readonly ApplicationStatus[] = [
  'qualified',
  'in-review',
  'shortlisted',
  'not-shortlisted',
];

/** An Application in `status` for job-1 by pro-1, created at T0. */
export function applicationIn(
  status: ApplicationStatus,
  overrides: Partial<Application> = {},
): Application {
  const qualified = QUALIFIED_OR_LATER.includes(status);
  return {
    id: applicationId('app-1'),
    jobId: jobId('job-1'),
    professionalId: PRO_ID,
    status,
    createdAt: T0,
    updatedAt: T0,
    screening: {
      startedAt: T0,
      expiresAt: addMinutes(T0, POLICY.screeningSessionMinutes),
      questionVersionIds: [],
      passMark: POLICY.passMark,
      submittedAt: status === 'screening' ? null : T0,
      knowledgeScore: status === 'screening' ? null : 8,
      failedEligibilityChecks: [],
    },
    screeningFailureReason: status === 'screening-failed' ? 'knowledge' : null,
    rate: qualified ? USD(9_000) : null,
    evidencePackageId: qualified ? evidencePackageId('evidence-1') : null,
    qualifiedAt: qualified ? T0 : null,
    rank: ['shortlisted', 'not-shortlisted'].includes(status) ? 1 : null,
    panelScore: null,
    withdrawnAt: null,
    withdrawnAfterPanelStart: false,
    deliveredAt: null,
    voidedAt: null,
    ...overrides,
  };
}
