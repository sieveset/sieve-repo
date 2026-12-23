'use client';

import { useEffect } from 'react';
import { useOnboarding } from '@/context/OnboardingContext';
import { useRouter } from 'next/navigation';
import { Loader2 } from 'lucide-react';

const onboardingSteps = [
    '/onboarding/welcome',          // 1
    '/onboarding/profession',       // 2
    '/onboarding/service-offerings',// 3
    '/onboarding/skills',           // 4
    '/onboarding/bio',              // 5
    '/onboarding/resume',           // 6
    '/onboarding/education',        // 7
    '/onboarding/work-experience',  // 8
    '/onboarding/cv-review',        // 9
    '/onboarding/portfolio',        // 10
    '/onboarding/languages',        // 11
    '/onboarding/personal-details', // 12
    '/onboarding/finish'            // 13
];

export default function OnboardingRouterPage() {
    const { data, loading } = useOnboarding();
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            const currentStep = data.onboardingStep || 1;
            const targetPath = onboardingSteps[currentStep - 1] || onboardingSteps[0];
            
            if (data.profileCompleted) {
                router.replace('/professional/dashboard');
            } else {
                router.replace(targetPath);
            }
        }
    }, [data, loading, router]);

    return (
        <div className="flex min-h-screen items-center justify-center">
            <Loader2 className="h-16 w-16 animate-spin text-accent" />
        </div>
    );
}
