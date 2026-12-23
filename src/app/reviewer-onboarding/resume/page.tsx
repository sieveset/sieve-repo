'use client';

import { useState, useRef, DragEvent } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, ArrowLeft, Upload, ListChecks, AlertCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { extractCv } from '@/ai/flows/extract-cv-flow';
import type { ExtractCvOutput as SieveCvData } from '@/ai/flows/extract-cv-flow';
import { cn } from '@/lib/utils';
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert';
import Image from 'next/image';

const readFileAsDataURI = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};

export default function ResumeStepPage() {
    const { updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [isDragging, setIsDragging] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const onCvProcess = async (cvData: SieveCvData) => {
        const nextStep = 9;
        const updates = { cv: cvData, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/cv-review');
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        if (event.target.files) {
            handleSubmit(event.target.files[0]);
        }
    };

    const handleSubmit = async (fileToProcess: File | null) => {
        if (!fileToProcess) {
            setError('Please select a file to upload.');
            return;
        }
        
        const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
        const maxSizeInMB = 10;
        if (!allowedTypes.includes(fileToProcess.type)) {
            setError(`Invalid file type. Please upload a PDF or Word document.`);
            return;
        }
        if (fileToProcess.size > maxSizeInMB * 1024 * 1024) {
            setError(`File is too large. Please upload a file smaller than ${maxSizeInMB}MB.`);
            return;
        }

        setIsLoading(true);
        setError(null);

        try {
            const cvDataUri = await readFileAsDataURI(fileToProcess);
            const result = await extractCv({ cvDataUri });
            await onCvProcess(result);
        } catch (err) {
            setError('An error occurred while processing your CV. The AI may not have been able to read the document. Please try again or build your CV manually.');
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
            handleSubmit(e.dataTransfer.files[0]);
            e.dataTransfer.clearData();
        }
    };

    const handleDragEvents = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        e.stopPropagation();
        if (e.type === 'dragenter' || e.type === 'dragover') {
            setIsDragging(true);
        } else if (e.type === 'dragleave') {
            setIsDragging(false);
        }
    };
    
    const handleBuildManually = async () => {
        const nextStep = 7;
        updateData({ onboardingStep: nextStep });
        await saveData({ onboardingStep: nextStep });
        router.push('/reviewer-onboarding/education');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/bio');
    };

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(6 / 12) * 100} className="w-full h-2" />
            </div>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 items-center gap-8 p-8 md:p-12">
                <div className="space-y-6">
                    <CardTitle className="text-3xl md:text-4xl font-headline">Import or build your resume</CardTitle>
                    <CardDescription className="text-base">
                        Your resume helps us understand your professional background and qualifications as a reviewer. Importing is the fastest way to do this.
                    </CardDescription>
                    <div className="space-y-4">
                        <input 
                            type="file" 
                            ref={fileInputRef} 
                            className="hidden" 
                            onChange={handleFileChange} 
                            accept=".pdf,.doc,.docx"
                        />
                        <div
                            onDrop={handleDrop}
                            onDragOver={handleDragEvents}
                            onDragEnter={handleDragEvents}
                            onDragLeave={handleDragEvents}
                            onClick={() => fileInputRef.current?.click()}
                            className={cn(
                                "flex flex-col items-center justify-center p-8 border-2 border-dashed rounded-lg cursor-pointer transition-colors",
                                isDragging ? "border-accent bg-accent/10" : "border-gray-300 hover:border-gray-400 bg-gray-50"
                            )}
                        >
                            {isLoading ? (
                                <>
                                    <Loader2 className="h-8 w-8 animate-spin" />
                                    <p className="mt-2 text-sm font-semibold">Processing...</p>
                                </>
                            ) : (
                                 <>
                                    <Upload className={cn("w-10 h-10 mb-3", isDragging ? "text-accent" : "text-gray-400")} />
                                    <p className="font-semibold">Drag & drop your resume here</p>
                                    <p className="text-sm text-muted-foreground">or click to browse (PDF only)</p>
                                </>
                            )}
                        </div>

                        <Button size="lg" variant="outline" className="w-full justify-between" onClick={handleBuildManually}>
                            <ListChecks />
                            <span>Or build from scratch</span>
                            <span />
                        </Button>
                    </div>
                     {error && (
                        <Alert variant="destructive">
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Processing Failed</AlertTitle>
                            <AlertDescription>
                                {error} <Button variant="link" className="p-0 h-auto text-destructive" onClick={() => { setError(null); }}>Try again</Button>
                            </AlertDescription>
                        </Alert>
                    )}
                </div>
                <div className="hidden md:flex justify-center">
                    <Image 
                        src="/resume.webp" 
                        alt="An illustration of a resume document with checkmarks." 
                        width={350} 
                        height={350}
                        data-ai-hint="resume checklist"
                    />
                </div>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(6 / 12) * 100} className="w-full h-2" />
            </div>
        </Card>
    )
}
