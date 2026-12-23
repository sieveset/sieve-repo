'use client';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { cn } from '@/lib/utils';

export default function ProfessionStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();
    const [profession, setProfession] = useState(data.profession || '');
    const [experienceLevel, setExperienceLevel] = useState(data.experienceLevel || '');

    useEffect(() => {
        setProfession(data.profession || '');
        setExperienceLevel(data.experienceLevel || '');
    }, [data.profession, data.experienceLevel]);

    const handleNext = async () => {
        const nextStep = 3;
        const updates = { profession, experienceLevel, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/service-offerings');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/welcome');
    };

    const popularProfessions = ["Data Analysis", "Statistics", "Mobile App Development", "Machine Learning", "AI Engineering", "Cyber Security", "Web Development"];
    const experienceLevels = [
        { id: 'entry', label: 'Entry Level', description: 'I am relatively new to this field' },
        { id: 'intermediate', label: 'Intermediate', description: 'I have substantial experience in this field' },
        { id: 'expert', label: 'Expert', description: 'I have comprehensive and deep expertise in this field' }
    ];

    return (
         <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(2 / 10) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">Define your primary area of expertise.</CardTitle>
                <CardDescription>This is how you'll be presented to the community. Be specific and clear about your professional domain.</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                    <div>
                        <Label htmlFor="profession">Your area of expertise</Label>
                        <Input id="profession" value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="Data Analyst" />
                    </div>
                    <div>
                        <Label>Popular areas of expertise</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                            {popularProfessions.map(p => (
                                <Button key={p} variant="outline" size="sm" onClick={() => setProfession(p)}>
                                    {p}
                                </Button>
                            ))}
                        </div>
                    </div>
                </div>
                <div className="space-y-4">
                    <Label>What is your level of experience in this field?</Label>
                    <RadioGroup value={experienceLevel} onValueChange={setExperienceLevel} className="space-y-4">
                        {experienceLevels.map((level) => (
                            <Label key={level.id} htmlFor={level.id} className={cn("flex items-start gap-4 rounded-lg border p-4 cursor-pointer hover:bg-accent/10 transition-colors has-[:checked]:border-accent has-[:checked]:ring-2 has-[:checked]:ring-accent")}>
                                <RadioGroupItem value={level.id} id={level.id} className="mt-1" />
                                <div>
                                    <p className="font-semibold">{level.label}</p>
                                    <p className="text-sm text-muted-foreground">{level.description}</p>
                                </div>
                            </Label>
                        ))}
                    </RadioGroup>
                </div>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={!profession || !experienceLevel}>
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(2 / 10) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
};
