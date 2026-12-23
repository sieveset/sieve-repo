'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Briefcase, DollarSign, PlusCircle, ArrowRight, Loader2, Wallet } from "lucide-react";
import Link from "next/link";
import { auth, db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, orderBy, limit, getDocs, doc } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';

interface Job {
    id: string;
    title: string;
    status: 'open' | 'under-review' | 'closed' | 'draft';
}

interface Stats {
  walletBalance: number;
  activeJobs: number;
  totalSpending: number;
}

export default function ClientDashboardPage() {
  const [recentJobs, setRecentJobs] = useState<Job[]>([]);
  const [stats, setStats] = useState<Stats>({ walletBalance: 0, activeJobs: 0, totalSpending: 0 });
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (!currentUser) {
            setLoading(false);
        }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    
    // Set up real-time listener for user data (wallet balance)
    const userDocRef = doc(db, 'users', user.uid);
    const unsubscribeUser = onSnapshot(userDocRef, (doc) => {
        if (doc.exists()) {
            const userData = doc.data();
            setStats(prevStats => ({...prevStats, walletBalance: userData.walletBalance || 0}));
        }
    }, (error) => console.error('Error in live query:', error));

    const jobsCollection = collection(db, 'jobs');
    const userJobsQuery = query(jobsCollection, where('clientId', '==', user.uid));
    
    // Fetch stats
    const fetchStats = async () => {
        const jobsSnapshot = await getDocs(userJobsQuery);
        const activeJobs = jobsSnapshot.docs.filter(doc => doc.data().status === 'open' || doc.data().status === 'under-review').length;
        
        const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', user.uid), where('type', 'in', ['payment', 'commitment_fee']));
        const transactionsSnapshot = await getDocs(transactionsQuery);
        let totalSpending = 0;
        transactionsSnapshot.forEach(doc => {
            totalSpending += Math.abs(doc.data().amount);
        });

        setStats(prevStats => ({ ...prevStats, activeJobs, totalSpending })); 
    };
    
    fetchStats().catch((error) => console.error('Error fetching stats:', error));

    // Fetch recent jobs
    const recentJobsQuery = query(userJobsQuery, orderBy('createdAt', 'desc'), limit(4));
    
    const unsubscribeJobs = onSnapshot(recentJobsQuery, (querySnapshot) => {
        setRecentJobs(querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Job));
        setLoading(false);
    }, (error) => {
        console.error("Error fetching recent jobs:", error);
        setLoading(false);
    });

    return () => {
        unsubscribeUser();
        unsubscribeJobs();
    };
  }, [user]);

  const getStatusBadge = (status: Job['status']) => {
    let text = status.charAt(0).toUpperCase() + status.slice(1);
    let variant: "default" | "secondary" | "destructive" = "secondary";
    
    switch (status) {
        case 'open':
            text = 'In Progress';
            variant = 'default';
            break;
        case 'under-review':
            text = 'Under Review';
            variant = 'default';
            break;
        case 'closed':
            text = 'Completed';
            variant = 'secondary';
            break;
        case 'draft':
            text = 'Draft';
            variant = 'destructive';
            break;
        default:
            break;
    }
    return <Badge variant={variant}>{text}</Badge>;
  }


  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
        <div>
            <h1 className="text-3xl font-bold font-headline">Client Dashboard</h1>
            <p className="text-muted-foreground">Welcome back! Here's an overview of your hiring activity.</p>
        </div>
        <Button asChild className="w-full md:w-auto">
            <Link href="/client/post-job">
                <PlusCircle className="mr-2 h-4 w-4" />
                Post a New Job
            </Link>
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Wallet Balance</CardTitle>
              <Wallet className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">${stats.walletBalance.toFixed(2)}</div>}
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
              <Briefcase className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{stats.activeJobs}</div>}
            </CardContent>
          </Card>
           <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Spending</CardTitle>
              <DollarSign className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
               {loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">${stats.totalSpending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>}
            </CardContent>
          </Card>
      </div>

      <div>
        <Card>
          <CardHeader>
            <CardTitle>Recent Job Postings</CardTitle>
            <CardDescription>Manage your active and recent job postings.</CardDescription>
          </CardHeader>
          <CardContent>
              <Table>
                  <TableHeader>
                      <TableRow>
                      <TableHead>Job Title</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                  </TableHeader>
                  <TableBody>
                      {loading ? (
                          <TableRow>
                              <TableCell colSpan={3} className="h-24 text-center">
                                  <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                              </TableCell>
                          </TableRow>
                      ) : recentJobs.length > 0 ? recentJobs.map((job) => (
                      <TableRow key={job.id}>
                          <TableCell className="font-medium">{job.title}</TableCell>
                          <TableCell>
                              {getStatusBadge(job.status)}
                          </TableCell>
                          <TableCell className="text-right">
                              <Button variant="outline" size="sm" asChild>
                                  <Link href={`/client/manage-jobs/${job.id}`}>
                                    <>View Job <ArrowRight className="ml-2 h-3 w-3" /></>
                                  </Link>
                              </Button>
                          </TableCell>
                      </TableRow>
                      )) : (
                         <TableRow>
                            <TableCell colSpan={3} className="text-center h-24">No recent jobs found.</TableCell>
                        </TableRow>
                      )}
                  </TableBody>
              </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}