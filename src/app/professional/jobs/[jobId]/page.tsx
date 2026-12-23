
'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, getDoc, collection, query, where, onSnapshot } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Briefcase, Tag, DollarSign, FileText, Calendar, Clock, AlertTriangle, Star } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { format } from 'date-fns';
import { onAuthStateChanged, User } from 'firebase/auth';
import { Unavailable } from '@/components/unavailable';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';

interface Review {
    reviewerId: string;
    overallScore: number;
    feedback: string;
    ratings: { [key: string]: number };
}

export default function ProfessionalViewJobPage() {
    const params = useParams();
    const router = useRouter();
    const jobId = params.jobId as string;
    const [job, setJob] = useState<any>(null);
    const [application, setApplication] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<User | null>(null);

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                router.push('/login');
            }
        });
        return () => unsubscribeAuth();
    }, [router]);

    useEffect(() => {
        if (!jobId || !user) return;

        const fetchJobDetails = async () => {
            setLoading(true);
            // Refused unless the job is open (or doesn't exist): the page then says it's unavailable.
            const jobDoc = await getDoc(doc(db, 'jobs', jobId)).catch(() => null);
            if (!jobDoc?.exists()) {
                setLoading(false);
                return;
            }
            setJob({ id: jobDoc.id, ...jobDoc.data() });

            // Listen for application status changes
            const appsQuery = query(
                collection(db, 'applications'),
                where('jobId', '==', jobId),
                where('userId', '==', user.uid)
            );

            const unsubscribeApps = onSnapshot(appsQuery, (snapshot) => {
                if (!snapshot.empty) {
                    setApplication({ id: snapshot.docs[0].id, ...snapshot.docs[0].data() });
                } else {
                    setApplication({ status: 'not_applied' });
                }
                setLoading(false);
            }, (error) => {
                console.error("Error fetching application status:", error);
                setLoading(false);
            });
            
            return () => unsubscribeApps();
        };

        fetchJobDetails();
    }, [jobId, user]);


    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (!job) {
        return <Unavailable title="Job unavailable">This job is no longer open, or it doesn&apos;t exist.</Unavailable>;
    }

    const { title, status, createdAt, categories, skills, scope, budget, description } = job;
    
    const canViewFeedback = status === 'completed' || status === 'closed' || application?.status === 'rejected';

    return (
        <div className="space-y-8 max-w-5xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">{title}</h1>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                        <Badge variant={'secondary'} className="capitalize">{status}</Badge>
                        <span className="flex items-center gap-1.5"><Calendar className="w-4 h-4"/> Posted on {createdAt ? format(createdAt.toDate(), 'PPP') : 'N/A'}</span>
                    </div>
                </div>
            </div>
            
            {canViewFeedback && application?.reviews?.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Star /> Vetting Feedback</CardTitle>
                        <CardDescription>Here's the feedback from the reviewers on your application.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Accordion type="multiple" className="w-full space-y-2">
                            {application.reviews.map((review: Review, index: number) => (
                                <AccordionItem value={`review-${index}`} key={index}>
                                    <AccordionTrigger className="p-4 bg-muted/50 rounded-md hover:no-underline">
                                        <div className="flex justify-between items-center w-full pr-4">
                                            <span className="font-semibold">Reviewer {index + 1}</span>
                                            <div className="flex items-center gap-2 text-lg font-bold">
                                                <span>{review.overallScore}/100</span>
                                            </div>
                                        </div>
                                    </AccordionTrigger>
                                    <AccordionContent className="p-4 border border-t-0 rounded-b-md">
                                        <h4 className="font-semibold mb-2">Qualitative Feedback:</h4>
                                        <p className="text-muted-foreground italic">"{review.feedback || 'No detailed feedback was provided.'}"</p>
                                    </AccordionContent>
                                </AccordionItem>
                            ))}
                        </Accordion>
                    </CardContent>
                </Card>
            )}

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
                    <Card>
                        <CardHeader>
                            <CardTitle>Your Application Status</CardTitle>
                        </CardHeader>
                        <CardContent className="text-center space-y-4">
                            {application?.status ? (
                                <Badge variant={application.status === 'hired' || application.status === 'completed' ? 'default' : 'secondary'} className="text-lg py-2 px-4 capitalize">
                                    {application.status.replace('-', ' ')}
                                </Badge>
                            ) : (
                                 <AlertTriangle className="mx-auto h-8 w-8 text-yellow-500" />
                            )}
                        </CardContent>
                    </Card>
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
                                 <p className="font-medium text-lg">${budget.from} - ${budget.to}/hr</p>
                             ) : (
                                 <p className="font-medium text-lg">${budget.fixedPrice} (Fixed Price)</p>
                             )}
                        </CardContent>
                    </Card>
                </div>
            </div>
        </div>
    );
}
