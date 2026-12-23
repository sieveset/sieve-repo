'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { WifiOff, RefreshCw } from "lucide-react";

export default function OfflinePage() {

  const handleRetry = () => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  return (
    <PublicPageLayout>
      <div className="container mx-auto flex min-h-[80vh] flex-col items-center justify-center text-center">
        <Card className="w-full max-w-lg p-8 shadow-lg">
            <CardContent className="flex flex-col items-center gap-6 pt-6">
                <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
                    <WifiOff className="h-12 w-12 text-destructive" />
                </div>
                <div className="space-y-2">
                    <h1 className="text-4xl font-bold font-headline">You are Offline</h1>
                    <p className="text-muted-foreground text-lg">
                      It seems you've lost your internet connection. Please check your network and try again.
                    </p>
                </div>
                <Button size="lg" onClick={handleRetry} className="group">
                    <RefreshCw className="mr-2 h-4 w-4 transition-transform group-hover:rotate-180" />
                    Retry Connection
                </Button>
            </CardContent>
        </Card>
      </div>
    </PublicPageLayout>
  );
}
