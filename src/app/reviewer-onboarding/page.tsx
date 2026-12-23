'use client';

import { useEffect } from 'react';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

const onboardingSteps = [
    '/reviewer-onboarding/welcome',         // 1
    '/reviewer-onboarding/profession',      // 2
    '/reviewer-onboarding/service-offerings',// 3
    '/reviewer-onboarding/skills',          // 4
    '/reviewer-onboarding/bio',             // 5
    '/reviewer-onboarding/resume',          // 6
    '/reviewer-onboarding/education',       // 7
    '/reviewer-onboarding/work-experience', // 8
    '/reviewer-onboarding/cv-review',       // 9
    '/reviewer-onboarding/portfolio',       // 10
    '/reviewer-onboarding/languages',       // 11
    '/reviewer-onboarding/personal-details',// 12
    '/reviewer-onboarding/success'          // 13
];

export default function ReviewerOnboardingRouterPage() {
    const { data, loading } = useReviewerOnboarding();
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            if (data.profileCompleted) {
                router.replace('/reviewer/dashboard');
                return;
            }
            const currentStep = data.onboardingStep || 1;
            const targetPath = onboardingSteps[currentStep - 1] || onboardingSteps[0];
            router.replace(targetPath);
        }
    }, [data, loading, router]);

    return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-16 w-16 animate-spin text-accent" />
        </div>
    );
}
