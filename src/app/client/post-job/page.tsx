
'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useJobPosting } from '@/context/JobPostingContext';
import { initialJobData } from '@/context/JobPostingContext';

export default function PostJobTitlePage() {
  const { jobData, updateJobData, isEditMode, setJobData } = useJobPosting();
  const [title, setTitle] = useState(jobData.title);
  const router = useRouter();

  useEffect(() => {
    // If not in edit mode, and we are on the first step, reset the data.
    // This handles the case where a user finishes posting a job and starts a new one.
    if (!isEditMode) {
        setJobData(initialJobData);
    }
  }, [isEditMode, setJobData]);

  useEffect(() => {
    setTitle(jobData.title);
  }, [jobData.title]);

  const handleNext = () => {
    updateJobData({ title });
    const nextPath = isEditMode ? `/client/post-job/${jobData.id}/edit?step=categories` : '/client/post-job/categories';
    router.push(nextPath);
  };
  
  const handleBack = () => {
      // On back, if not in edit mode, reset the job data
      if (!isEditMode) {
          setJobData(initialJobData);
      }
      router.push('/client/dashboard');
  }

  const examples = [
    "Ethical Hacker Wanted for Web Application Penetration Test",
    "AI Engineer to Develop a Custom Recommendation Engine",
    "Cloud Security Specialist to Conduct Security Audit on AWS"
  ];

  return (
    <div className="flex flex-col min-h-screen">
        <div className="flex-grow container mx-auto px-4 py-12">
            <div className="grid md:grid-cols-2 gap-16 items-center">
                <div className="text-gray-800">
                    <h1 className="text-6xl font-headline text-primary leading-tight">
                        LET'S START WITH A<br/>LEGIBLE TITLE.
                    </h1>
                    <p className="mt-6 text-lg text-gray-600 max-w-md">
                        This helps your job post stand out to the right candidates. It's the first thing they'll see, so make it count!
                    </p>
                </div>
                <div className="space-y-8">
                   <div>
                        <Label htmlFor="job-title" className="text-lg font-medium text-gray-700">Job Title</Label>
                        <Input 
                            id="job-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="e.g., AI Engineer for Recommendation System"
                            className="mt-2 bg-gray-100 border-none h-12 text-base"
                        />
                   </div>
                   <div>
                       <h3 className="text-lg font-medium text-gray-700">Examples of Title</h3>
                       <ul className="mt-4 space-y-3 text-gray-500 list-decimal list-inside">
                        {examples.map((ex, i) => <li key={i}>{ex}</li>)}
                       </ul>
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
                        <Progress value={10} className="h-1"/>
                    </div>
                    <Button onClick={handleNext} disabled={!title}>
                        Next <ArrowRight className="ml-2" />
                    </Button>
                </div>
            </div>
        </div>
    </div>
  );
}
