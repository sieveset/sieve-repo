'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useOnboarding } from '@/context/OnboardingContext';
import { Card, CardContent } from '@/components/ui/card';
import { Loader2, CheckCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function FinishPage() {
    const { data, saveData } = useOnboarding();
    const router = useRouter();

    useEffect(() => {
        const finalize = async () => {
            // Check if profile is already marked as completed to prevent re-triggers
            if (!data.profileCompleted) {
                await saveData({ profileCompleted: true });
            }
        };
        finalize();
    }, [saveData, data.profileCompleted]);
    
    const handleGoToDashboard = () => {
        router.push('/professional/dashboard');
    }

    return (
        <Card className="w-full max-w-lg text-center shadow-lg">
            <CardContent className="p-10 flex flex-col items-center">
                <CheckCircle className="w-20 h-20 text-green-500 mb-6"/>
                <h1 className="text-3xl font-bold font-headline mb-2">You're All Set!</h1>
                <p className="text-muted-foreground mb-8">
                    Your professional profile has been created. You can now start finding jobs and showcasing your skills.
                </p>
                <Button onClick={handleGoToDashboard} size="lg">
                    Go to Your Dashboard
                </Button>
            </CardContent>
        </Card>
    );
}
