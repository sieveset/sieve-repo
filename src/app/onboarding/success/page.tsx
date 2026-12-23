

'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle, Loader2 } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';

export default function OnboardingSuccessPage() {
    const router = useRouter();
    const [userName, setUserName] = useState('');

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                const userDocRef = doc(db, 'users', user.uid);
                const userDoc = await getDoc(userDocRef);
                if (userDoc.exists()) {
                    setUserName(userDoc.data().name || 'Professional');
                }
            }
        });

        const timer = setTimeout(() => {
            router.push('/professional/dashboard');
        }, 3000); // 3-second delay

        return () => {
            clearTimeout(timer);
            unsubscribe();
        };
    }, [router]);

    return (
        <div className="flex flex-col min-h-screen items-center justify-center text-center p-4 bg-gray-50">
            <Card className="w-full max-w-md p-8">
                <CardContent className="flex flex-col items-center gap-6">
                    <CheckCircle className="w-20 h-20 text-green-500" />
                    <div className="space-y-2">
                        <h1 className="text-3xl font-bold font-headline">Welcome, {userName}!</h1>
                        <p className="text-muted-foreground">
                            Your profile is ready. You can now start exploring job opportunities and applying for roles that match your skills.
                        </p>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Redirecting to your dashboard...</span>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}

