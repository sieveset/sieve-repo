
'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, Clock, Loader2, Hourglass, CheckCircle2, ArrowRight } from "lucide-react";
import Link from "next/link";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, getDoc, doc } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { cn } from '@/lib/utils';

interface ReviewAssignment {
    id: string;
    jobId: string;
    jobTitle: string;
    status: 'Pending' | 'In Progress' | 'Completed';
    deadline: string;
}

const StatCard = ({ title, value, icon: Icon }: { title: string, value: number, icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-5 w-5 text-accent" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);

export default function ManageJobsPage() {
    const [assignments, setAssignments] = useState<ReviewAssignment[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<User | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [activeTab, setActiveTab] = useState('in-progress');
    const jobsPerPage = 10;

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
            } else {
                setUser(null);
                setLoading(false);
            }
        });
        return () => unsubscribeAuth();
    }, []);

    useEffect(() => {
        if (!user) return;
        
        setLoading(true);
        const assignmentsQuery = query(collection(db, 'reviewAssignments'), where('reviewerId', '==', user.uid));

        const unsubscribeSnapshot = onSnapshot(assignmentsQuery, async (snapshot) => {
            const assignmentsData = await Promise.all(snapshot.docs.map(async (assignmentDoc) => {
                const data = assignmentDoc.data();
                let jobTitle = 'Job unavailable';

                if (data.jobId) {
                    // Refused once the job is no longer open: only its Client and admins can read it then.
                    const jobDoc = await getDoc(doc(db, 'jobs', data.jobId)).catch(() => null);
                    if (jobDoc?.exists()) jobTitle = jobDoc.data().title;
                }

                return {
                    id: assignmentDoc.id,
                    jobId: data.jobId,
                    jobTitle,
                    status: data.status,
                    deadline: data.deadline ? formatDistanceToNow(data.deadline.toDate(), { addSuffix: true }) : '48 hours from assignment'
                } as ReviewAssignment;
            }));
            setAssignments(assignmentsData);
            setLoading(false);
        }, (error) => {
            console.error('Error fetching assignments:', error);
            setLoading(false);
        });

        return () => unsubscribeSnapshot();
    }, [user]);

    const filterAssignmentsByStatus = (statuses: ReviewAssignment['status'][]) => {
        return assignments.filter(app => statuses.includes(app.status));
    };

    const inProgressAssignments = filterAssignmentsByStatus(['Pending', 'In Progress']);
    const completedAssignments = filterAssignmentsByStatus(['Completed']);

    // Get current data based on active tab
    const getCurrentData = () => {
        switch (activeTab) {
            case 'in-progress': return inProgressAssignments;
            case 'completed': return completedAssignments;
            default: return inProgressAssignments;
        }
    };

    const currentData = getCurrentData();
    const totalPages = Math.ceil(currentData.length / jobsPerPage);
    const startIndex = (currentPage - 1) * jobsPerPage;
    const endIndex = startIndex + jobsPerPage;
    const paginatedData = currentData.slice(startIndex, endIndex);

    // Reset to page 1 when tab changes
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab]);

    const renderTable = (data: ReviewAssignment[], emptyMessage: string) => (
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
                ) : data.length > 0 ? data.map((assignment) => (
                    <TableRow key={assignment.id}>
                        <TableCell className="font-medium">{assignment.jobTitle}</TableCell>
                        <TableCell>{assignment.deadline}</TableCell>
                        <TableCell><Badge 
                            variant={assignment.status === 'Completed' ? 'default' : 'secondary'} 
                            className={cn("capitalize", {
                                "bg-green-600 hover:bg-green-700": assignment.status === 'Completed'
                            })}
                        >
                            {assignment.status}
                        </Badge></TableCell>
                        <TableCell className="text-right">
                           <Button variant="outline" size="sm" asChild>
                                <Link href={`/reviewer/jobs/${assignment.jobId}/review-assignments`}>
                                    {assignment.status === 'Completed' ? 'View Review' : 'Start Review'} <ArrowRight className="ml-2 h-3 w-3" />
                                </Link>
                            </Button>
                        </TableCell>
                    </TableRow>
                )) : (
                    <TableRow><TableCell colSpan={4} className="h-24 text-center">{emptyMessage}</TableCell></TableRow>
                )}
            </TableBody>
        </Table>
    );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Manage Review Jobs</h1>
        <p className="text-muted-foreground">Track the status of all your review assignments.</p>
      </div>

       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <StatCard title="Reviews in Progress" value={inProgressAssignments.length} icon={Hourglass} />
            <StatCard title="Completed Reviews" value={completedAssignments.length} icon={CheckCircle2} />
       </div>

      <Tabs defaultValue="in-progress" onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="in-progress"><Clock className="mr-2 h-4 w-4"/>In Progress</TabsTrigger>
          <TabsTrigger value="completed"><CheckCircle className="mr-2 h-4 w-4"/>Completed</TabsTrigger>
        </TabsList>
        <Card>
            <TabsContent value="in-progress" className="mt-0">
                    <CardHeader>
                        <CardTitle>In Progress</CardTitle>
                        <CardDescription>Jobs you are currently assigned to review.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {renderTable(paginatedData, "You have no assignments in progress.")}
                    </CardContent>
            </TabsContent>
            <TabsContent value="completed" className="mt-0">
                <CardHeader>
                    <CardTitle>Completed Reviews</CardTitle>
                    <CardDescription>A history of all the jobs you have successfully reviewed.</CardDescription>
                </CardHeader>
                <CardContent>
                    {renderTable(paginatedData, "You have not completed any reviews yet.")}
                </CardContent>
            </TabsContent>
        </Card>
        {currentData.length > jobsPerPage && (
            <div className="mt-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                      className={currentPage === 1 ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                  {[...Array(totalPages)].map((_, i) => (
                    <PaginationItem key={i}>
                      <PaginationLink 
                        onClick={() => setCurrentPage(i + 1)} 
                        isActive={currentPage === i + 1}
                        className="cursor-pointer"
                      >
                        {i + 1}
                      </PaginationLink>
                    </PaginationItem>
                  ))}
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                      className={currentPage === totalPages ? 'pointer-events-none opacity-50' : 'cursor-pointer'}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
        )}
      </Tabs>
    </div>
  );
}
