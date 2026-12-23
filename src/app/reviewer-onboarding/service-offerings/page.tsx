'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

interface ServiceCategory {
    id: string;
    name: string;
    subcategories: { name: string; skills: string[] }[];
}

type ServiceOfferings = {
  [key: string]: string[];
};

export default function ServiceOfferingsStepPage() {
    const { data, updateData, saveData } = useReviewerOnboarding();
    const router = useRouter();
    const [offerings, setOfferings] = useState<ServiceOfferings>(data.serviceOfferings || {});
    const [serviceData, setServiceData] = useState<ServiceCategory[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setLoading(true);
        const categoriesCollection = collection(db, 'categories');
        const unsubscribe = onSnapshot(categoriesCollection, (snapshot) => {
            const categoriesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as ServiceCategory));
            setServiceData(categoriesData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching categories:", error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);
    
    useEffect(() => {
        setOfferings(data.serviceOfferings || {});
    }, [data.serviceOfferings]);

    const handleSpecializationChange = (categoryName: string, specialization: string, checked: boolean) => {
        const currentSpecializations = offerings[categoryName] || [];
        const newSpecializations = checked
            ? [...currentSpecializations, specialization]
            : currentSpecializations.filter(s => s !== specialization);
        
        const newOfferings = { ...offerings };
        if (newSpecializations.length > 0) {
            newOfferings[categoryName] = newSpecializations;
        } else {
            delete newOfferings[categoryName];
        }
        setOfferings(newOfferings);
    };

    const handleNext = async () => {
        const nextStep = 4;
        const updates = { serviceOfferings: offerings, onboardingStep: nextStep };
        updateData(updates);
        await saveData(updates);
        router.push('/reviewer-onboarding/skills');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/profession');
    };

    const isNextDisabled = Object.keys(offerings).length === 0;

    return (
         <Card className="w-full max-w-4xl shadow-lg">
            <div className="p-6 border-b hidden md:block">
                <Progress value={(3 / 10) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <CardTitle className="text-3xl font-headline">What services will you offer?</CardTitle>
                <CardDescription>
                    Select all that apply. This helps us match you with the right opportunities.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
                 {loading ? (
                    <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                    <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2">
                        {serviceData.map((category) => (
                             <Card key={category.id}>
                                <CardHeader>
                                    <CardTitle>{category.name}</CardTitle>
                                </CardHeader>
                                <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                     {category.subcategories.map((spec) => (
                                        <div key={spec.name} className="flex items-center space-x-2">
                                            <Checkbox 
                                                id={`${category.name}-${spec.name}`}
                                                checked={(offerings[category.name] || []).includes(spec.name)}
                                                onCheckedChange={(checked) => handleSpecializationChange(category.name, spec.name, checked as boolean)}
                                            />
                                            <label
                                                htmlFor={`${category.name}-${spec.name}`}
                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                            >
                                                {spec.name}
                                            </label>
                                        </div>
                                    ))}
                                </CardContent>
                             </Card>
                        ))}
                    </div>
                )}
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={isNextDisabled || loading}>
                    Next <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(3 / 10) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
