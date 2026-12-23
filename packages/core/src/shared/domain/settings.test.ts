import { describe, expect, it } from 'vitest';
import {
  DEFAULT_PLATFORM_SETTINGS,
  ValidationError,
  asRoleId,
  passMarkForRole,
  scoringMethodsOf,
  snapshotJobPolicy,
  validatePlatformSettings,
  type PlatformSettings,
} from './index';

const FSD = asRoleId('role-fsd');
const ML = asRoleId('role-ml');

function issuesOf(s: PlatformSettings): string[] {
  try {
    validatePlatformSettings(s);
    return [];
  } catch (e) {
    expect(e).toBeInstanceOf(ValidationError);
    return (e as ValidationError).issues.map((i) => `${i.path}:${i.code}`);
  }
}

describe('settings', () => {
  it('defaults match the decided values', () => {
    expect(DEFAULT_PLATFORM_SETTINGS).toEqual({
      version: 2,
      applicationWindowDays: 7,
      extensionDays: 7,
      clientDecisionDays: 7,
      screeningSessionMinutes: 30,
      minimumProceedPool: 4,
      maxPanelPool: 12,
      questionCount: 10,
      defaultPassMark: 5,
      passMarks: [],
      acceptanceWindowHours: 24,
      reviewDeadlineHours: 72,
      reviewAcceptance: 'auto',
      acceptanceReviewHours: 24,
      minJustificationChars: 40,
      aggregationMethodVersion: 'aggregation-v2',
      panelAggregation: 'total',
      tieHandling: 'break-by-spread',
      agreementMethod: 'candidate',
      occcThreshold: 0.7,
      inconclusiveGraceHours: 24,
      paymentWindowDays: 30,
      maxActiveEvaluations: 2,
      seatHoldMinutes: 60,
    });
    expect(issuesOf(DEFAULT_PLATFORM_SETTINGS)).toEqual([]);
  });

  it('reports every out-of-range field at once', () => {
    const bad: PlatformSettings = {
      ...DEFAULT_PLATFORM_SETTINGS,
      version: 0,
      applicationWindowDays: 61,
      extensionDays: 0,
      clientDecisionDays: 31,
      screeningSessionMinutes: 4,
      maxPanelPool: 6,
      minimumProceedPool: 2,
      questionCount: 51,
      defaultPassMark: -1,
      acceptanceWindowHours: 169,
      reviewDeadlineHours: 721,
      reviewAcceptance: 'sometimes' as PlatformSettings['reviewAcceptance'],
      acceptanceReviewHours: 0,
      minJustificationChars: 501,
      aggregationMethodVersion: 'v1' as PlatformSettings['aggregationMethodVersion'],
      panelAggregation: 'mode' as PlatformSettings['panelAggregation'],
      tieHandling: 'coin-flip' as PlatformSettings['tieHandling'],
      agreementMethod: 'vibes' as PlatformSettings['agreementMethod'],
      occcThreshold: 0,
      inconclusiveGraceHours: 0,
      paymentWindowDays: 91,
      maxActiveEvaluations: 11,
      seatHoldMinutes: 1441,
    };
    expect(issuesOf(bad).sort()).toEqual(
      [
        'version:out-of-range',
        'applicationWindowDays:out-of-range',
        'extensionDays:out-of-range',
        'clientDecisionDays:out-of-range',
        'screeningSessionMinutes:out-of-range',
        'maxPanelPool:out-of-range',
        'minimumProceedPool:out-of-range',
        'questionCount:out-of-range',
        'defaultPassMark:out-of-range',
        'acceptanceWindowHours:out-of-range',
        'reviewDeadlineHours:out-of-range',
        'reviewAcceptance:unsupported-value',
        'acceptanceReviewHours:out-of-range',
        'minJustificationChars:out-of-range',
        'aggregationMethodVersion:unsupported-value',
        'panelAggregation:unsupported-value',
        'tieHandling:unsupported-value',
        'agreementMethod:unsupported-value',
        'occcThreshold:out-of-range',
        'inconclusiveGraceHours:out-of-range',
        'paymentWindowDays:out-of-range',
        'maxActiveEvaluations:out-of-range',
        'seatHoldMinutes:out-of-range',
      ].sort(),
    );
  });

  it('boundary values are accepted', () => {
    const edge: PlatformSettings = {
      ...DEFAULT_PLATFORM_SETTINGS,
      applicationWindowDays: 60,
      extensionDays: 30,
      clientDecisionDays: 1,
      screeningSessionMinutes: 180,
      maxPanelPool: 7,
      minimumProceedPool: 7,
      questionCount: 1,
      defaultPassMark: 1,
      occcThreshold: 1,
      minJustificationChars: 500,
      seatHoldMinutes: 5,
    };
    expect(issuesOf(edge)).toEqual([]);
  });

  it('minJustificationChars is an integer from 1', () => {
    expect(issuesOf({ ...DEFAULT_PLATFORM_SETTINGS, minJustificationChars: 1 })).toEqual([]);
    expect(issuesOf({ ...DEFAULT_PLATFORM_SETTINGS, minJustificationChars: 0 })).toEqual([
      'minJustificationChars:out-of-range',
    ]);
  });

  it('non-integers and non-finite threshold are rejected', () => {
    expect(issuesOf({ ...DEFAULT_PLATFORM_SETTINGS, reviewDeadlineHours: 1.5 })).toEqual([
      'reviewDeadlineHours:out-of-range',
    ]);
    expect(issuesOf({ ...DEFAULT_PLATFORM_SETTINGS, occcThreshold: Number.NaN })).toEqual([
      'occcThreshold:out-of-range',
    ]);
    expect(issuesOf({ ...DEFAULT_PLATFORM_SETTINGS, occcThreshold: 1.01 })).toEqual([
      'occcThreshold:out-of-range',
    ]);
  });

  it('per-role pass marks: range and duplicates', () => {
    expect(
      issuesOf({
        ...DEFAULT_PLATFORM_SETTINGS,
        passMarks: [
          { roleId: FSD, passMark: 11 },
          { roleId: FSD, passMark: 6 },
        ],
      }),
    ).toEqual(['passMarks.0.passMark:out-of-range', 'passMarks.1.roleId:duplicate-role']);
  });

  it('passMarkForRole uses the role entry, else the default', () => {
    const s: PlatformSettings = {
      ...DEFAULT_PLATFORM_SETTINGS,
      passMarks: [{ roleId: ML, passMark: 7 }],
    };
    expect(passMarkForRole(s, ML)).toBe(7);
    expect(passMarkForRole(s, FSD)).toBe(5);
  });

  it('snapshotJobPolicy copies per-Job fields and resolves the pass mark', () => {
    const s: PlatformSettings = {
      ...DEFAULT_PLATFORM_SETTINGS,
      version: 9,
      passMarks: [{ roleId: ML, passMark: 7 }],
    };
    const policy = snapshotJobPolicy(s, ML);
    expect(policy).toEqual({
      settingsVersion: 9,
      applicationWindowDays: 7,
      extensionDays: 7,
      clientDecisionDays: 7,
      screeningSessionMinutes: 30,
      minimumProceedPool: 4,
      maxPanelPool: 12,
      questionCount: 10,
      passMark: 7,
      acceptanceWindowHours: 24,
      reviewDeadlineHours: 72,
      reviewAcceptance: 'auto',
      acceptanceReviewHours: 24,
      minJustificationChars: 40,
      aggregationMethodVersion: 'aggregation-v2',
      panelAggregation: 'total',
      tieHandling: 'break-by-spread',
      agreementMethod: 'candidate',
      occcThreshold: 0.7,
      inconclusiveGraceHours: 24,
      paymentWindowDays: 30,
    });
    expect(policy).not.toHaveProperty('maxActiveEvaluations');
    expect(policy).not.toHaveProperty('seatHoldMinutes');
  });

  it('snapshotJobPolicy validates the settings first', () => {
    expect(() =>
      snapshotJobPolicy({ ...DEFAULT_PLATFORM_SETTINGS, questionCount: 0 }, FSD),
    ).toThrow(ValidationError);
  });

  it('scoringMethodsOf picks the scoring and agreement methods from a Job Policy', () => {
    const policy = snapshotJobPolicy(DEFAULT_PLATFORM_SETTINGS, FSD);
    expect(scoringMethodsOf(policy)).toEqual({
      aggregationMethodVersion: 'aggregation-v2',
      panelAggregation: 'total',
      tieHandling: 'break-by-spread',
      agreementMethod: 'candidate',
      occcThreshold: 0.7,
    });
  });
});
