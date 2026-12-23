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
import type { Education } from '@/ai/flows/extract-cv-flow';
import { Separator } from '@/components/ui/separator';
import { mergeCvData } from '@/lib/cv-utils';

export default function EducationStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();
    const [education, setEducation] = useState<Education[]>(data.cv?.education || [{ school: '', degree: '', fieldOfStudy: '', endDate: '' }]);

    useEffect(() => {
        // Ensure there's at least one education entry if none exist
        if (!data.cv?.education || data.cv.education.length === 0) {
            setEducation([{ school: '', degree: '', fieldOfStudy: '', endDate: '' }]);
        } else {
            setEducation(data.cv.education);
        }
    }, [data.cv?.education]);

    const handleUpdate = (index: number, field: keyof Education, value: string) => {
        const newEducation = [...education];
        newEducation[index] = { ...newEducation[index], [field]: value };
        setEducation(newEducation);
    };

    const addEducation = () => {
        setEducation([...education, { school: '', degree: '', fieldOfStudy: '', endDate: '' }]);
    };

    const removeEducation = (index: number) => {
        if (education.length > 1) {
            const newEducation = education.filter((_, i) => i !== index);
            setEducation(newEducation);
        }
    };

    const handleNext = async () => {
        const nextStep = 8;
        const updates: Partial<OnboardingData> = {
            cv: mergeCvData(data.cv, { education }),
            onboardingStep: nextStep
        };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/work-experience');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/resume');
    };
    
    const isNextDisabled = education.some(edu => !edu.school || !edu.degree || !edu.endDate);

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(7 / 12) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Your Education</CardTitle>
                <CardDescription>
                    Please add your educational background. This helps establish your expertise as a reviewer.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6 max-h-[60vh] overflow-y-auto pr-4">
                {education.map((edu, index) => (
                    <div key={index} className="space-y-4 p-4 border rounded-lg relative">
                        {education.length > 1 && (
                            <Button variant="ghost" size="icon" className="absolute top-2 right-2 text-destructive" onClick={() => removeEducation(index)}>
                                <Trash2 className="h-4 w-4"/>
                            </Button>
                        )}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor={`degree-${index}`}>Degree <span className="text-destructive">*</span></Label>
                                <Input id={`degree-${index}`} value={edu.degree} onChange={(e) => handleUpdate(index, 'degree', e.target.value)} placeholder="e.g., Master of Science" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor={`school-${index}`}>School <span className="text-destructive">*</span></Label>
                                <Input id={`school-${index}`} value={edu.school} onChange={(e) => handleUpdate(index, 'school', e.target.value)} placeholder="e.g., Prestigious University" required />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label htmlFor={`fieldOfStudy-${index}`}>Field of Study</Label>
                                <Input id={`fieldOfStudy-${index}`} value={edu.fieldOfStudy} onChange={(e) => handleUpdate(index, 'fieldOfStudy', e.target.value)} placeholder="e.g., Cybersecurity" />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor={`endDate-${index}`}>End Date (Year) <span className="text-destructive">*</span></Label>
                                <Input id={`endDate-${index}`} value={edu.endDate} onChange={(e) => handleUpdate(index, 'endDate', e.target.value)} placeholder="e.g., 2018" required />
                            </div>
                        </div>
                    </div>
                ))}
                 <Button variant="outline" onClick={addEducation}>
                    <PlusCircle className="mr-2 h-4 w-4" /> Add Another Education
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
                <Progress value={(7 / 12) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
