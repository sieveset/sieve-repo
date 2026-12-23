// The stored shape of a platform settings version (ADR-0006). Private to shared/infra/settings.
import { z } from 'zod';
import {
  AGGREGATION_METHOD_VERSIONS,
  AGREEMENT_METHODS,
  asRoleId,
  PANEL_AGGREGATIONS,
  REVIEW_ACCEPTANCE_MODES,
  TIE_HANDLINGS,
  type PlatformSettings,
} from '../../domain';
import { idSchema } from '../persistence';

const wholeNumber = z.number().int().safe();

export const platformSettingsSchema: z.ZodType<PlatformSettings, z.ZodTypeDef, unknown> = z.object({
  version: wholeNumber,
  applicationWindowDays: wholeNumber,
  extensionDays: wholeNumber,
  clientDecisionDays: wholeNumber,
  screeningSessionMinutes: wholeNumber,
  minimumProceedPool: wholeNumber,
  maxPanelPool: wholeNumber,
  questionCount: wholeNumber,
  defaultPassMark: wholeNumber,
  passMarks: z.array(z.object({ roleId: idSchema(asRoleId), passMark: wholeNumber })),
  acceptanceWindowHours: wholeNumber,
  reviewDeadlineHours: wholeNumber,
  reviewAcceptance: z.enum(REVIEW_ACCEPTANCE_MODES),
  acceptanceReviewHours: wholeNumber,
  minJustificationChars: wholeNumber,
  aggregationMethodVersion: z.enum(AGGREGATION_METHOD_VERSIONS),
  panelAggregation: z.enum(PANEL_AGGREGATIONS),
  tieHandling: z.enum(TIE_HANDLINGS),
  agreementMethod: z.enum(AGREEMENT_METHODS),
  occcThreshold: z.number().finite(),
  inconclusiveGraceHours: wholeNumber,
  paymentWindowDays: wholeNumber,
  maxActiveEvaluations: wholeNumber,
  seatHoldMinutes: wholeNumber,
});
