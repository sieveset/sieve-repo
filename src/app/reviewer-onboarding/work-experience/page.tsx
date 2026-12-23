'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight, PlusCircle, Trash2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useReviewerOnboarding, OnboardingData } from '@/context/ReviewerOnboardingContext';
import type { WorkExperience } from '@/ai/flows/extract-cv-flow';
import { Textarea } from '@/components/ui/textarea';
import { mergeCvData } from '@/lib/cv-utils';

export default function WorkExperienceStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();
    const [workExperience, setWorkExperience] = useState<WorkExperience[]>(data.cv?.workExperience || [{ title: '', company: '', startDate: '', endDate: '', responsibilities: [''] }]);

    useEffect(() => {
        if (!data.cv?.workExperience || data.cv.workExperience.length === 0) {
            setWorkExperience([{ title: '', company: '', startDate: '', endDate: '', responsibilities: [''] }]);
        } else {
            setWorkExperience(data.cv.workExperience);
        }
    }, [data.cv?.workExperience]);

    const handleUpdate = (index: number, field: keyof WorkExperience, value: string | string[]) => {
        const newWorkExperience = [...workExperience];
        (newWorkExperience[index] as any)[field] = value;
        setWorkExperience(newWorkExperience);
    };

    const handleResponsibilityChange = (expIndex: number, respIndex: number, value: string) => {
        const newWorkExperience = [...workExperience];
        newWorkExperience[expIndex].responsibilities[respIndex] = value;
        setWorkExperience(newWorkExperience);
    };
    
    const addResponsibility = (expIndex: number) => {
        const newWorkExperience = [...workExperience];
        newWorkExperience[expIndex].responsibilities.push('');
        setWorkExperience(newWorkExperience);
    };
    
    const removeResponsibility = (expIndex: number, respIndex: number) => {
        const newWorkExperience = [...workExperience];
        if (newWorkExperience[expIndex].responsibilities.length > 1) {
            newWorkExperience[expIndex].responsibilities.splice(respIndex, 1);
            setWorkExperience(newWorkExperience);
        }
    };

    const addWorkExperience = () => {
        setWorkExperience([...workExperience, { title: '', company: '', startDate: '', endDate: '', responsibilities: [''] }]);
    };

    const removeWorkExperience = (index: number) => {
        if (workExperience.length > 1) {
            const newWorkExperience = workExperience.filter((_, i) => i !== index);
            setWorkExperience(newWorkExperience);
        }
    };

    const handleNext = async () => {
        const nextStep = 9;
        const updates: Partial<OnboardingData> = {
            cv: mergeCvData(data.cv, { workExperience }),
            onboardingStep: nextStep
        };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/cv-review');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/education');
    };

    const isNextDisabled = workExperience.some(job => !job.title || !job.company || !job.startDate || !job.endDate);

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(8 / 12) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Your Work Experience</CardTitle>
                <CardDescription>
                    Detail your professional history. This is crucial for verifying your expertise as a reviewer.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 max-h-[60vh] overflow-y-auto pr-4">
                {workExperience.map((job, index) => (
                    <div key={index} className="space-y-4 p-4 border rounded-lg relative">
                        {workExperience.length > 1 && (
                             <Button variant="ghost" size="icon" className="absolute top-2 right-2 text-destructive" onClick={() => removeWorkExperience(index)}>
                                <Trash2 className="h-4 w-4"/>
                            </Button>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor={`title-${index}`}>Job Title <span className="text-destructive">*</span></Label>
                                <Input id={`title-${index}`} value={job.title} onChange={(e) => handleUpdate(index, 'title', e.target.value)} placeholder="e.g., Lead Security Analyst" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor={`company-${index}`}>Company <span className="text-destructive">*</span></Label>
                                <Input id={`company-${index}`} value={job.company} onChange={(e) => handleUpdate(index, 'company', e.target.value)} placeholder="e.g., Secure Systems Inc." required />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                             <div className="space-y-2">
                                <Label htmlFor={`startDate-${index}`}>Start Date <span className="text-destructive">*</span></Label>
                                <Input id={`startDate-${index}`} value={job.startDate} onChange={(e) => handleUpdate(index, 'startDate', e.target.value)} placeholder="e.g., Jan 2020" required />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor={`endDate-${index}`}>End Date <span className="text-destructive">*</span></Label>
                                <Input id={`endDate-${index}`} value={job.endDate} onChange={(e) => handleUpdate(index, 'endDate', e.target.value)} placeholder="e.g., Present" required />
                            </div>
                        </div>
                        <div className="space-y-2">
                            <Label>Responsibilities</Label>
                            {job.responsibilities.map((resp, respIndex) => (
                                <div key={respIndex} className="flex items-center gap-2">
                                    <Textarea value={resp} onChange={(e) => handleResponsibilityChange(index, respIndex, e.target.value)} placeholder={`Responsibility #${respIndex + 1}`} rows={2} />
                                    {job.responsibilities.length > 1 && (
                                        <Button variant="ghost" size="icon" onClick={() => removeResponsibility(index, respIndex)}><Trash2 className="h-4 w-4 text-destructive"/></Button>
                                    )}
                                </div>
                            ))}
                            <Button variant="link" size="sm" onClick={() => addResponsibility(index)}><PlusCircle className="mr-2 h-4 w-4"/> Add responsibility</Button>
                        </div>
                    </div>
                ))}
                <Button variant="outline" onClick={addWorkExperience}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Another Position
                </Button>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={isNextDisabled}>
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
             <div className="px-6 pb-6 md:hidden">
                <Progress value={(8 / 12) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
