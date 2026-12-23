
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { ArrowLeft, ArrowRight, Check } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { useJobPosting } from '@/context/JobPostingContext';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { db } from '@/lib/firebase';
import { collection, onSnapshot } from 'firebase/firestore';
import { Loader2 } from 'lucide-react';

interface Subcategory {
    name: string;
    skills: string[];
}

interface Category {
    id: string;
    name: string;
    subcategories: Subcategory[];
}

export default function PostJobCategoriesPage() {
    const { jobData, updateJobData, isEditMode } = useJobPosting();
    const router = useRouter();
    
    const [categoriesData, setCategoriesData] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);

    const [selectedCategory, setSelectedCategory] = useState(jobData.categories.main || '');
    const [selectedSubcategories, setSelectedSubcategories] = useState<string[]>(jobData.categories.sub || []);
    
    useEffect(() => {
        setLoading(true);
        const categoriesCollection = collection(db, 'categories');
        const unsubscribe = onSnapshot(categoriesCollection, (snapshot) => {
            const categoriesData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            } as Category));
            setCategoriesData(categoriesData);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching categories:", error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        setSelectedCategory(jobData.categories.main || '');
        setSelectedSubcategories(jobData.categories.sub || []);
    }, [jobData]);

    const handleSubcategoryChange = (categoryName: string, subcategory: string) => {
        setSelectedCategory(categoryName);
        setSelectedSubcategories(prev => {
            const isSelected = prev.includes(subcategory);
            if (isSelected) {
                return prev.filter(s => s !== subcategory);
            } else {
                if (prev.length < 3) {
                    return [...prev, subcategory];
                }
                return prev;
            }
        });
    };

    const handleNext = () => {
        updateJobData({ categories: { main: selectedCategory, sub: selectedSubcategories }});
        const nextPath = isEditMode ? `/client/post-job/${jobData.id}/edit?step=skills` : '/client/post-job/skills';
        router.push(nextPath);
    };

    const handleBack = () => {
        router.back();
    };

    return (
        <div className="flex flex-col min-h-screen">
            <div className="flex-grow container mx-auto px-4 py-8 md:py-12 text-center max-w-2xl">
                <h1 className="text-3xl md:text-5xl font-headline text-gray-800 leading-tight">
                    Set category and subcategories for the contract
                </h1>
                <p className="mt-6 text-base md:text-lg text-gray-600 max-w-xl mx-auto">
                    Select a category and up to 3 subcategories that most accurately represent the skills you need. This enables us to connect you with professionals with the specific skills and expertise.
                </p>

                <Card className="mt-8 text-left">
                    <CardContent className="p-4 md:p-6">
                        {loading ? (
                            <div className="flex justify-center items-center h-48"><Loader2 className="h-8 w-8 animate-spin" /></div>
                        ) : (
                            <>
                                {selectedSubcategories.length > 0 && (
                                    <div className="mb-4">
                                        <h3 className="font-semibold mb-2">Selected ({selectedSubcategories.length}/3)</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {selectedSubcategories.map(sub => <Badge key={sub} variant="secondary">{sub}</Badge>)}
                                        </div>
                                    </div>
                                )}
                                <Accordion type="single" collapsible className="w-full" value={selectedCategory} onValueChange={setSelectedCategory}>
                                    {categoriesData.map((category) => (
                                        <AccordionItem value={category.name} key={category.name}>
                                            <AccordionTrigger className="font-semibold text-base">{category.name}</AccordionTrigger>
                                            <AccordionContent>
                                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                                                    {category.subcategories.map((sub) => (
                                                        <div key={sub.name} className="flex items-center space-x-3">
                                                            <Checkbox
                                                                id={`${category.name}-${sub.name}`}
                                                                checked={selectedSubcategories.includes(sub.name)}
                                                                onCheckedChange={() => handleSubcategoryChange(category.name, sub.name)}
                                                                disabled={!selectedSubcategories.includes(sub.name) && selectedSubcategories.length >= 3}
                                                            />
                                                            <label
                                                                htmlFor={`${category.name}-${sub.name}`}
                                                                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                                                            >
                                                                {sub.name}
                                                            </label>
                                                        </div>
                                                    ))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    ))}
                                </Accordion>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>
            <div className="sticky bottom-0 border-t bg-white">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex justify-between items-center">
                        <Button variant="outline" onClick={handleBack}>
                            <ArrowLeft className="mr-2" /> Back
                        </Button>
                        <div className="w-1/3">
                            <Progress value={20} className="h-1" />
                        </div>
                        <Button onClick={handleNext} disabled={selectedSubcategories.length === 0}>
                            Next <ArrowRight className="ml-2" />
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
