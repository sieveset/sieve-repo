

'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { MailCheck, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export default function OnboardingSuccessPage() {
    const router = useRouter();

    useEffect(() => {
        const timer = setTimeout(() => {
            router.push('/');
        }, 5000); // 5-second delay before redirecting to homepage

        return () => {
            clearTimeout(timer);
        };
    }, [router]);

    return (
        <div className="flex flex-col min-h-screen items-center justify-center text-center p-4 bg-gray-50">
            <Card className="w-full max-w-md p-8">
                <CardContent className="flex flex-col items-center gap-6">
                    <MailCheck className="w-20 h-20 text-accent" />
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold font-headline">Application Received!</h1>
                        <p className="text-muted-foreground">
                            Thank you for your interest in becoming a reviewer. Your profile has been submitted and is now pending approval from our admin team. You will be notified via email once your application has been reviewed.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Redirecting you now...</span>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

    