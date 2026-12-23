
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, deleteDoc } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Briefcase, Tag, DollarSign, FileText, Edit, Trash2, Calendar, Clock, Share2 } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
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
import Link from 'next/link';
import { onAuthStateChanged } from 'firebase/auth';

interface Job {
  id: string;
  slug?: string;
  title: string;
  description: string;
  status: 'open' | 'under-review' | 'completed' | 'closed' | 'draft' | 'shortlisted' | 'expanded-review' | 'offer-pending' | 'in-progress';
  createdAt?: any;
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
}

export default function ViewJobPage() {
    const params = useParams();
    const router = useRouter();
    const jobId = params.jobId as string;
    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState(false);
    const { toast } = useToast();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (!user) {
                router.push('/login');
                return;
            }

            if (jobId) {
                setLoading(true);
                try {
                    const jobDoc = await getDoc(doc(db, 'jobs', jobId));
                    if (jobDoc.exists()) {
                        setJob({ id: jobDoc.id, ...jobDoc.data() } as Job);
                    } else {
                        toast({ variant: 'destructive', title: 'Error', description: 'Job not found.' });
                    }
                } catch (error) {
                    // Refused: the job belongs to someone else, or doesn't exist.
                    console.error('Error loading job:', error);
                }
                setLoading(false);
            }
        });
        return () => unsubscribe();
    }, [jobId, router, toast]);

    const handleDeleteJob = async () => {
        setProcessing(true);
        try {
            await deleteDoc(doc(db, 'jobs', jobId));
            toast({ title: 'Success', description: 'The draft has been closed and removed.' });
            router.push('/client/manage-jobs');
        } catch (error) {
            console.error("Error deleting job: ", error);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to close the job. Please try again.' });
        } finally {
            setProcessing(false);
        }
    }

    const handleShare = () => {
        if (!job?.slug) {
            toast({ variant: 'destructive', title: 'Error', description: 'Job link not available.' });
            return;
        }
        const url = `${window.location.origin}/jobs/${job.slug}`;
        navigator.clipboard.writeText(url);
        toast({
            title: "Link Copied!",
            description: "The job link has been copied to your clipboard.",
        });
    };

    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (!job) {
        return <div className="text-center">Job not found.</div>;
    }

    const { title, status, createdAt, categories, skills, scope, budget, description } = job;
    
    const getStatusBadge = (status: string) => {
        let text: string;
        let variant: "default" | "secondary" | "destructive" = "secondary";
        let className = "";

        switch (status) {
            case 'open':
                text = 'Open';
                variant = 'default';
                break;
            case 'under-review':
            case 'under-review':
                text = 'Under Review';
                variant = 'default';
                break;
            case 'expanded-review':
                text = 'Expanded Review';
                variant = 'default';
                className = 'bg-yellow-500 hover:bg-yellow-600 text-white';
                break;
            case 'shortlisted':
                text = 'Shortlist Ready';
                variant = 'default';
                className = 'bg-purple-600 hover:bg-purple-700 text-white';
                break;
            case 'offer-pending':
                text = 'Offer Pending';
                variant = 'default';
                className = 'bg-yellow-500 hover:bg-yellow-600 text-white';
                break;
            case 'in-progress':
                text = 'In Progress';
                variant = 'default';
                className = 'bg-primary hover:bg-primary/90';
                break;
            case 'completed':
            case 'closed':
                text = 'Completed';
                variant = 'default';
                className = 'bg-green-600 hover:bg-green-700';
                break;
            case 'draft':
                text = 'Draft';
                variant = 'destructive';
                break;
            default:
                text = status.charAt(0).toUpperCase() + status.slice(1);
                break;
        }
        return <Badge variant={variant} className={className}>{text}</Badge>;
    }


    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">{title}</h1>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                        {getStatusBadge(status)}
                        <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> Posted on {createdAt ? format(createdAt.toDate(), 'PPP') : 'N/A'}</span>
                    </div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-8">
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><FileText /> Description</CardTitle></CardHeader>
                        <CardContent><p className="text-muted-foreground whitespace-pre-wrap">{description}</p></CardContent>
                    </Card>
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Tag /> Category & Skills</CardTitle></CardHeader>
                        <CardContent>
                            <h3 className="font-semibold">{categories.main}</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {categories.sub.map((s: string) => <Badge key={s} variant="secondary">{s}</Badge>)}
                            </div>
                            <Separator className="my-4" />
                            <h3 className="font-semibold">Required Skills</h3>
                            <div className="flex flex-wrap gap-2 mt-2">
                                {skills.map((s: string) => <Badge key={s}>{s}</Badge>)}
                            </div>
                        </CardContent>
                    </Card>
                </div>
                <div className="lg:col-span-1 space-y-8">
                    {status === 'open' && (
                        <Card>
                            <CardHeader><CardTitle>Job Actions</CardTitle></CardHeader>
                            <CardContent>
                                <Button variant="outline" className="w-full justify-start" onClick={handleShare}>
                                    <Share2 className="mr-2 h-4 w-4"/> Share Job
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                    {status === 'draft' && (
                        <Card>
                            <CardHeader>
                                <CardTitle>Job Actions</CardTitle>
                                <CardDescription>Payments are temporarily unavailable, so drafts can&apos;t be published yet.</CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <Button variant="outline" className="w-full justify-start" asChild>
                                    <Link href={`/client/post-job/${jobId}/edit`}>
                                        <Edit className="mr-2"/> Edit Job
                                    </Link>
                                </Button>
                                <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                        <Button variant="destructive" className="w-full justify-start" disabled={processing}><Trash2 className="mr-2"/> Close Job</Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                        <AlertDialogHeader>
                                        <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                                        <AlertDialogDescription>
                                            This permanently deletes the draft. This action cannot be undone.
                                        </AlertDialogDescription>
                                        </AlertDialogHeader>
                                        <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={handleDeleteJob} className="bg-destructive hover:bg-destructive/90">Close Job</AlertDialogAction>
                                        </AlertDialogFooter>
                                    </AlertDialogContent>
                                </AlertDialog>
                            </CardContent>
                        </Card>
                    )}
                    <Card>
                        <CardHeader><CardTitle className="flex items-center gap-2"><Briefcase /> Scope</CardTitle></CardHeader>
                        <CardContent className="space-y-2">
                           <p className="font-medium">{scope.size}</p>
                           <p className="text-sm text-muted-foreground">{scope.description}</p>
                           <p className="font-medium flex items-center gap-2 pt-2"><Clock className="w-4 h-4"/>Duration: <span className="text-muted-foreground">{scope.duration}</span></p>
                        </CardContent>
                    </Card>
                    <Card>
                         <CardHeader><CardTitle className="flex items-center gap-2"><DollarSign /> Budget</CardTitle></CardHeader>
                        <CardContent>
                            {budget.type === 'range' ? (
                                 <p className="font-medium text-lg">${budget.from} - ${budget.to}</p>
                             ) : (
                                 <p className="font-medium text-lg">${budget.fixedPrice}</p>
                             )}
                             <p className="text-sm text-muted-foreground">{budget.type === 'range' ? 'Hourly Range' : 'Fixed Price'}</p>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
