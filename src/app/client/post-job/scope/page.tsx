
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { cn } from '@/lib/utils';
import { useJobPosting } from '@/context/JobPostingContext';

export default function PostJobScopePage() {
    const { jobData, updateJobData, isEditMode } = useJobPosting();
    const [scope, setScope] = useState(jobData.scope.size || '');
    const [duration, setDuration] = useState(jobData.scope.duration || '');
    const router = useRouter();

    useEffect(() => {
        setScope(jobData.scope.size || '');
        setDuration(jobData.scope.duration || '');
    }, [jobData]);

    const scopeOptions = [
        { id: "large", title: "Large", description: "Longer term or complex initiatives (ex. analyze large data sets and create a machine learning model to meet business)" },
        { id: "medium", title: "Medium", description: "Well-defined projects (ex. build an analytics dashboard for the sales team)" },
        { id: "small", title: "Small", description: "Quick and straightforward tasks (ex. analyze data sets for customer segmentation)" },
    ];
    
    const handleNext = () => {
        const selectedScope = scopeOptions.find(opt => opt.id === scope);
        updateJobData({ scope: { size: scope, description: selectedScope?.description || '', duration } });
        const nextPath = isEditMode ? `/client/post-job/${jobData.id}/edit?step=budget` : '/client/post-job/budget';
        router.push(nextPath);
    };

    const handleBack = () => {
        router.back();
    };

    const durationOptions = [
        "1-10 days", "1-3 weeks", "1-3 months", "3-6 months", "more than 6 months", "Indecisive"
    ];

    return (
        <div className="flex flex-col h-full">
            <div className="flex-grow container mx-auto px-4 py-12">
                <div className="grid md:grid-cols-2 gap-16 items-start">
                    <div className="text-gray-800 md:sticky md:top-24">
                        <h1 className="text-6xl font-headline text-gray-800 leading-tight">
                            Next, estimate the<br/>scope of the work.
                        </h1>
                        <p className="mt-6 text-lg text-gray-600 max-w-md">
                            Consider the size of your project and the time it will take.
                        </p>
                    </div>
                    <div className="space-y-12">
                        <div>
                            <Label className="text-lg font-medium text-gray-700 mb-4 block">Scope of work</Label>
                            <RadioGroup value={scope} onValueChange={setScope} className="space-y-4">
                                {scopeOptions.map((option) => (
                                     <Label key={option.id} htmlFor={option.id} className={cn("flex items-start gap-4 rounded-lg border p-4 cursor-pointer hover:bg-accent/10 transition-colors has-[:checked]:border-accent has-[:checked]:ring-2 has-[:checked]:ring-accent")}>
                                        <RadioGroupItem value={option.id} id={option.id} className="mt-1" />
                                        <div>
                                            <p className="font-semibold">{option.title}</p>
                                            <p className="text-sm text-muted-foreground">{option.description}</p>
                                        </div>
                                    </Label>
                                ))}
                            </RadioGroup>
                        </div>
                         {scope && (
                            <div>
                                <Label className="text-lg font-medium text-gray-700 mb-4 block">Work duration</Label>
                                <RadioGroup value={duration} onValueChange={setDuration} className="space-y-4">
                                    {durationOptions.map((option) => (
                                        <Label key={option} htmlFor={option} className={cn("flex items-start gap-4 rounded-lg border p-4 cursor-pointer hover:bg-accent/10 transition-colors has-[:checked]:border-accent has-[:checked]:ring-2 has-[:checked]:ring-accent")}>
                                            <RadioGroupItem value={option} id={option} className="mt-1" />
                                            <p className="font-semibold">{option}</p>
                                        </Label>
                                    ))}
                                </RadioGroup>
                            </div>
                         )}
                    </div>
                </div>
            </div>
            <div className="sticky bottom-0 border-t bg-white">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex justify-between items-center">
                        <Button variant="outline" onClick={handleBack}>
                            <ArrowLeft className="mr-2" /> Back
                        </Button>
                        <div className="w-1/3">
                            <Progress value={75} className="h-1"/>
                        </div>
                        <Button onClick={handleNext} disabled={!scope || !duration}>
                            Next <ArrowRight className="ml-2" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
