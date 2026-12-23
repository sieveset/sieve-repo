'use client';

import { useState, useEffect } from 'react';
import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { db } from '@/lib/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';
import { MarkdownRenderer } from '@/components/content/markdown-renderer';

export default function PrivacyPolicyPage() {
  const [content, setContent] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const docRef = doc(db, 'content', 'privacy-policy');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setContent(docSnap.data().content);
        }
      } catch (error) {
        console.error("Error fetching privacy policy:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchContent();
  }, []);

  return (
    <PublicPageLayout>
      <div className="py-16 md:py-24 px-4">
        <div className="container mx-auto max-w-4xl">
            {loading ? (
                <div className="flex justify-center py-20">
                    <Loader2 className="h-12 w-12 animate-spin text-primary" />
                </div>
            ) : content ? (
                <MarkdownRenderer content={content} />
            ) : (
                <div className="text-center">
                    <h1 className="text-4xl font-bold mb-4 font-headline text-foreground">Privacy Policy</h1>
                    <p className="text-muted-foreground">Our privacy policy is currently being updated.</p>
                </div>
            )}
        </div>
      </div>
    </PublicPageLayout>
  );
}
