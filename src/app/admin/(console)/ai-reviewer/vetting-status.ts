export type AiVettingLabel = 'Not run' | 'Completed' | 'Did not finish';

/**
 * Labels a Job's stored `aiVettingStatus`. AI vetting is gone, so a run stored as "In Progress"
 * will never finish. Don't use `aiVettingResults` for this: each run started by saving it as `{}`.
 */
export function aiVettingLabel(storedStatus: string | undefined): AiVettingLabel {
  if (!storedStatus) return 'Not run';
  return storedStatus === 'Completed' ? 'Completed' : 'Did not finish';
}
