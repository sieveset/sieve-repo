
'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Eye, FileText, Briefcase, DollarSign, ArrowRight, Loader2, Star, CheckCircle, Award } from "lucide-react";
import { auth, db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, getDoc, limit } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { fetchReviewerStats } from './stats-service';
import { formatDistanceToNow } from 'date-fns';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface Stat {
  title: string;
  value: string;
  icon: React.ElementType;
}

interface ReviewAssignment {
    id: string;
    jobTitle: string;
    deadline: string;
    status: 'Pending' | 'In Progress' | 'Completed';
    jobId: string;
}

export default function ReviewerDashboardPage() {
  const [stats, setStats] = React.useState<Stat[]>([
    { title: "Reviews Completed", value: "0", icon: CheckCircle },
    { title: "Pending Reviews", value: "0", icon: Briefcase },
    { title: "Total Earned", value: "$0", icon: DollarSign },
    { title: "PRIME Earned", value: "0", icon: Award },
  ]);
  const [assignments, setAssignments] = React.useState<ReviewAssignment[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);
  const router = useRouter();

     React.useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, currentUser => {
            setUser(currentUser);
            if (!currentUser) setLoading(false);
        });
        return () => unsubscribeAuth();
    }, []);

    React.useEffect(() => {
        if (!user) return;
        setLoading(true);

        const assignmentsQuery = query(collection(db, 'reviewAssignments'), where('reviewerId', '==', user.uid), limit(5));
        
        const unsubscribe = onSnapshot(assignmentsQuery, async (snapshot) => {
            const fetchedAssignments = await Promise.all(snapshot.docs.map(async (docSnap) => {
                const data = docSnap.data();
                // Refused once the job is no longer open: only its Client and admins can read it then.
                const jobDoc = await getDoc(doc(db, 'jobs', data.jobId)).catch(() => null);

                return {
                    id: docSnap.id,
                    jobTitle: jobDoc?.data()?.title || 'Job unavailable',
                    deadline: data.deadline ? formatDistanceToNow(data.deadline.toDate(), { addSuffix: true }) : '48 hours from assignment',
                    status: data.status,
                    jobId: data.jobId,
                } as ReviewAssignment;
            }));
            setAssignments(fetchedAssignments);
            
            // Fetch stats efficiently
            const { completed, pending } = await fetchReviewerStats(user.uid);

             setStats(prev => [
                { ...prev[0], value: completed.toString() },
                { ...prev[1], value: pending.toString() },
                { ...prev[2], value: `$${(completed * 20).toFixed(2)}` }, // Placeholder for earnings
                { ...prev[3], value: `${(completed * 0.005).toFixed(5)}` },
            ]);
            
            setLoading(false);
        }, (error) => {
            console.error('Error fetching assignments:', error);
            setLoading(false);
        });

        return () => unsubscribe();

    }, [user]);

    return (
        <div className="space-y-8">
             <div>
                <h1 className="text-3xl font-bold font-headline">Reviewer Dashboard</h1>
                <p className="text-muted-foreground">Welcome back! Here are your active review assignments.</p>
            </div>
            
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                {stats.map((stat, index) => (
                <Card key={index}>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">{stat.title}</CardTitle>
                    <stat.icon className="h-4 w-4 text-primary" />
                    </CardHeader>
                    <CardContent>
                    {loading ? <Loader2 className="h-6 w-6 animate-spin"/> : <div className="text-2xl font-bold">{stat.value}</div>}
                    </CardContent>
                </Card>
                ))}
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Active Review Assignments</CardTitle>
                    <CardDescription>These are the jobs you are currently assigned to review.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                            <TableHead>Job Title</TableHead>
                            <TableHead>Deadline</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Action</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {loading ? (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                            ) : assignments.length > 0 ? assignments.map((assignment) => (
                            <TableRow key={assignment.id}>
                                <TableCell className="font-medium">{assignment.jobTitle}</TableCell>
                                <TableCell>{assignment.deadline}</TableCell>
                                <TableCell>
                                    <Badge 
                                        variant={assignment.status === 'Completed' ? 'default' : 'secondary'} 
                                        className={cn({
                                            "bg-green-100 text-green-800 border-green-200 hover:bg-green-100": assignment.status === 'Completed'
                                        })}
                                    >
                                        {assignment.status}
                                    </Badge>
                                </TableCell>
                                <TableCell className="text-right">
                                    <Button variant={assignment.status === 'Completed' ? 'default' : 'destructive'} size="sm" asChild>
                                        <Link href={`/reviewer/jobs/${assignment.jobId}/review-assignments`}>
                                            {assignment.status === 'Completed' ? 'View Review' : 'Start Review'} <ArrowRight className="ml-2 h-4 w-4"/>
                                        </Link>
                                    </Button>
                                </TableCell>
                            </TableRow>
                            )) : (
                                <TableRow><TableCell colSpan={4} className="h-24 text-center">No active review assignments.</TableCell></TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    )
}
