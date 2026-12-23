
'use client';

import React, { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Loader2, MailCheck } from 'lucide-react';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { Toaster } from '@/components/ui/toaster';
import { sendEmailVerification, onAuthStateChanged, User } from 'firebase/auth';
import { auth } from '@/lib/firebase';

export default function VerifyEmailPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const router = useRouter();
  const searchParams = useSearchParams();
  const { toast } = useToast();
  
  const email = searchParams.get('email');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
        setCurrentUser(user);
    });
    return () => unsubscribe();
  }, []);

  const handleResend = async () => {
    setIsLoading(true);
    if (currentUser) {
      try {
        await sendEmailVerification(currentUser);
        toast({
          title: 'Verification Email Sent',
          description: 'A new verification link has been sent to your email address.',
        });
      } catch (error: any) {
        console.error('Resend verification error:', error);
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error.message || 'Failed to send verification email.',
        });
      } finally {
        setIsLoading(false);
      }
    } else {
        toast({
            variant: 'destructive',
            title: 'Not Logged In',
            description: 'Please log in again to resend the verification email.',
        });
        router.push('/login');
        setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 font-body">
      <div className="absolute top-8 left-8">
        <Link href="/">
          <SieveLogo />
        </Link>
      </div>
      <Card className="w-full max-w-md shadow-lg text-center">
        <CardHeader>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent/10">
             <MailCheck className="h-8 w-8 text-accent" />
          </div>
          <CardTitle className="text-3xl font-headline mt-4">Verify Your Email</CardTitle>
          <CardDescription>
            A verification link has been sent to your email address: <strong>{email}</strong>. Please check your inbox and click the link to continue.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
            <Button onClick={handleResend} className="w-full" disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Resend Verification Email
            </Button>
            <p className="text-sm text-muted-foreground">
                Clicked the link?{' '}
                <Link href="/login" className="font-medium text-accent hover:underline">
                Return to Login
                </Link>
            </p>
        </CardContent>
      </Card>
      <Toaster />
    </div>
  );
}
