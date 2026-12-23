
'use client';

import { Button } from "@/components/ui/button";
import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <PublicPageLayout>
      <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center text-center">
        <SearchX className="h-20 w-20 text-destructive mb-6" />
        <h1 className="text-5xl font-bold font-headline mb-4">404 - Page Not Found</h1>
        <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-8">
          Oops! The page you are looking for does not exist. It might have been moved or deleted.
        </p>
        <Button asChild size="lg">
          <Link href="/">Return to Homepage</Link>
        </Button>
      </div>
    </PublicPageLayout>
  );
}
