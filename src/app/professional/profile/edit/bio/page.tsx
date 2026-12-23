
'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, ArrowLeft, Upload, AlertTriangle } from 'lucide-react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { extractCoverLetter } from '@/ai/flows/extract-cover-letter-flow';
import { sanitizeText } from '@/ai/flows/sanitize-text-flow';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogAction,
} from "@/components/ui/alert-dialog"

const readFileAsDataURI = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export default function EditBioPage() {
    const [bio, setBio] = useState('');
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [isProcessingAi, setIsProcessingAi] = useState(false);
    const [user, setUser] = useState<User | null>(null);
    const [userName, setUserName] = useState('');
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    const router = useRouter();
    
    const [piiFindings, setPiiFindings] = useState<string[]>([]);
    const [isPiiAlertOpen, setIsPiiAlertOpen] = useState(false);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const userDocRef = doc(db, 'users', currentUser.uid);
                const userDoc = await getDoc(userDocRef);
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    setBio(userData.bio || '');
                    setUserName(userData.name || '');
                }
            } else {
                router.push('/login');
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [router]);

    const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setIsProcessingAi(true);
        try {
            const coverLetterDataUri = await readFileAsDataURI(file);
            const result = await extractCoverLetter({ coverLetterDataUri });
            setBio(result.sanitizedText);
            toast({ title: 'Bio Generated', description: 'Your bio has been populated from the uploaded document.' });
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to process your document.' });
        } finally {
            setIsProcessingAi(false);
        }
    };
    
    const checkForHardcodedPII = (): string[] => {
        const findings: string[] = [];
        const lowerCaseBio = bio.toLowerCase();
        
        // Check for parts of user's name
        if (userName) {
            const nameParts = userName.toLowerCase().split(' ').filter(part => part.length > 2); // Ignore short parts
            nameParts.forEach(part => {
                if (lowerCaseBio.includes(part)) {
                    findings.push(`Part of your name ("${part}") was found.`);
                }
            });
        }
        
        // Check for email
        const emailRegex = /[\w\.-]+@[\w\.-]+\.\w+/g;
        const emailsFound = bio.match(emailRegex);
        if (emailsFound) {
            findings.push(...emailsFound.map(email => `Email address found: "${email}"`));
        }
        
        // Check for phone number (simple check)
        const phoneRegex = /(\+?\d{1,3}[-.\s]?)?(\(?\d{3}\)?[-.\s]?)?[\d\s-]{7,10}/g;
         const phonesFound = bio.match(phoneRegex);
         if(phonesFound) {
             const likelyPhones = phonesFound.filter(p => p.replace(/\D/g, '').length >= 7);
             if (likelyPhones.length > 0) {
                 findings.push(...likelyPhones.map(p => `Potential phone number found: "${p.trim()}"`));
             }
         }

        return Array.from(new Set(findings)); // Return unique findings
    }

    const handleSaveChanges = async () => {
        if (!user) return;
        setSaving(true);
        
        // Step 1: Hard-coded PII checks
        const hardcodedFindings = checkForHardcodedPII();
        if (hardcodedFindings.length > 0) {
            setPiiFindings(hardcodedFindings);
            setIsPiiAlertOpen(true);
            setSaving(false);
            return;
        }

        // Step 2: AI-based sanitization check
        try {
            const sanitizationResult = await sanitizeText({ text: bio });
            if (!sanitizationResult.isClean) {
                setPiiFindings(sanitizationResult.findings);
                setIsPiiAlertOpen(true);
                setSaving(false);
                return; // Stop the save process
            }
        } catch (error) {
            console.error("Error during AI sanitization check:", error);
            // If AI check fails but hardcoded check passed, allow user to proceed with a warning
            toast({ 
                variant: 'default', 
                title: 'AI verification unavailable', 
                description: 'Proceeding with basic verification. Please ensure your bio does not contain personal information.' 
            });
            // Continue to save since hardcoded check passed
        }

        // Step 3: If clean, proceed to save
        try {
            const userDocRef = doc(db, 'users', user.uid);
            await updateDoc(userDocRef, { bio: bio });
            toast({ title: "Success!", description: "Your bio has been updated." });
            router.back();
        } catch (error) {
            console.error("Error saving bio:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to save your bio." });
        } finally {
            setSaving(false);
        }
    }

    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin"/></div>
    }

    return (
        <div className="max-w-3xl mx-auto">
            <Card>
                <CardHeader>
                    <CardTitle className="text-3xl font-headline">Edit Your Competence Bio</CardTitle>
                    <CardDescription>Share your experience, skills, and passions. This is your chance to shine and show clients what you can do.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <Alert variant="destructive" className="bg-orange-50 border-orange-200 text-orange-800">
                        <AlertTriangle className="h-4 w-4 !text-orange-500" />
                        <AlertTitle className="font-semibold">Important: Anonymity Required</AlertTitle>
                        <p className="text-sm">Do not include your name, contact details (phone, email), or location in your bio to ensure a fair and unbiased review process.</p>
                    </Alert>
                    <div className="space-y-2">
                        <Label htmlFor="bio-textarea">Your Bio</Label>
                        <Textarea 
                            id="bio-textarea"
                            value={bio}
                            onChange={(e) => setBio(e.target.value)}
                            placeholder="Tell clients about your skills, experience, and what makes you a great professional..."
                            rows={12}
                        />
                    </div>
                     <div className="space-y-2">
                        <Label>Generate from a document</Label>
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} className="hidden" accept=".pdf,.doc,.docx" />
                        <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isProcessingAi}>
                            {isProcessingAi ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                            {isProcessingAi ? 'Processing...' : 'Upload Cover Letter or Bio'}
                        </Button>
                        <p className="text-xs text-muted-foreground">Upload a document (PDF, DOCX) and our AI will help extract the key information for your bio.</p>
                    </div>
                </CardContent>
            </Card>
            <div className="mt-6 flex justify-between">
                <Button variant="outline" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" /> Cancel
                </Button>
                <Button onClick={handleSaveChanges} disabled={saving || isProcessingAi}>
                    {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : <Save className="mr-2 h-4 w-4" />}
                    Save Changes
                </Button>
            </div>
            
            <AlertDialog open={isPiiAlertOpen} onOpenChange={setIsPiiAlertOpen}>
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Potential Personal Information Detected</AlertDialogTitle>
                        <AlertDialogDescription>
                            Our system detected the following information which might compromise your anonymity. Please review and remove it before saving.
                        </AlertDialogDescription>
                         <ul className="mt-4 list-disc list-inside bg-destructive/10 p-3 rounded-md text-destructive font-medium text-sm">
                            {piiFindings.map((finding, index) => (
                                <li key={index}>{finding}</li>
                            ))}
                        </ul>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setIsPiiAlertOpen(false)}>I Understand</AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>

        </div>
    );
}
