import { describe, expect, it } from 'vitest';
import {
  ValidationError,
  asApplicationId,
  asEvidencePackageId,
  asIntakeQueueEntryId,
  asJobId,
  asPanelDecisionId,
  asPostingId,
  asQuestionVersionId,
  asReviewAssignmentId,
  asRoleId,
  asTransactionId,
  asUserId,
} from './index';

const constructors = {
  asUserId,
  asJobId,
  asApplicationId,
  asReviewAssignmentId,
  asTransactionId,
  asPostingId,
  asIntakeQueueEntryId,
  asRoleId,
  asQuestionVersionId,
  asPanelDecisionId,
  asEvidencePackageId,
};

describe('ids', () => {
  for (const [name, make] of Object.entries(constructors)) {
    it(`${name} accepts a normal id and returns it unchanged`, () => {
      expect(make('abc-123_XYZ')).toBe('abc-123_XYZ');
    });
    it(`${name} rejects empty, too long, slash-containing and padded ids`, () => {
      for (const bad of ['', 'a'.repeat(201), 'a/b', ' a', 'a ']) {
        expect(() => make(bad)).toThrow(ValidationError);
      }
      expect(make('a'.repeat(200))).toHaveLength(200);
    });
  }

  it('reports the id kind in the issue path', () => {
    try {
      asJobId('');
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(ValidationError);
      expect((e as ValidationError).issues).toEqual([{ path: 'jobId', code: 'invalid-id' }]);
    }
  });
});
