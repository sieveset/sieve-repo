import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fetchReviewerStats } from './stats-service';
import { getDocs, getCountFromServer, query, collection, where } from 'firebase/firestore';

// Mock firebase/firestore
vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(),
  collection: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
  getDocs: vi.fn(),
  getCountFromServer: vi.fn(),
  doc: vi.fn(),
  getDoc: vi.fn(),
  limit: vi.fn(),
  orderBy: vi.fn(),
}));

// Mock @/lib/firebase
vi.mock('@/lib/firebase', () => ({
  db: {},
}));

describe('fetchReviewerStats', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch stats using getCountFromServer (optimized)', async () => {
    // Mock getCountFromServer response
    // We expect 2 calls.
    // First call (Total) -> 10
    // Second call (Completed) -> 4

    (getCountFromServer as any)
        .mockResolvedValueOnce({ data: () => ({ count: 10 }) })
        .mockResolvedValueOnce({ data: () => ({ count: 4 }) });

    const stats = await fetchReviewerStats('user123');

    expect(collection).toHaveBeenCalledWith(expect.anything(), 'reviewAssignments');
    expect(where).toHaveBeenCalledWith('reviewerId', '==', 'user123');
    // We should also check the completed query has status == Completed
    expect(where).toHaveBeenCalledWith('status', '==', 'Completed');

    expect(getCountFromServer).toHaveBeenCalledTimes(2);
    expect(getDocs).not.toHaveBeenCalled();

    expect(stats).toEqual({ completed: 4, pending: 6 });
  });
});
