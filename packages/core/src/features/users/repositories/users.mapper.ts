// users documents <-> User (ADR-0006). Private to the users feature.
import type { UserId } from '../../../shared/domain';
import { instantToTimestamp, parseDoc, SCHEMA_VERSION } from '../../../shared/infra/persistence';
import type { DocumentData } from '../../../shared/infra/uow';
import type { ReviewerDetails, User } from '../domain';
import { usersSchema } from './users.schema';

export const USERS = 'users';

export function userToDoc(user: User): DocumentData {
  return {
    schemaVersion: SCHEMA_VERSION,
    roles: [...user.roles],
    reviewer: user.reviewer === null ? null : reviewerToDoc(user.reviewer),
  };
}

function reviewerToDoc(reviewer: ReviewerDetails): DocumentData {
  const agreement = reviewer.volunteerAgreement;
  return {
    active: reviewer.active,
    qualifications: reviewer.qualifications.map(({ roleId, tier }) => ({ roleId, tier })),
    conflictClientIds: [...reviewer.conflictClientIds],
    volunteerAgreement:
      agreement === null
        ? null
        : {
            program: agreement.program,
            termsVersion: agreement.termsVersion,
            agreedAt: instantToTimestamp(agreement.agreedAt),
            recordedBy: agreement.recordedBy,
            revokedAt:
              agreement.revokedAt === null ? null : instantToTimestamp(agreement.revokedAt),
          },
  };
}

export function userFromDoc(id: UserId, data: DocumentData): User {
  const { roles, reviewer } = parseDoc(USERS, id, usersSchema, data);
  return { id, roles, reviewer };
}
