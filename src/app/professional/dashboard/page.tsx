
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Eye, FileText, Briefcase, DollarSign, ArrowRight, Loader2, Users, Wallet } from "lucide-react";
import Link from "next/link";
import { auth, db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy, limit, getCountFromServer, getDocs, doc, getDoc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';


interface Job {
    id: string;
    title: string;
    candidateCount: number;
    status: 'open' | 'under-review' | 'closed' | 'draft';
}

interface Application {
    id: string;
    jobId: string;
    jobTitle: string;
    companyName: string;
    status: 'under-review' | 'hired' | 'rejected' | 'completed' | 'withdrawn';
}

interface RecommendedJob {
    id: string;
    title: string;
    companyName: string;
    budget: { type: string, from?: string, to?: string, fixedPrice?: string };
}

export default function ProfessionalDashboardPage() {
  const [stats, setStats] = useState({
    profileViews: 0,
    jobsApplied: 0,
    activeContracts: 0,
    availableCredits: 0
  });
  const [recentApplications, setRecentApplications] = useState<Application[]>([]);
  const [recommendedJobs, setRecommendedJobs] = useState<RecommendedJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [profileCompletion, setProfileCompletion] = useState(0);
  const router = useRouter();

  useEffect(() => {
    const user = auth.currentUser;
    if (user) {
        setLoading(true);

        const userDocRef = doc(db, 'users', user.uid);
        const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                const userData = doc.data();
                let completion = 0;
                const fields = [
                    userData.name,
                    userData.profession,
                    userData.experienceLevel,
                    userData.skills?.length > 0,
                    userData.bio,
                    userData.personalDetails?.photoUrl,
                    userData.cv,
                    userData.portfolio?.length > 0
                ];
                const completedFields = fields.filter(Boolean).length;
                completion = Math.round((completedFields / fields.length) * 100);
                setProfileCompletion(completion);
            }
        }, (error) => console.error('Error in live query:', error));
        
        const fetchStats = async () => {
            const allAppsQuery = query(collection(db, 'applications'), where('userId', '==', user.uid));
            const hiredAppsQuery = query(collection(db, 'applications'), where('userId', '==', user.uid), where('status', '==', 'hired'));
            const profileViewsQuery = query(collection(db, 'applications'), where('userId', '==', user.uid), where('status', 'in', ['shortlisted', 'hired', 'under-review']));
            
            const [allAppsSnapshot, hiredAppsSnapshot, profileViewsSnapshot] = await Promise.all([
                getCountFromServer(allAppsQuery),
                getCountFromServer(hiredAppsQuery),
                getCountFromServer(profileViewsQuery)
            ]);

            const jobsApplied = allAppsSnapshot.data().count;
            const activeContracts = hiredAppsSnapshot.data().count;
            const profileViews = profileViewsSnapshot.data().count;
            const availableCredits = 5 + (jobsApplied * 0.1);

            setStats({ profileViews, jobsApplied, activeContracts, availableCredits });
        };
        fetchStats().catch((error) => console.error('Error fetching stats:', error));

        const appsQuery = query(
            collection(db, 'applications'),
            where('userId', '==', user.uid),
            orderBy('appliedAt', 'desc'),
            limit(5)
        );

        const unsubscribeApps = onSnapshot(appsQuery, async (snapshot) => {
            const appsData = await Promise.all(snapshot.docs.map(async (appDoc) => {
                const appData = appDoc.data();
                let jobTitle = 'Job unavailable';

                if (appData.jobId) {
                    // Refused once the job is no longer open: only its Client and admins can read it then.
                    const jobDoc = await getDoc(doc(db, 'jobs', appData.jobId)).catch(() => null);
                    if (jobDoc?.exists()) jobTitle = jobDoc.data().title;
                }
                return {
                    id: appDoc.id,
                    jobId: appData.jobId,
                    jobTitle,
                    companyName: 'Private Client',
                    status: appData.status
                } as Application;
            }));
            setRecentApplications(appsData);
        }, (error) => console.error('Error fetching applications:', error));

        const fetchJobs = async () => {
             const jobsCollection = collection(db, 'jobs');
             const q = query(jobsCollection, where('status', '==', 'open'), limit(3));
             const jobsSnapshot = await getDocs(q);
             const jobsData = jobsSnapshot.docs.map((jobDoc) => {
                 const jobData = jobDoc.data();
                 return {
                    id: jobDoc.id,
                    title: jobData.title,
                    companyName: 'Private Client',
                    budget: jobData.budget
                 } as RecommendedJob;
             });
             setRecommendedJobs(jobsData);
        };

        fetchJobs()
            .catch((error) => console.error('Error fetching jobs:', error))
            .finally(() => setLoading(false));
        
        return () => {
            unsubscribeUser();
            unsubscribeApps();
        };

    } else {
        setLoading(false);
    }
  }, []);

  const getStatusBadge = (status: Application['status']) => {
    let text: string;
    let variant: "default" | "secondary" | "destructive" = "secondary";
    let className = "";
    
    switch (status) {
        case 'hired':
            text = 'Hired';
            variant = 'default';
            className = "bg-primary hover:bg-primary/90";
            break;
        case 'completed':
            text = 'Completed';
            variant = 'default';
            className = 'bg-green-600 hover:bg-green-700';
            break;
        case 'rejected':
        case 'withdrawn':
            variant = 'destructive';
            text = status.charAt(0).toUpperCase() + status.slice(1);
            break;
        case 'under-review':
        case 'under-review':
            text = 'Under Review';
            variant = 'default';
            break;
        default:
            text = (status as string).replace('-', ' ');
            text = text.charAt(0).toUpperCase() + text.slice(1);
            break;
    }
    return <Badge variant={variant} className={cn("capitalize", className)}>{text}</Badge>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Candidate Dashboard</h1>
        <p className="text-muted-foreground">Welcome back! Here's a summary of your activity.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Profile Views</CardTitle><Eye className="h-4 w-4 text-primary" /></CardHeader><CardContent>{loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{stats.profileViews}</div>}</CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Jobs Applied</CardTitle><FileText className="h-4 w-4 text-primary" /></CardHeader><CardContent>{loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{stats.jobsApplied}</div>}</CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Active Contracts</CardTitle><Briefcase className="h-4 w-4 text-primary" /></CardHeader><CardContent>{loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{stats.activeContracts}</div>}</CardContent></Card>
          <Card><CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2"><CardTitle className="text-sm font-medium">Available Credits</CardTitle><DollarSign className="h-4 w-4 text-primary" /></CardHeader><CardContent>{loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">${stats.availableCredits.toFixed(2)}</div>}</CardContent></Card>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardTitle>Recent Applications</CardTitle>
              <CardDescription>Track the status of your recent job applications.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                        <TableHead>Job Title</TableHead>
                        <TableHead>Company</TableHead>
                        <TableHead className="text-right">Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading ? (
                             <TableRow><TableCell colSpan={3} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                        ) : recentApplications.length > 0 ? recentApplications.map((app) => (
                        <TableRow key={app.id} onClick={() => router.push(`/professional/jobs/${app.jobId}`)} className="cursor-pointer">
                            <TableCell className="font-medium">{app.jobTitle}</TableCell>
                            <TableCell>{app.companyName}</TableCell>
                            <TableCell className="text-right">
                                {getStatusBadge(app.status)}
                            </TableCell>
                        </TableRow>
                        )) : (
                             <TableRow><TableCell colSpan={3} className="h-24 text-center">No applications found.</TableCell></TableRow>
                        )}
                    </TableBody>
                </Table>
            </CardContent>
          </Card>
        </div>
        
        <div className="space-y-8">
          <Card>
            <CardHeader>
              <CardTitle>Profile Completion</CardTitle>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <div className="flex justify-center items-center h-24"><Loader2 className="h-8 w-8 animate-spin" /></div>
                ) : (
                    <>
                        <div className="flex items-center gap-4">
                            <Progress value={profileCompletion} className="h-2" />
                            <span className="text-sm font-bold">{profileCompletion}%</span>
                        </div>
                        <p className="text-xs text-muted-foreground mt-2">Complete your profile to increase your visibility to clients.</p>
                        <Button variant="secondary" size="sm" className="mt-4 w-full" asChild>
                            <Link href="/professional/profile">Update Profile</Link>
                        </Button>
                    </>
                )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recommended Jobs</CardTitle>
               <CardDescription>Opportunities matching your skills.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
               {loading ? (
                     <div className="flex justify-center items-center h-24"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></div>
                ) : recommendedJobs.length > 0 ? recommendedJobs.map((job) => (
                    <div key={job.id} className="flex justify-between items-start">
                        <div>
                            <Link href={`/professional/jobs/${job.id}`} className="font-semibold hover:underline">{job.title}</Link>
                            <p className="text-sm text-muted-foreground">{job.companyName}</p>
                        </div>
                        <Badge variant="outline">{job.budget.type === 'fixed' ? 'Fixed' : 'Hourly'}</Badge>
                    </div>
                )) : (
                    <p className="text-sm text-muted-foreground text-center">No recommended jobs.</p>
                )}
               <Button variant="outline" className="w-full mt-2" asChild>
                  <Link href="/professional/find-jobs">
                    <>View All Jobs <ArrowRight className="ml-2 h-4 w-4" /></>
                  </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

    