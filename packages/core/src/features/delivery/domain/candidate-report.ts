import {
  InvariantViolationError,
  type ApplicationId,
  type PanelAggregation,
  type QuestionVersionId,
} from '../../../shared/domain';
import type { Application } from '../../applications/domain';
import { requirePolicy, type Disclosure, type Job } from '../../jobs/domain';
import {
  candidateScore,
  isSameTrio,
  orderedQuestions,
  panelScore,
  SCORES,
  type PanelDecision,
  type RankedApplication,
  type Review,
  type Rubric,
} from '../../reviews/domain';

/** Anonymous, Job-wide label of a deciding Reviewer. Never the Reviewer's identity. */
export type ReviewerLabel = 'A' | 'B' | 'C';
const LABELS: readonly ReviewerLabel[] = ['A', 'B', 'C'];

export interface LabelledResponse {
  readonly label: ReviewerLabel;
  readonly score: number;
  readonly justification: string;
}

export interface QuestionReport {
  readonly questionVersionId: QuestionVersionId;
  readonly competency: string;
  readonly responses: readonly LabelledResponse[];
  readonly total: number;
  readonly mean: number;
  readonly median: number;
  /** Population standard deviation of the labelled scores. */
  readonly spread: number;
}

/** Reserved for the combined rationale, strengths and risks (D33: deferred — always null for now). */
export interface CandidateNarrative {
  readonly rationale: string;
  readonly strengths: readonly string[];
  readonly risks: readonly string[];
}

/** What the Client receives at Delivery for one shortlisted Application (D33). */
export interface CandidateReport {
  readonly applicationId: ApplicationId;
  readonly rank: number;
  readonly tied: boolean;
  readonly panelScore: {
    readonly value: number;
    readonly method: PanelAggregation;
    /** Highest possible Panel Score under the method and rubric. */
    readonly max: number;
  };
  readonly reviewers: readonly { readonly label: ReviewerLabel; readonly candidateScore: number }[];
  readonly spread: number;
  readonly min: number;
  readonly max: number;
  readonly questions: readonly QuestionReport[];
  readonly panel: {
    readonly occc: number | null;
    readonly threshold: number;
    readonly concordant: boolean;
    /** True when the panel was expanded to five and the best-agreeing three decided. */
    readonly expanded: boolean;
    readonly ci: { readonly lower: number | null; readonly upper: number | null } | null;
  };
  readonly pipeline: {
    readonly qualifiedPoolSize: number;
    readonly applicantsScreened: number;
    readonly knowledgeScore: number | null;
    readonly questionCount: number;
  };
  readonly disclosures: readonly Disclosure[];
  readonly narrative: CandidateNarrative | null;
}

export interface CandidateReportInput {
  readonly job: Job;
  readonly rubric: Rubric;
  readonly decision: PanelDecision;
  readonly application: Application;
  /** The Application's Shortlist entry (delivered rank and Panel Score). */
  readonly member: RankedApplication;
  /** The deciding Reviewers' Reviews of this Application — exactly one each. */
  readonly reviews: readonly Review[];
  readonly pool: { readonly qualifiedPoolSize: number; readonly applicantsScreened: number };
}

function stats(
  values: readonly number[],
): Omit<QuestionReport, 'questionVersionId' | 'competency' | 'responses'> {
  const total = values.reduce((a, b) => a + b, 0);
  const mean = total / values.length;
  const spread = Math.sqrt(values.reduce((a, b) => a + (b - mean) ** 2, 0) / values.length);
  return { total, mean, median: panelScore(values, 'median'), spread };
}

/**
 * Builds the Candidate Report for one shortlisted Application: everything about the deciding panel's
 * evaluation, with the deciding Reviewers under anonymous labels A/B/C (assigned from the decision's sorted
 * deciding reviewer ids, so identical across every report of the Job). Reviewer identities and any other
 * Reviewer's work are never included. InvariantViolationError: 'application-not-shortlisted',
 * 'member-application-mismatch', 'no-deciding-trio', 'review-for-other-application',
 * 'review-not-from-deciding-reviewer', 'deciding-review-missing', 'deciding-trio-not-evaluated'.
 */
export function buildCandidateReport(input: CandidateReportInput): CandidateReport {
  const { application, member, decision } = input;
  if (application.status !== 'shortlisted') {
    throw new InvariantViolationError('application-not-shortlisted');
  }
  if (member.applicationId !== application.id) {
    throw new InvariantViolationError('member-application-mismatch');
  }
  const deciding = [...decision.decidingReviewerIds].sort();
  if (deciding.length !== LABELS.length) {
    throw new InvariantViolationError('no-deciding-trio');
  }
  if (input.reviews.some((r) => r.applicationId !== application.id)) {
    throw new InvariantViolationError('review-for-other-application');
  }
  if (input.reviews.some((r) => !deciding.includes(r.reviewerId))) {
    throw new InvariantViolationError('review-not-from-deciding-reviewer');
  }
  const labelled = deciding.map((reviewerId, i) => {
    const review = input.reviews.find((r) => r.reviewerId === reviewerId);
    if (review === undefined) {
      throw new InvariantViolationError('deciding-review-missing');
    }
    return { label: LABELS[i] as ReviewerLabel, review };
  });
  const policy = requirePolicy(input.job);
  const perReviewerMax = Math.max(...SCORES) * input.rubric.questions.length;
  const trio = decision.trios.find((t) => isSameTrio(t.reviewerIds, deciding));
  if (trio === undefined) {
    throw new InvariantViolationError('deciding-trio-not-evaluated');
  }
  return {
    applicationId: application.id,
    rank: member.rank,
    tied: member.tied,
    panelScore: {
      value: member.panelScore,
      method: policy.panelAggregation,
      max: policy.panelAggregation === 'total' ? perReviewerMax * LABELS.length : perReviewerMax,
    },
    reviewers: labelled.map(({ label, review }) => ({
      label,
      candidateScore: candidateScore(review, policy.aggregationMethodVersion),
    })),
    spread: member.spread,
    min: member.min,
    max: member.max,
    questions: orderedQuestions(input.rubric).map((question) => {
      const responses = labelled.flatMap(({ label, review }) =>
        review.responses
          .filter((r) => r.questionVersionId === question.questionVersionId)
          .map((r) => ({ label, score: r.score, justification: r.justification })),
      );
      return {
        questionVersionId: question.questionVersionId,
        competency: question.competency,
        responses,
        ...stats(responses.map((r) => r.score)),
      };
    }),
    panel: {
      occc: trio.occc,
      threshold: decision.methods.occcThreshold,
      concordant: decision.concordant,
      expanded: decision.stage === 'expanded',
      ci: decision.ci === null ? null : { lower: decision.ci.lower, upper: decision.ci.upper },
    },
    pipeline: {
      qualifiedPoolSize: input.pool.qualifiedPoolSize,
      applicantsScreened: input.pool.applicantsScreened,
      knowledgeScore: application.screening.knowledgeScore,
      questionCount: policy.questionCount,
    },
    disclosures: input.job.disclosures,
    narrative: null,
  };
}
