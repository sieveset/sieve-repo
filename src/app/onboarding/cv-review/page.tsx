'use client';

import { useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, ArrowRight, Download, CheckCircle } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useOnboarding } from '@/context/OnboardingContext';
import { SieveCvTemplate } from '@/components/SieveCvTemplate';
import type { SieveCvData } from '@/components/SieveCvTemplate';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';

export default function CVReviewPage() {
    const { data, updateData, saveData } = useOnboarding();
    const router = useRouter();
    const cvTemplateRef = useRef<HTMLDivElement>(null);
    const { toast } = useToast();

    // Heuristic to check if we're building from scratch vs. reviewing an uploaded CV.
    const isBuildingFromScratch = !data.cv?.summary && (!data.cv?.workExperience || data.cv.workExperience.length <= 1);
    
    // When a user builds manually, ensure there's at least one empty entry to start with.
    useEffect(() => {
        if (data.cv) {
            let cvNeedsUpdate = false;
            const newCvData = { ...data.cv };

            if (!newCvData.workExperience || newCvData.workExperience.length === 0) {
                newCvData.workExperience = [{ title: '', company: '', startDate: '', endDate: '', responsibilities: [''] }];
                cvNeedsUpdate = true;
            }
            if (!newCvData.education || newCvData.education.length === 0) {
                newCvData.education = [{ school: '', degree: '', fieldOfStudy: '', endDate: '' }];
                cvNeedsUpdate = true;
            }

            if (cvNeedsUpdate) {
                updateData({ cv: newCvData });
            }
        }
    }, []);

    const handleUpdateCv = (updatedCv: SieveCvData) => {
        updateData({ cv: updatedCv });
    };

    const handleNext = async () => {
        if (data.cv) {
            const isWorkExperienceInvalid = data.cv.workExperience.some(
                job => !job.title?.trim() || !job.company?.trim() || !job.startDate?.trim() || !job.endDate?.trim()
            );
            const isEducationInvalid = data.cv.education.some(
                edu => !edu.school?.trim() || !edu.degree?.trim() || !edu.endDate?.trim()
            );

            if (isWorkExperienceInvalid || isEducationInvalid) {
                toast({
                  variant: "destructive",
                  title: "Incomplete Information",
                  description: "Please fill out all required fields for your work experience and education.",
                });
                return;
            }
        }

        const nextStep = 10;
        const updates = { cv: data.cv, onboardingStep: nextStep };
        await saveData(updates);
        router.push('/onboarding/portfolio');
    };

    const handleBack = () => {
        router.push('/onboarding/work-experience');
    };

    const handleDownload = async () => {
        if (!cvTemplateRef.current) return;
        const canvas = await html2canvas(cvTemplateRef.current, { scale: 2 });
        const dataUrl = canvas.toDataURL('image/png');
        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save('Sieve_CV.pdf');
    };

    if (!data.cv) {
        // This case should ideally not be reached if the flow is followed correctly
        return (
            <Card className="w-full max-w-4xl shadow-lg">
                 <CardHeader>
                    <CardTitle>Resume Data Missing</CardTitle>
                    <CardDescription>Please go back and upload or create your resume first.</CardDescription>
                </CardHeader>
                 <CardContent>
                    <Button onClick={() => router.push('/onboarding/resume')} variant="outline">
                        <ArrowLeft className="mr-2 h-4 w-4" /> Go Back
                    </Button>
                </CardContent>
            </Card>
        )
    }
    
    const isNextDisabled = !data.cv || 
        (data.cv.workExperience?.some(
            job => !job.title?.trim() || !job.company?.trim() || !job.startDate?.trim() || !job.endDate?.trim()
        )) ||
        (data.cv.education?.some(
            edu => !edu.school?.trim() || !edu.degree?.trim() || !edu.endDate?.trim()
        ));


    return (
        <Card className="w-full max-w-6xl shadow-lg">
             <div className="p-6 border-b hidden md:block">
                <Progress value={(9 / 13) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                {!isBuildingFromScratch && (
                    <Alert className="bg-green-50 border-green-200 text-green-800 mb-6">
                        <CheckCircle className="h-4 w-4 !text-green-500" />
                        <AlertTitle className="font-semibold">Resume Processed Successfully!</AlertTitle>
                        <AlertDescription>
                            Your resume has been processed. Review the extracted information below and make any necessary edits.
                        </AlertDescription>
                    </Alert>
                )}
                <CardTitle className="text-3xl font-headline">
                    {isBuildingFromScratch ? "Build Your Sieve CV" : "Review and Refine Your Sieve CV"}
                </CardTitle>
                <CardDescription>
                   {isBuildingFromScratch
                        ? "Review the information you've entered and make any final edits. All fields with an asterisk (*) are required."
                        : "This is the anonymized CV that will be shared with reviewers. Make any necessary edits to ensure it accurately represents your skills and experience."}
                </CardDescription>
            </CardHeader>
            <CardContent className="overflow-x-auto">
                 <div className="min-w-full">
                     <SieveCvTemplate cvData={data.cv} cvRef={cvTemplateRef} onUpdate={handleUpdateCv} />
                 </div>
            </CardContent>
            <div className="flex justify-between items-center p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="sm:mr-2 h-4 w-4" />
                    <span className="hidden sm:inline">Back</span>
                </Button>

                <div className="flex items-center gap-2">
                    <Button onClick={handleDownload} variant="outline">
                        <Download className="sm:mr-2 h-4 w-4" />
                        <span className="hidden sm:inline">Download</span>
                    </Button>
                    <Button onClick={handleNext} disabled={isNextDisabled}>
                        <span className="hidden sm:inline">Save &amp; </span>Continue
                        <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                </div>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(9 / 13) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
