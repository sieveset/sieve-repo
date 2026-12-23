'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft, ArrowRight, Info, PlusCircle, Loader2, X } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { useReviewerOnboarding, OnboardingData } from '@/context/ReviewerOnboardingContext';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';

interface ServiceCategory {
    id: string;
    name: string;
    subcategories: { name: string; skills: string[] }[];
}

type Skill = {
    name: string;
    experience: string;
};

export default function SkillsStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();

    const [skills, setSkills] = useState<Skill[]>(data.skills || []);
    const [currentSkill, setCurrentSkill] = useState('');
    const [currentExperience, setCurrentExperience] = useState('');
    const [popularSkills, setPopularSkills] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setSkills(data.skills || []);
    }, [data.skills]);

    useEffect(() => {
        setLoading(true);
        const serviceOfferings = data.serviceOfferings;
        if (Object.keys(serviceOfferings).length > 0) {
            const q = query(collection(db, 'categories'), where("name", "in", Object.keys(serviceOfferings)));
            const unsubscribe = onSnapshot(q, (querySnapshot) => {
                const allSkills: string[] = [];

                querySnapshot.docs.forEach(doc => {
                    const category = doc.data() as Omit<ServiceCategory, 'id'>;
                    const selectedSubcategories = serviceOfferings[category.name] || [];
                    category.subcategories.forEach(sub => {
                        if (selectedSubcategories.includes(sub.name)) {
                            allSkills.push(...sub.skills);
                        }
                    });
                });
                setPopularSkills(Array.from(new Set(allSkills)));
                setLoading(false);
            }, (error) => {
                console.error('Error in live query:', error);
                setLoading(false);
            });
            return () => unsubscribe();
        } else {
            setLoading(false);
        }
    }, [data.serviceOfferings]);

    const handleAddSkill = () => {
        if (currentSkill && currentExperience && skills.length < 15) {
            const newSkills = [...skills, { name: currentSkill, experience: currentExperience }];
            setSkills(newSkills);
            setCurrentSkill('');
            setCurrentExperience('');
        }
    };

    const handleAddPopularSkill = (skill: string) => {
        setCurrentSkill(skill);
    };

    const removeSkill = (index: number) => {
        setSkills(skills.filter((_, i) => i !== index));
    };

    const handleNext = async () => {
        const nextStep = 5;
        const updates: Partial<OnboardingData> = { skills, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/bio');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/service-offerings');
    };

    const isNextDisabled = skills.length < 3 || skills.length > 15;

    return (
        <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(4 / 10) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">What are your main skills?</CardTitle>
                <CardDescription>
                    This is one of the most important parts of your profile. Add the skills you want to be known for.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-8">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                    <div className="space-y-2">
                        <Label htmlFor="skill-input">Skill</Label>
                        <Input
                            id="skill-input"
                            placeholder="e.g., React, Node.js"
                            value={currentSkill}
                            onChange={(e) => setCurrentSkill(e.target.value)}
                        />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="experience-select">Years of Experience</Label>
                        <Select value={currentExperience} onValueChange={setCurrentExperience}>
                            <SelectTrigger id="experience-select">
                                <SelectValue placeholder="Select experience level" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="1-2 years">1-2 years</SelectItem>
                                <SelectItem value="3-5 years">3-5 years</SelectItem>
                                <SelectItem value="5+ years">5+ years</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="md:col-span-2 flex justify-between items-center">
                        <div className="flex items-center text-sm text-muted-foreground">
                            <Info className="h-4 w-4 mr-2" />
                            <span>Add between 3 and 15 skills.</span>
                        </div>
                        <Button onClick={handleAddSkill} disabled={!currentSkill || !currentExperience || skills.length >= 15}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Add Skill
                        </Button>
                    </div>
                </div>

                <div className="space-y-4">
                    <Label>Your Skills ({skills.length}/15)</Label>
                    <div className="flex flex-wrap gap-2 p-4 border rounded-md min-h-[6rem] bg-muted/50">
                        {skills.length === 0 ? (
                           <p className="text-sm text-muted-foreground">Added skills will appear here.</p>
                        ) : skills.map((skill, index) => (
                             <Badge key={index} variant="default" className="text-base py-1 px-3 rounded-md">
                                {skill.name} <span className="text-primary-foreground/70 ml-1.5">({skill.experience})</span>
                                <button onClick={() => removeSkill(index)} className="ml-2 rounded-full hover:bg-white/20 p-0.5">
                                    <X className="h-3 w-3" />
                                </button>
                            </Badge>
                        ))}
                    </div>
                </div>

                <div className="space-y-4">
                     <Label>Popular skills for {data.profession || "your field"}</Label>
                     {loading ? <div className="flex justify-center mt-4"><Loader2 className="h-6 w-6 animate-spin"/></div> : (
                        <div className="flex flex-wrap gap-2">
                            {popularSkills.map(skill => (
                                <Button key={skill} variant="outline" size="sm" onClick={() => handleAddPopularSkill(skill)}>
                                    {skill}
                                </Button>
                            ))}
                        </div>
                     )}
                </div>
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
                <Progress value={(4 / 10) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
