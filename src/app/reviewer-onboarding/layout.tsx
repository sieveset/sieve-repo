'use client';

import * as React from 'react';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import { ReviewerOnboardingProvider } from '@/context/ReviewerOnboardingContext';
import { Toaster } from '@/components/ui/toaster';

export default function ReviewerOnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ReviewerOnboardingProvider>
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 font-body">
            <div className="absolute top-8 left-8 hidden md:block">
                <Link href="/">
                <SieveLogo />
                </Link>
            </div>
            <Toaster />
            {children}
        </div>
    </ReviewerOnboardingProvider>
  );
}
