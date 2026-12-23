
'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, SkipForward } from 'lucide-react';

export default function ClientOnboardingPage() {
    const router = useRouter();

    const handlePostJob = () => {
        router.push('/client/post-job');
    };

    const handleSkip = () => {
        router.push('/client/dashboard');
    };

    return (
        <div className="flex min-h-screen items-center justify-center bg-muted/40 p-4 sm:p-6 md:p-8">
            <Card className="w-full max-w-2xl text-center shadow-lg">
                <CardHeader className="px-6 pt-8 sm:px-10 sm:pt-10">
                    <CardTitle className="text-3xl font-headline md:text-4xl">Welcome to Sieve!</CardTitle>
                    <CardDescription className="mt-2 text-base text-muted-foreground md:text-lg">
                        Let's get started by posting your first job.
                    </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6 px-6 pb-8 sm:px-10 sm:pb-10">
                    <p className="text-muted-foreground">
                        Posting a job is the first step to finding top-tier professional. Our guided process makes it easy to describe your needs and attract the right professionals.
                    </p>
                    <div className="flex flex-col gap-4 sm:flex-row sm:justify-center">
                        <Button size="lg" onClick={handlePostJob} className="w-full sm:w-auto">
                            Post Your First Job <ArrowRight className="ml-2 h-5 w-5" />
                        </Button>
                        <Button size="lg" variant="ghost" onClick={handleSkip} className="w-full sm:w-auto">
                            <SkipForward className="mr-2 h-5 w-5" /> Skip for Now
                        </Button>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
