import { db } from '@/lib/firebase';
import { collection, query, where, getCountFromServer } from 'firebase/firestore';

export async function fetchReviewerStats(reviewerId: string) {
    const assignmentsRef = collection(db, 'reviewAssignments');

    // Query for total count
    const totalQuery = query(assignmentsRef, where('reviewerId', '==', reviewerId));

    // Query for completed count
    const completedQuery = query(assignmentsRef, where('reviewerId', '==', reviewerId), where('status', '==', 'Completed'));

    // Execute queries in parallel
    const [totalSnapshot, completedSnapshot] = await Promise.all([
        getCountFromServer(totalQuery),
        getCountFromServer(completedQuery)
    ]);

    const total = totalSnapshot.data().count;
    const completed = completedSnapshot.data().count;
    const pending = total - completed;

    return { completed, pending };
}
