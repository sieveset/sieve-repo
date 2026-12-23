'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, ArrowRight, PlusCircle, Trash2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';

type Language = {
  name: string;
  proficiency: string;
};

export default function LanguageStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();
    const [languages, setLanguages] = useState<Language[]>(data.languages.length > 0 ? data.languages : [{ name: 'English', proficiency: 'Native' }]);

    useEffect(() => {
        setLanguages(data.languages.length > 0 ? data.languages : [{ name: 'English', proficiency: 'Native' }]);
    }, [data.languages]);

    const handleLanguageChange = (index: number, name: string) => {
        const newLanguages = [...languages];
        newLanguages[index].name = name;
        setLanguages(newLanguages);
    };

    const handleProficiencyChange = (index: number, proficiency: string) => {
        const newLanguages = [...languages];
        newLanguages[index].proficiency = proficiency;
        setLanguages(newLanguages);
    };

    const addLanguage = () => {
        setLanguages([...languages, { name: '', proficiency: 'Basic' }]);
    };

    const removeLanguage = (index: number) => {
        if (languages.length > 1) {
            const newLanguages = languages.filter((_, i) => i !== index);
            setLanguages(newLanguages);
        }
    };

    const handleNext = async () => {
        const nextStep = 12;
        const updates = { languages, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/personal-details');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/portfolio');
    };

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(11 / 12) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">What languages do you speak?</CardTitle>
                <CardDescription>Sieve connects you with global opportunities. Please list the languages you're proficient in.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                <div className="space-y-4">
                    {languages.map((lang, index) => (
                        <div key={index} className="flex items-center gap-4">
                        <Input
                            placeholder="e.g., Spanish"
                            value={lang.name}
                            onChange={(e) => handleLanguageChange(index, e.target.value)}
                            className="flex-grow"
                        />
                        <Select value={lang.proficiency} onValueChange={(value) => handleProficiencyChange(index, value)}>
                            <SelectTrigger className="w-[180px]">
                            <SelectValue placeholder="Proficiency" />
                            </SelectTrigger>
                            <SelectContent>
                            <SelectItem value="Basic">Basic</SelectItem>
                            <SelectItem value="Conversational">Conversational</SelectItem>
                            <SelectItem value="Fluent">Fluent</SelectItem>
                            <SelectItem value="Native">Native</SelectItem>
                            </SelectContent>
                        </Select>
                        {languages.length > 1 && (
                            <Button variant="ghost" size="icon" onClick={() => removeLanguage(index)}>
                                <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                        )}
                        </div>
                    ))}
                </div>
                <Button variant="outline" onClick={addLanguage}>
                    <PlusCircle className="mr-2 h-4 w-4" />
                    Add language
                </Button>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext}>
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(11 / 12) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
