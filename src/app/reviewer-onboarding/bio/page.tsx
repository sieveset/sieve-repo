'use client';

import { useState, useEffect, useRef, DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Loader2, Save, ArrowLeft, ArrowRight, Upload, AlertTriangle, Sparkles } from 'lucide-react';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';
import { extractCoverLetter } from '@/ai/flows/extract-cover-letter-flow';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter, DialogTrigger, DialogClose } from "@/components/ui/dialog";
import { Input } from '@/components/ui/input';
import { generateBio } from '@/ai/flows/generate-bio-flow';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';


const readFileAsDataURI = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export default function BioStepPage() {
    const { data, updateData, saveData, user } = useReviewerOnboarding();
    const [bio, setBio] = useState(data.bio || '');
    const [isProcessingAi, setIsProcessingAi] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { toast } = useToast();
    const router = useRouter();

    // State for AI generation dialog
    const [isAiDialogOpen, setIsAiDialogOpen] = useState(false);
    const [aiForm, setAiForm] = useState({ yearsOfExperience: '', keySkills: '', achievements: '' });
    const [isGenerating, setIsGenerating] = useState(false);
    const [isDragging, setIsDragging] = useState(false);

    useEffect(() => {
        setBio(data.bio || '');
    }, [data.bio]);
    
    useEffect(() => {
        if (isAiDialogOpen) {
            const skillNames = data.skills.map(s => s.name).join(', ');
            setAiForm(prev => ({ ...prev, keySkills: skillNames }));
        }
    }, [isAiDialogOpen, data.skills]);
    
    const processFile = async (file: File | null) => {
        if (!file) return;

        setIsProcessingAi(true);
        try {
            const coverLetterDataUri = await readFileAsDataURI(file);
            const result = await extractCoverLetter({ coverLetterDataUri });
            setBio(result.sanitizedText);
            toast({ title: 'Bio Populated', description: 'Your bio has been populated from the document.' });
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to process your document.' });
        } finally {
            setIsProcessingAi(false);
        }
    };
    
    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processFile(file);
        }
    };

    const handleDragEvents = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (isProcessingAi) return;
        if (e.type === 'dragenter' || e.type === 'dragover') setIsDragging(true);
        else if (e.type === 'dragleave') setIsDragging(false);
    };

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (isProcessingAi) return;
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            processFile(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };
    
    const handleNext = async () => {
        const nextStep = 6;
        const updates = { bio, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/resume');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/skills');
    };

    const handleAiFormChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setAiForm(prev => ({ ...prev, [e.target.id]: e.target.value }));
    };

    const handleGenerateBio = async () => {
        if (!aiForm.yearsOfExperience || !aiForm.keySkills || !aiForm.achievements) {
            toast({ variant: 'destructive', title: 'Missing Information', description: 'Please fill out all fields to generate a bio.' });
            return;
        }
        setIsGenerating(true);
        try {
            const result = await generateBio({
                profession: data.profession,
                yearsOfExperience: aiForm.yearsOfExperience,
                keySkills: aiForm.keySkills.split(',').map(s => s.trim()),
                achievements: aiForm.achievements,
            });
            setBio(result.generatedBio);
            toast({ title: 'Bio Generated!', description: 'Your new bio is ready for review.' });
            setIsAiDialogOpen(false);
        } catch (error) {
            console.error(error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not generate a bio at this time.' });
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(5 / 10) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Craft Your Competence Bio</CardTitle>
                <CardDescription>
                    This is your professional summary. It should highlight your key skills, experience, and what makes you a great reviewer.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-2">
                    <Label htmlFor="bio-textarea">Your Bio</Label>
                    <Textarea 
                        id="bio-textarea"
                        value={bio}
                        onChange={(e) => setBio(e.target.value)}
                        placeholder="e.g., Senior Data Scientist with 8 years of experience in building machine learning models for the fintech industry..."
                        rows={12}
                    />
                </div>
                 <div className="space-y-4">
                    <Label>Or, use one of our tools to get started</Label>
                    <div
                        className={cn("mt-1 flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-md cursor-pointer transition-colors", isDragging ? 'border-primary bg-primary/10' : 'border-gray-300 hover:border-gray-400')}
                        onDragEnter={handleDragEvents}
                        onDragLeave={handleDragEvents}
                        onDragOver={handleDragEvents}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <div className="space-y-1 text-center">
                            {isProcessingAi ? (
                                <Loader2 className="mx-auto h-10 w-10 text-gray-400 animate-spin" />
                            ) : (
                                <Upload className="mx-auto h-10 w-10 text-gray-400" />
                            )}
                            <p className="text-sm text-gray-600">
                                {isProcessingAi ? 'Processing document...' : 'Drag & drop a document, or click to browse'}
                            </p>
                            <p className="text-xs text-gray-500">PDF, DOCX, TXT up to 10MB</p>
                        </div>
                        <input ref={fileInputRef} type="file" className="hidden" accept=".pdf,.doc,.docx,.txt" onChange={handleFileChange} disabled={isProcessingAi} />
                    </div>
                    
                    <div className="relative my-4 flex items-center">
                        <div className="flex-grow border-t border-gray-200"></div>
                        <span className="flex-shrink mx-4 text-xs font-semibold text-muted-foreground">OR</span>
                        <div className="flex-grow border-t border-gray-200"></div>
                    </div>
                    
                    <div className="text-center">
                        <Dialog open={isAiDialogOpen} onOpenChange={setIsAiDialogOpen}>
                            <DialogTrigger asChild>
                                <Button variant="secondary">
                                    <Sparkles className="mr-2 h-4 w-4" /> Generate with AI
                                </Button>
                            </DialogTrigger>
                            <DialogContent>
                                <DialogHeader>
                                    <DialogTitle>Generate Bio with AI</DialogTitle>
                                    <DialogDescription>Provide some key points and our AI will write a professional bio for you.</DialogDescription>
                                </DialogHeader>
                                <div className="space-y-4 py-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="yearsOfExperience">Years of Experience</Label>
                                        <Input id="yearsOfExperience" placeholder="e.g., 8 years" value={aiForm.yearsOfExperience} onChange={handleAiFormChange} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="keySkills">Key Skills</Label>
                                        <Input id="keySkills" placeholder="e.g., React, Node.js, Python" value={aiForm.keySkills} onChange={handleAiFormChange} />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="achievements">Key Achievements (1-3 points)</Label>
                                        <Textarea id="achievements" placeholder="e.g., Led a team of 5, Increased user engagement by 20%..." value={aiForm.achievements} onChange={handleAiFormChange} />
                                    </div>
                                </div>
                                <DialogFooter>
                                    <DialogClose asChild>
                                        <Button variant="outline">Cancel</Button>
                                    </DialogClose>
                                    <Button onClick={handleGenerateBio} disabled={isGenerating}>
                                        {isGenerating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                        Generate
                                    </Button>
                                </DialogFooter>
                            </DialogContent>
                        </Dialog>
                    </div>
                </div>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={!bio}>
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(5 / 10) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
  