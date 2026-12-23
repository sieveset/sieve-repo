

'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, Tag, Briefcase, DollarSign, FileText, CheckCircle, Loader2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useJobPosting } from '@/context/JobPostingContext';
import { useToast } from '@/hooks/use-toast';
import { auth, db } from '@/lib/firebase';
import { addDoc, collection, serverTimestamp, updateDoc, doc } from 'firebase/firestore';
import { useState } from 'react';
import { slugify } from '@/lib/utils';
import { v4 as uuidv4 } from 'uuid';

const ReviewSection = ({ title, icon: Icon, href, children }: { title: string, icon: React.ElementType, href: string, children: React.ReactNode }) => (
    <div className="flex flex-col sm:flex-row justify-between items-start gap-4">
        <div className="flex-grow">
            <h3 className="font-semibold text-lg flex items-center gap-2 mb-2"><Icon className="w-5 h-5 text-muted-foreground" />{title}</h3>
            {children}
        </div>
        <Button variant="ghost" size="sm" asChild className="shrink-0 mt-2 sm:mt-0">
            <Link href={href}><Edit className="mr-2 h-4 w-4"/> Edit</Link>
        </Button>
    </div>
);


export default function PostJobReviewPage() {
    const router = useRouter();
    const { jobData, isEditMode } = useJobPosting();
    const { toast } = useToast();
    const [isPosting, setIsPosting] = useState(false);

    const handleBack = () => {
        router.back();
    };

    const handlePostJob = async () => {
        setIsPosting(true);
        const user = auth.currentUser;
        if (!user) {
            toast({
                variant: 'destructive',
                title: 'Not Authenticated',
                description: 'You must be logged in to post a job.',
            });
            router.push('/login');
            setIsPosting(false);
            return;
        }

        // In a real app, handle file uploads to a storage bucket first
        const { id: _id, attachment, ...restOfJobData } = jobData;
        const jobToSave: any = {
            ...restOfJobData,
            clientId: user.uid,
            attachmentName: attachment?.name || null,
        };

        try {
            if (isEditMode && jobData.id) {
                // Logic for updating an existing job
                await updateDoc(doc(db, 'jobs', jobData.id), jobToSave);
                toast({ title: 'Success', description: 'Job updated successfully!' });
                router.push(`/client/manage-jobs/${jobData.id}`);
            } else {
                // Logic for creating a new job: save as draft, then show the payments-unavailable notice.
                jobToSave.status = 'draft';
                jobToSave.createdAt = serverTimestamp();
                // Generate slug
                jobToSave.slug = `${slugify(jobData.title)}-${uuidv4().split('-')[0]}`;
                const docRef = await addDoc(collection(db, 'jobs'), jobToSave);
                
                router.push(`/client/post-job/commitment?jobId=${docRef.id}`);
            }
        } catch (error) {
             console.error("Error saving job:", error);
             toast({ variant: 'destructive', title: 'Error', description: 'There was a problem posting your job.' });
        } finally {
            setIsPosting(false);
        }
    };

    const getEditUrl = (path: string) => {
        return isEditMode ? `/client/post-job/${jobData.id}/edit?step=${path}` : `/client/post-job/${path}`;
    }

    return (
        <div className="flex flex-col min-h-screen">
            <div className="flex-grow container mx-auto px-4 py-12 max-w-4xl">
                <div className="text-center mb-12">
                    <h1 className="text-4xl md:text-5xl font-headline text-gray-800 leading-tight">
                        Review your job post
                    </h1>
                    <p className="mt-4 text-base md:text-lg text-gray-600 max-w-2xl mx-auto">
                        Take a moment to review the details you've provided. You can edit any section before finalizing and posting your job.
                    </p>
                </div>

                <Card className="shadow-lg">
                    <CardContent className="p-6 sm:p-8 space-y-6">
                        {/* Job Title */}
                         <div className="flex flex-col sm:flex-row justify-between items-start gap-2">
                            <div>
                                <h2 className="text-2xl font-bold text-gray-800">{jobData.title}</h2>
                                <p className="text-sm text-muted-foreground">Job Title</p>
                            </div>
                            <Button variant="ghost" size="sm" asChild className="shrink-0">
                                <Link href={getEditUrl('')}><Edit className="mr-2 h-4 w-4"/> Edit</Link>
                            </Button>
                        </div>
                        <Separator />
                        {/* Category */}
                        <ReviewSection title="Category" icon={Tag} href={getEditUrl('categories')}>
                            <p className="text-muted-foreground">{jobData.categories.main}</p>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {jobData.categories.sub.map(s => <Badge key={s} variant="secondary">{s}</Badge>)}
                            </div>
                        </ReviewSection>
                        <Separator />
                        {/* Skills */}
                        <ReviewSection title="Skills" icon={CheckCircle} href={getEditUrl('skills')}>
                             <div className="flex flex-wrap gap-2">
                                {jobData.skills.map(s => <Badge key={s}>{s}</Badge>)}
                            </div>
                        </ReviewSection>
                        <Separator />
                        {/* Scope & Duration */}
                         <ReviewSection title="Scope & Duration" icon={Briefcase} href={getEditUrl('scope')}>
                            <p className="font-medium mt-2">{jobData.scope.size}</p>
                            <p className="text-muted-foreground text-sm break-words whitespace-pre-wrap">{jobData.scope.description}</p>
                            <p className="font-medium mt-2">Duration: <span className="text-muted-foreground">{jobData.scope.duration}</span></p>
                        </ReviewSection>
                         <Separator />
                         {/* Budget */}
                        <ReviewSection title="Budget" icon={DollarSign} href={getEditUrl('budget')}>
                             {jobData.budget.type === 'range' ? (
                                 <p className="font-medium">Payment range: <span className="text-muted-foreground">${jobData.budget.from} - ${jobData.budget.to}</span></p>
                             ) : (
                                 <p className="font-medium">Fixed Price: <span className="text-muted-foreground">${jobData.budget.fixedPrice}</span></p>
                             )}
                        </ReviewSection>
                        <Separator />
                         {/* Description */}
                        <ReviewSection title="Description" icon={FileText} href={getEditUrl('description')}>
                            <p className="text-muted-foreground mt-2 whitespace-pre-wrap break-words">{jobData.description}</p>
                            {jobData.attachment && <p className="text-sm font-medium mt-2">Attachment: {(jobData.attachment as File).name || jobData.attachmentName}</p>}
                        </ReviewSection>
                    </CardContent>
                </Card>
            </div>
             <div className="sticky bottom-0 border-t bg-white">
                <div className="container mx-auto px-4 py-4">
                    <div className="flex justify-between items-center">
                        <Button variant="outline" onClick={handleBack} disabled={isPosting}>
                            <ArrowLeft className="mr-2" /> Back
                        </Button>
                        <Button onClick={handlePostJob} variant="default" size="lg" className="bg-green-600 text-white hover:bg-green-700" disabled={isPosting}>
                           {isPosting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                           {isEditMode ? 'Save Changes' : 'Save Draft'}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
