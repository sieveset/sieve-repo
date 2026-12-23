
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight, Info, Plus, Search, X, Loader2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { useJobPosting } from '@/context/JobPostingContext';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, getDocs, query, where } from 'firebase/firestore';

interface Category {
    id: string;
    name: string;
    subcategories: { name: string; skills: string[] }[];
}

export default function PostJobSkillsPage() {
  const { jobData, updateJobData, isEditMode } = useJobPosting();
  const [skills, setSkills] = useState<string[]>(jobData.skills || []);
  const [newSkill, setNewSkill] = useState('');
  const [popularSkills, setPopularSkills] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    setSkills(jobData.skills || []);
  }, [jobData]);
  
  useEffect(() => {
    setLoading(true);
    if (jobData.categories.main) {
        const q = query(collection(db, 'categories'), where("name", "==", jobData.categories.main));
        const unsubscribe = onSnapshot(q, (querySnapshot) => {
            if (!querySnapshot.empty) {
                const categoryDoc = querySnapshot.docs[0].data() as Omit<Category, 'id'>;
                const relevantSubcategories = categoryDoc.subcategories.filter(sub => jobData.categories.sub.includes(sub.name));
                const allSkills = relevantSubcategories.flatMap(sub => sub.skills);
                setPopularSkills(Array.from(new Set(allSkills)));
            }
            setLoading(false);
        }, (error) => {
            console.error('Error in live query:', error);
            setLoading(false);
        });
        return () => unsubscribe();
    } else {
        setLoading(false);
    }
  }, [jobData.categories.main, jobData.categories.sub]);

  const handleAddSkill = (skillToAdd: string) => {
    const trimmedSkill = skillToAdd.trim();
    if (trimmedSkill && !skills.includes(trimmedSkill)) {
      setSkills([...skills, trimmedSkill]);
      setNewSkill('');
    }
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setSkills(skills.filter(skill => skill !== skillToRemove));
  };
  
  const handleNext = () => {
    updateJobData({ skills });
    const nextPath = isEditMode ? `/client/post-job/${jobData.id}/edit?step=scope` : '/client/post-job/scope';
    router.push(nextPath);
  };
  
  const handleBack = () => {
    router.back();
  };
  
  return (
    <div className="flex flex-col min-h-screen">
        <div className="flex-grow container mx-auto px-4 py-12">
            <div className="grid md:grid-cols-2 gap-16 items-start">
                <div className="text-gray-800 md:sticky md:top-24">
                    <h1 className="text-6xl font-headline text-gray-800 leading-tight">
                        What are the main<br/>skills you need?
                    </h1>
                    <p className="mt-6 text-lg text-gray-600 max-w-md">
                        Every professional with the skill sets will be notified of the job post.
                    </p>
                </div>
                <div className="space-y-8">
                    <div>
                        <Label htmlFor="skill-search" className="text-base font-medium text-gray-700">Search skills or add your own</Label>
                        <div className="relative mt-2">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                            <Input 
                                id="skill-search"
                                value={newSkill}
                                onChange={(e) => setNewSkill(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddSkill(newSkill);
                                    }
                                }}
                                placeholder="Add a skill"
                                className="bg-gray-100 border-none h-12 text-base pl-10"
                            />
                        </div>
                        <div className="flex items-center text-sm text-gray-500 mt-2">
                            <Info className="h-4 w-4 mr-2" />
                            <span>For the best result, input 3-5 skills</span>
                        </div>
                    </div>

                    {skills.length > 0 && (
                        <div>
                            <h3 className="text-base font-medium text-gray-700">Selected skills</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {skills.map((skill, i) => (
                                    <Badge key={i} variant="secondary" className="text-base py-1 px-3 rounded-md bg-accent text-accent-foreground">
                                        {skill}
                                        <button onClick={() => handleRemoveSkill(skill)} className="ml-2 rounded-full hover:bg-black/20 p-0.5">
                                            <X className="h-3 w-3" />
                                        </button>
                                    </Badge>
                                ))}
                            </div>
                        </div>
                    )}

                    <div>
                        <h3 className="text-base font-medium text-gray-700">Popular skills for {jobData.categories.main || 'your category'}</h3>
                         {loading ? <div className="flex justify-center mt-4"><Loader2 className="h-6 w-6 animate-spin"/></div> : (
                            <div className="flex flex-wrap gap-2 mt-2">
                                {popularSkills.map((skill, i) => (
                                    <Button 
                                        key={i} 
                                        variant="outline"
                                        className="rounded-md border-gray-300"
                                        onClick={() => handleAddSkill(skill)}
                                    >
                                        {skill}
                                        <Plus className="ml-2 h-4 w-4 text-gray-500" />
                                    </Button>
                                ))}
                            </div>
                        )}
                    </div>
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
                        <Progress value={40} className="h-1"/>
                    </div>
                    <Button onClick={handleNext} disabled={skills.length < 3 || skills.length > 5}>
                        Next <ArrowRight className="ml-2" />
                    </Button>
                </div>
            </div>
        </div>
    </div>
  );
}
