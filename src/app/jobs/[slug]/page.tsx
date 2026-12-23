'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { collection, query, where, getDocs, limit } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, MapPin, Briefcase, DollarSign, Clock, ArrowLeft, FileText, Tag, CheckCircle } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { PublicPageLayout } from '@/components/layout/public-page-layout';
import { onAuthStateChanged } from 'firebase/auth';
import { Separator } from '@/components/ui/separator';

interface Job {
    id: string;
    title: string;
    companyName: string;
    location: string;
    type: string;
    tags: string[];
    posted: string;
    description: string;
    categories: { main: string, sub: string[] };
    scope: { size: string, duration: string, description: string };
    budget: { type: string, from?: string, to?: string, fixedPrice?: string };
}

export default function PublicJobPage() {
    const params = useParams();
    const router = useRouter();
    const slug = params.slug as string;
    const [job, setJob] = useState<Job | null>(null);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<any>(null);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, (u) => setUser(u));
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        async function fetchJob() {
            setLoading(true);
            try {
                const q = query(collection(db, 'jobs'), where('slug', '==', slug), where('status', '==', 'open'), limit(1));
                const querySnapshot = await getDocs(q);

                if (!querySnapshot.empty) {
                    const jobDoc = querySnapshot.docs[0];
                    const jobData = jobDoc.data();

                    setJob({
                        id: jobDoc.id,
                        title: jobData.title,
                        description: jobData.description,
                        companyName: 'Private Client',
                        location: jobData.budget?.location || 'Remote',
                        type: jobData.budget?.type === 'fixed' ? 'Fixed Price' : 'Hourly',
                        tags: jobData.skills || [],
                        posted: jobData.createdAt ? formatDistanceToNow(jobData.createdAt.toDate(), { addSuffix: true }) : 'N/A',
                        categories: jobData.categories || { main: '', sub: [] },
                        scope: jobData.scope || { size: '', duration: '', description: '' },
                        budget: jobData.budget
                    });
                } else {
                    setJob(null);
                }
            } catch (error) {
                console.error("Error fetching job:", error);
            } finally {
                setLoading(false);
            }
        }

        if (slug) {
            fetchJob();
        }
    }, [slug]);

    const handleApply = () => {
        if (user) {
            router.push(`/professional/apply?jobId=${job?.id}`);
        } else {
            router.push('/signup');
        }
    };

    if (loading) {
        return (
            <PublicPageLayout>
                <div className="flex justify-center items-center h-screen">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            </PublicPageLayout>
        );
    }

    if (!job) {
        return (
            <PublicPageLayout>
                <div className="container mx-auto py-24 text-center">
                    <h1 className="text-3xl font-bold">Job Not Found</h1>
                    <p className="text-muted-foreground mt-4">The job you are looking for does not exist or has been removed.</p>
                    <Button className="mt-8" onClick={() => router.push('/find-jobs')}>
                        Browse All Jobs
                    </Button>
                </div>
            </PublicPageLayout>
        );
    }

    return (
        <PublicPageLayout>
            <div className="py-16 md:py-24 px-4">
                <div className="container mx-auto max-w-4xl space-y-8">
                    <Button variant="ghost" className="mb-4" onClick={() => router.back()}>
                        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Jobs
                    </Button>

                    <div className="flex flex-col md:flex-row justify-between items-start gap-6">
                        <div className="space-y-4">
                            <h1 className="text-4xl font-bold font-headline">{job.title}</h1>
                            <div className="flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
                                <span className="flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {job.companyName}</span>
                                <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {job.location}</span>
                                <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" /> Posted {job.posted}</span>
                            </div>
                            <div className="flex flex-wrap gap-2">
                                {job.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                            </div>
                        </div>
                        <Button size="lg" onClick={handleApply} className="w-full md:w-auto">
                            Apply for this Position
                        </Button>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mt-8">
                        <div className="lg:col-span-2 space-y-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-xl">
                                        <FileText className="h-5 w-5 text-primary" />
                                        Job Description
                                    </CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground whitespace-pre-wrap leading-relaxed">
                                        {job.description}
                                    </p>
                                </CardContent>
                            </Card>

                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2 text-xl">
                                        <Tag className="h-5 w-5 text-primary" />
                                        Category & Skills
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div>
                                        <h3 className="font-semibold mb-2">Main Category</h3>
                                        <p className="text-muted-foreground">{job.categories.main}</p>
                                    </div>
                                    <div>
                                        <h3 className="font-semibold mb-2">Sub Categories</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {job.categories.sub.map(s => <Badge key={s} variant="outline">{s}</Badge>)}
                                        </div>
                                    </div>
                                    <Separator />
                                    <div>
                                        <h3 className="font-semibold mb-2">Required Skills</h3>
                                        <div className="flex flex-wrap gap-2">
                                            {job.tags.map(skill => <Badge key={skill}>{skill}</Badge>)}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>

                        <div className="space-y-8">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-xl">Job Overview</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="flex items-start gap-3">
                                        <DollarSign className="h-5 w-5 text-primary mt-0.5" />
                                        <div>
                                            <p className="font-semibold">Budget</p>
                                            <p className="text-muted-foreground">
                                                {job.budget.type === 'fixed'
                                                    ? `$${job.budget.fixedPrice} (Fixed Price)`
                                                    : `$${job.budget.from} - $${job.budget.to}/hr`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <Briefcase className="h-5 w-5 text-primary mt-0.5" />
                                        <div>
                                            <p className="font-semibold">Project Scope</p>
                                            <p className="text-muted-foreground">{job.scope.size}</p>
                                        </div>
                                    </div>
                                    <div className="flex items-start gap-3">
                                        <Clock className="h-5 w-5 text-primary mt-0.5" />
                                        <div>
                                            <p className="font-semibold">Duration</p>
                                            <p className="text-muted-foreground">{job.scope.duration}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>

                            <Card className="bg-primary/5 border-primary/20">
                                <CardContent className="p-6 text-center space-y-4">
                                    <CheckCircle className="h-12 w-12 text-primary mx-auto" />
                                    <h3 className="text-lg font-bold">Interested in this role?</h3>
                                    <p className="text-sm text-muted-foreground">
                                        Submit your application now and get vetted by our AI-powered system.
                                    </p>
                                    <Button onClick={handleApply} className="w-full">
                                        Apply Now
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </div>
            </div>
        </PublicPageLayout>
    );
}
