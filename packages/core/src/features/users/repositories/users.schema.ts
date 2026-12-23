// The stored shape of a users document (ADR-0006). Private to the users feature.
import { z } from 'zod';
import { asRoleId, asUserId, ROLES } from '../../../shared/domain';
import { idSchema, instantSchema, schemaVersionSchema } from '../../../shared/infra/persistence';
import { PANEL_TIERS } from '../../jobs';

const volunteerAgreementSchema = z.object({
  program: z.string(),
  termsVersion: z.string(),
  agreedAt: instantSchema,
  recordedBy: z.enum(['reviewer', 'admin']),
  revokedAt: instantSchema.nullable(),
});

const reviewerSchema = z.object({
  active: z.boolean(),
  qualifications: z.array(z.object({ roleId: idSchema(asRoleId), tier: z.enum(PANEL_TIERS) })),
  conflictClientIds: z.array(idSchema(asUserId)),
  volunteerAgreement: volunteerAgreementSchema.nullable(),
});

export const usersSchema = z.object({
  schemaVersion: schemaVersionSchema,
  roles: z.array(z.enum(ROLES)),
  reviewer: reviewerSchema.nullable(),
});
