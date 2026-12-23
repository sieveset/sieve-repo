
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useJobPosting } from '@/context/JobPostingContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Loader2 } from 'lucide-react';
import PostJobTitlePage from '@/app/client/post-job/page';
import PostJobCategoriesPage from '@/app/client/post-job/categories/page';
import PostJobSkillsPage from '@/app/client/post-job/skills/page';
import PostJobScopePage from '@/app/client/post-job/scope/page';
import PostJobBudgetPage from '@/app/client/post-job/budget/page';
import PostJobDescriptionPage from '@/app/client/post-job/description/page';
import PostJobReviewPage from '@/app/client/post-job/review/page';
import { JobData } from '@/context/JobPostingContext';

export default function EditJobPage() {
    const { setJobData } = useJobPosting();
    const params = useParams();
    const searchParams = useSearchParams();
    const router = useRouter();
    const jobId = params.jobId as string;
    const step = searchParams.get('step');
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchJobData = async () => {
            if (jobId) {
                try {
                    const jobDoc = await getDoc(doc(db, 'jobs', jobId));
                    if (jobDoc.exists()) {
                        const jobDataFromDb = jobDoc.data() as JobData;
                        setJobData({ ...jobDataFromDb, id: jobDoc.id, attachment: null });
                    } else {
                        router.push('/client/manage-jobs');
                    }
                } catch (error) {
                    // Refused: the job belongs to someone else, or doesn't exist.
                    console.error('Error loading job:', error);
                    router.push('/client/manage-jobs');
                }
            }
            setLoading(false);
        };
        fetchJobData();
    }, [jobId, setJobData, router]);

    if (loading) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <Loader2 className="h-16 w-16 animate-spin text-accent" />
            </div>
        );
    }
    
    // Render the correct step based on the query parameter
    switch (step) {
        case 'categories':
            return <PostJobCategoriesPage />;
        case 'skills':
            return <PostJobSkillsPage />;
        case 'scope':
            return <PostJobScopePage />;
        case 'budget':
            return <PostJobBudgetPage />;
        case 'description':
            return <PostJobDescriptionPage />;
        case 'review':
            return <PostJobReviewPage />;
        default:
            return <PostJobTitlePage />;
    }
}

    