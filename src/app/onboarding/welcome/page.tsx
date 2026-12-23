'use client';

import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import { useOnboarding } from '@/context/OnboardingContext';
import { useRouter } from 'next/navigation';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useEffect, useState } from 'react';

export default function WelcomeStep() {
    const { updateData, saveData } = useOnboarding();
    const [userName, setUserName] = useState('User');
    const router = useRouter();

    useEffect(() => {
        const fetchUserName = async () => {
            const user = auth.currentUser;
            if (user) {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    const fullName = userDoc.data().name || 'User';
                    setUserName(fullName.split(' ')[0]);
                }
            }
        };
        fetchUserName();
    }, []);

    const handleNext = async () => {
        const nextStep = 2;
        updateData({ onboardingStep: nextStep });
        await saveData({ onboardingStep: nextStep });
        router.push('/onboarding/profession');
    };

    return (
        <div className="text-center">
            <h1 className="text-4xl md:text-5xl font-bold font-headline text-gray-800">Hello, {userName}!</h1>
            <p className="mt-4 text-lg text-gray-600 max-w-xl mx-auto">Ready to take the next step in your career? We're excited to have you on board. Let's build a profile that showcases your unique skills.</p>

            <Button onClick={handleNext} size="lg" className="mt-12 group">
                Get Started
                <ArrowRight className="ml-2 h-5 w-5 transition-transform group-hover:translate-x-1" />
            </Button>
        </div>
    );
}
