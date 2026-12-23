'use client';

import { useState, useEffect, useRef } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Save, ArrowLeft, Download } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { SieveCvTemplate } from '@/components/SieveCvTemplate';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import Link from 'next/link';

export default function EditCvPage() {
  const [user, setUser] = useState<User | null>(null);
  const [cvData, setCvData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const router = useRouter();
  const cvRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setCvData(userDoc.data().cv || null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleUpdateCv = (updatedCv: any) => {
    setCvData(updatedCv);
  };

  const handleSaveChanges = async () => {
    if (!user || !cvData) return;
    setSaving(true);
    try {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, { cv: cvData });
      toast({ title: "Success", description: "Your Sieve CV has been updated." });
      router.back();
    } catch (error) {
      console.error("Error saving CV:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to save your CV." });
    } finally {
      setSaving(false);
    }
  };
  
  const handleDownloadCv = async () => {
    if (!cvRef.current) return;
    const canvas = await html2canvas(cvRef.current, { scale: 2 });
    const data = canvas.toDataURL('image/png');

    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(data, 'PNG', 0, 0, pdfWidth, pdfHeight);
    pdf.save(`Sieve_CV_${user?.uid}.pdf`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
        <Card>
            <CardHeader>
                <CardTitle>Edit Sieve CV</CardTitle>
                <CardDescription>
                    Make changes to your Sieve CV here. Click save when you're done. All fields are editable.
                </CardDescription>
            </CardHeader>
            <CardContent>
                {cvData ? (
                    <SieveCvTemplate cvData={cvData} cvRef={cvRef} onUpdate={handleUpdateCv} />
                ) : (
                    <div className="text-center py-8">
                        <p className="text-muted-foreground mb-4">You haven't created a Sieve CV yet.</p>
                        <Button asChild><Link href="/reviewer-onboarding?step=5">Create your CV now</Link></Button>
                    </div>
                )}
            </CardContent>
        </Card>
        <div className="mt-6 flex justify-between">
            <Button variant="outline" onClick={() => router.back()}>
                <ArrowLeft className="mr-2 h-4 w-4" /> Cancel
            </Button>
            {cvData && (
                 <div className="flex gap-2">
                    <Button variant="outline" onClick={handleDownloadCv}>
                        <Download className="mr-2 h-4 w-4" /> Download
                    </Button>
                    <Button onClick={handleSaveChanges} disabled={saving}>
                        {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4" />}
                        Save Changes
                    </Button>
                </div>
            )}
        </div>
    </div>
  );
}
