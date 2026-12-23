
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Briefcase, Tag, DollarSign, FileText, Calendar, Clock, Trash2, Bot, Star, Users, UserCheck } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { doc, getDoc, deleteDoc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import Link from 'next/link';

const rankIcons = [
    <Star key="1" className="text-yellow-500" />,
    <Star key="2" className="text-gray-400" />,
    <Star key="3" className="text-orange-400" />,
];

interface Job {
  id: string;
  title: string;
  description: string;
  status: 'Open' | 'under-review' | 'completed' | 'closed' | 'draft' | 'open' | 'expanded-review' | 'shortlisted' | 'shortlist-ready' | 'in-progress';
  hiredApplicationId?: string;
  createdAt?: any; // Firestore Timestamp
  categories: {
    main: string;
    sub: string[];
  };
  skills: string[];
  scope: {
    size: string;
    description: string;
    duration: string;
  };
  budget: {
    type: string;
    from?: number;
    to?: number;
    fixedPrice?: number;
  };
  aiVettingResults?: any;
  candidateAverages?: { appId: string, userId: string, avgScore: number }[];
  occcIncludedReviewers?: string[];
}

interface Applicant {
  id: string; // application id
  name: string;
  avatar: string;
  score: number;
  status: string;
  reviews?: any[];
}

interface Reviewer {
    id: string;
    name: string;
    avatarUrl: string;
    status: string;
}

interface ShortlistCandidate extends Applicant {
    finalScore: number;
}

export default function AdminViewJobPage() {
    const router = useRouter();
    const params = useParams();
    const { toast } = useToast();
    const jobId = params.jobId as string;
    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);
    const [isActionLoading, setIsActionLoading] = useState(false);
    const [hiredProfessional, setHiredProfessional] = useState<any>(null);
    const [applicants, setApplicants] = useState<Applicant[]>([]);
    const [reviewers, setReviewers] = useState<Reviewer[]>([]);


    useEffect(() => {
        if (!jobId) return;

        const jobDocRef = doc(db, 'jobs', jobId);
        const unsubscribeJob = onSnapshot(jobDocRef, async (jobDoc) => {
            if (!jobDoc.exists()) {
                toast({ variant: 'destructive', title: 'Error', description: 'Job not found.' });
                router.push('/admin/jobs');
                return;
            }
            const jobData = { id: jobDoc.id, ...jobDoc.data() } as Job;
            setJob(jobData);

            if (jobData.status === 'completed' && jobData.hiredApplicationId) {
                const appDoc = await getDoc(doc(db, 'applications', jobData.hiredApplicationId));
                if (appDoc.exists()) {
                    const userDoc = await getDoc(doc(db, 'users', appDoc.data().userId));
                    if(userDoc.exists()) setHiredProfessional(userDoc.data());
                }
            }

             const appsQuery = query(collection(db, 'applications'), where('jobId', '==', jobId));
             const unsubscribeApps = onSnapshot(appsQuery, async (appsSnapshot) => {
                 const candidatesData = await Promise.all(
                    appsSnapshot.docs.map(async (appDoc) => {
                        const appData = appDoc.data();
                        const userDoc = await getDoc(doc(db, 'users', appData.userId));
                        const userData = userDoc.exists() ? userDoc.data() : { name: 'Unknown', personalDetails: {} };
                        return {
                            id: appDoc.id,
                            name: userData.name || 'Unknown',
                            avatar: userData.personalDetails?.photoUrl || `https://placehold.co/100x100.png`,
                            score: appData.score || 0,
                            status: appData.status || 'Applied',
                            reviews: appData.reviews || [],
                        };
                    })
                );
                setApplicants(candidatesData as Applicant[]);
                setLoading(false);
             }, (error) => {
                 console.error('Error in live query:', error);
                 setLoading(false);
             });
             
            // Fetch reviewers separately
            const assignmentsQuery = query(collection(db, 'reviewAssignments'), where('jobId', '==', jobId));
            const assignmentsSnapshot = await getDocs(assignmentsQuery);
            const reviewersData = await Promise.all(
                assignmentsSnapshot.docs.map(async (assignDoc) => {
                    const assignment = assignDoc.data();
                    const userDoc = await getDoc(doc(db, 'users', assignment.reviewerId));
                    if (userDoc.exists()) {
                        const userData = userDoc.data();
                        return {
                            id: userDoc.id,
                            name: userData.name,
                            avatarUrl: userData.personalDetails?.photoUrl || '',
                            status: assignment.status
                        }
                    }
                    return null;
                })
            );
            setReviewers(reviewersData.filter((r): r is Reviewer => r !== null));
        }, (error) => {
            console.error('Error in live query:', error);
            setLoading(false);
        });

        return () => unsubscribeJob();
    }, [jobId, router, toast]);
    
    const candidatesForShortlisting = useMemo(() => {
        if (!job?.candidateAverages || applicants.length === 0) return [];

        const applicantMap = new Map(applicants.map(a => [a.id, a]));

        const enrichedCandidates = job.candidateAverages.map(avgData => {
            const applicantDetails = applicantMap.get(avgData.appId);
            if (!applicantDetails) return null; // If no details, mark for removal

            let finalScore = 0;
            const includedReviewers = job.occcIncludedReviewers;

             // Calculate sum
            if (applicantDetails.reviews && Array.isArray(applicantDetails.reviews)) {
                 applicantDetails.reviews.forEach((review: any) => {
                     const isIncluded = !includedReviewers || includedReviewers.includes(review.reviewerId);
                     if (isIncluded) {
                         finalScore += review.overallScore;
                     }
                 });
            }

            return {
                ...applicantDetails,
                id: avgData.appId,
                finalScore: finalScore,
            };
        }).filter(Boolean) as ShortlistCandidate[]; // Remove nulls and assert type

        return enrichedCandidates.sort((a, b) => b.finalScore - a.finalScore);

    }, [job?.candidateAverages, applicants, job?.occcIncludedReviewers]);

    const handleRemoveJob = async () => {
        if (!job) return;
        setIsActionLoading(true);
        try {
            await deleteDoc(doc(db, 'jobs', job.id));
            toast({ title: "Job Removed", description: `The job "${job.title}" has been successfully removed.` });
            router.push('/admin/jobs');
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to remove job.' });
        } finally {
            setIsActionLoading(false);
        }
    };
    
    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }
    
    if (!job) {
        return <div className="text-center py-10">Job not found.</div>;
    }

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">{job.title}</h1>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                        <Badge variant={job.status === 'open' ? 'default' : 'secondary'} className={cn({
                            "bg-green-600 hover:bg-green-700 text-white": job.status === 'completed' || job.status === 'closed',
                            "bg-primary hover:bg-primary/90 text-white": job.status === 'in-progress'
                        })}>{job.status.replace('-', ' ')}</Badge>
                        <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> Posted on {job.createdAt ? format(job.createdAt.toDate(), 'PPP') : 'N/A'}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    
                     {(job.status === 'shortlist-ready' || job.status === 'shortlisted') && (
                        <Card>
                             <CardHeader>
                                <CardTitle className="flex items-center gap-2"><UserCheck /> Ranked Applications</CardTitle>
                                <CardDescription>Applications ordered by Panel Score.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Professional</TableHead>
                                            <TableHead>Panel Score</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {candidatesForShortlisting.map(candidate => (
                                            <TableRow key={candidate.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <Avatar>
                                                            <AvatarImage src={candidate.avatar} data-ai-hint="person portrait"/>
                                                            <AvatarFallback>{candidate.name?.charAt(0)}</AvatarFallback>
                                                        </Avatar>
                                                        <span className="font-medium">{candidate.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell className="font-bold">{Math.round(candidate.finalScore || 0)}</TableCell>
                                                <TableCell>
                                                    <Badge variant={candidate.status === 'shortlisted' ? 'default' : 'outline'} className="capitalize">{candidate.status?.replace('-', ' ')}</Badge>
                                                </TableCell>
                                            </TableRow>
                                        ))}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                     )}

                    {/* Applicants View */}
                    {(job.status === 'open' || job.status === 'under-review' || job.status === 'completed' || job.status === 'closed' || job.status === 'shortlisted' || job.status === 'expanded-review' || job.status === 'shortlist-ready') && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Users /> Applicants ({applicants.length})</CardTitle>
                                <CardDescription>Candidates who have applied for this job.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <Table>
                                    <TableHeader>
                                        <TableRow>
                                            <TableHead>Candidate</TableHead>
                                            <TableHead>Test Score</TableHead>
                                            <TableHead>Status</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {applicants.map(candidate => (
                                            <TableRow key={candidate.id}>
                                                <TableCell>
                                                    <div className="flex items-center gap-3">
                                                        <Avatar>
                                                            <AvatarImage src={candidate.avatar} data-ai-hint="person portrait"/>
                                                            <AvatarFallback>{candidate.name.charAt(0)}</AvatarFallback>
                                                        </Avatar>
                                                        <span className="font-medium">{candidate.name}</span>
                                                    </div>
                                                </TableCell>
                                                <TableCell>{candidate.score}/10</TableCell>
                                                <TableCell><Badge variant="outline" className="capitalize">{candidate.status.replace('_', ' ')}</Badge></TableCell>
                                            </TableRow>
                                        ))}
                                         {applicants.length === 0 && (
                                            <TableRow>
                                                <TableCell colSpan={3} className="text-center text-muted-foreground">No applicants yet.</TableCell>
                                            </TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </CardContent>
                        </Card>
                    )}

                    {job.aiVettingResults?.gemini && (
                         <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Bot /> AI Vetting Results</CardTitle>
                                <CardDescription>Top 3 candidates as ranked by the background AI reviewer.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                {job.aiVettingResults.gemini.slice(0,3).map((candidate: any, index: number) => (
                                    <div key={candidate.applicationId} className="p-4 border rounded-lg">
                                        <div className="flex justify-between items-start">
                                            <div className="flex items-center gap-3">
                                                {rankIcons[candidate.rank -1]}
                                                <div>
                                                    <h4 className="font-semibold">Rank #{candidate.rank}</h4>
                                                    <p className="text-sm text-muted-foreground">Application ID: {candidate.applicationId}</p>
                                                </div>
                                            </div>
                                             <div className="text-right">
                                                <p className="font-bold text-lg flex items-center gap-1.5">{Math.round(candidate.score)}/100 <Star className="w-4 h-4 text-yellow-400 fill-yellow-400"/></p>
                                            </div>
                                        </div>
                                        <Separator className="my-3"/>
                                        <div>
                                            <h5 className="text-sm font-semibold mb-1">AI Rationale:</h5>
                                            <p className="text-sm text-muted-foreground italic">"{candidate.rationale}"</p>
                                        </div>
                                    </div>
                                ))}
                            </CardContent>
                        </Card>
                    )}
                    
                    {/* Static Job Details */}
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><FileText /> Description</CardTitle></CardHeader>
                        <CardContent><p className="text-muted-foreground whitespace-pre-wrap">{job.description}</p></CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Tag /> Category & Skills</CardTitle></CardHeader>
                        <CardContent>
                            <h3 className="font-semibold">{job.categories?.main}</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {job.categories?.sub?.map((s: string) => <Badge key={s} variant="secondary">{s}</Badge>)}
                            </div>
                            <Separator className="my-4" />
                            <h3 className="font-semibold">Required Skills</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {job.skills?.map((s: string) => <Badge key={s}>{s}</Badge>)}
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-8">
                     <Card>
                        <CardHeader><CardTitle>Job Actions</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                            <AlertDialog>
                                <AlertDialogTrigger asChild>
                                     <Button variant="destructive" className="w-full justify-start" disabled={isActionLoading}><Trash2 className="mr-2"/> Remove Job</Button>
                                </AlertDialogTrigger>
                                <AlertDialogContent>
                                    <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                        This action cannot be undone. This will permanently remove the job posting.
                                        </AlertDialogDescription>
                                    </AlertDialogHeader>
                                    <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleRemoveJob} className="bg-destructive hover:bg-destructive/90">
                                            Yes, remove job
                                        </AlertDialogAction>
                                    </AlertDialogFooter>
                                </AlertDialogContent>
                            </AlertDialog>
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2"><Users /> Human Reviewers</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-3">
                            {reviewers.length > 0 ? reviewers.map(reviewer => (
                                <div key={reviewer.id} className="flex items-center gap-3">
                                    <Avatar>
                                        <AvatarImage src={reviewer.avatarUrl} alt={reviewer.name} />
                                        <AvatarFallback>{reviewer.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-grow">
                                        <p className="font-medium text-sm">{reviewer.name}</p>
                                    </div>
                                    <Badge variant={reviewer.status === 'Completed' ? 'default' : 'outline'}>{reviewer.status}</Badge>
                                </div>
                            )) : (
                                <p className="text-sm text-muted-foreground text-center py-4">No reviewers assigned yet.</p>
                            )}
                             {reviewers.length > 0 && (
                                <Button asChild className="w-full mt-4">
                                    <Link href={`/admin/jobs/${jobId}/rationale`}>View Reviewer Rationale</Link>
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Briefcase /> Scope</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                           <p className="font-medium">{job.scope?.size}</p>
                           <p className="text-sm text-muted-foreground">{job.scope?.description}</p>
                           <p className="font-medium flex items-center gap-2 pt-2"><Clock className="w-4 h-4"/>Duration: <span className="text-muted-foreground">{job.scope?.duration}</span></p>
                        </CardContent>
                    </Card>
                    <Card>
                         <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign /> Budget</CardTitle></CardHeader>
                        <CardContent>
                            {job.budget?.type === 'range' ? (
                                <p className="font-medium text-lg">${job.budget?.from} - ${job.budget?.to} /hr</p>
                             ) : (
                                 <p className="font-medium text-lg">${job.budget?.fixedPrice}</p>
                             )}
                             <p className="text-sm text-muted-foreground">{job.budget?.type === 'range' ? 'Hourly Range' : 'Fixed Price'}</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
