

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Eye, Loader2, FolderKanban, Hourglass, UserCheck, CheckCircle2, PlusCircle, Edit, Briefcase } from "lucide-react";
import Link from "next/link";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { cn } from '@/lib/utils';

interface Job {
    id: string;
    title: string;
    status: 'open' | 'under-review' | 'closed' | 'draft' | 'completed' | 'shortlisted' | 'expanded-review' | 'shortlist-ready' | 'in-progress';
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
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'open' | 'under-review' | 'closed' | 'draft' | 'completed' | 'shortlisted' | 'expanded-review' | 'shortlist-ready' | 'in-progress'>('all');
    const [user, setUser] = useState<User | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const jobsPerPage = 10;

    useEffect(() => {
        const unsubscribeAuth = onAuthStateChanged(auth, currentUser => {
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
        const jobsCollection = collection(db, 'jobs');
        const q = query(jobsCollection, where('clientId', '==', user.uid));
        
        const unsubscribeSnapshot = onSnapshot(q, (querySnapshot) => {
            setJobs(querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }) as Job));
            setLoading(false);
        }, (error) => {
            console.error("Error fetching jobs:", error);
            setLoading(false);
        });

        return () => unsubscribeSnapshot();
    }, [user]);

    const jobsOpen = jobs.filter(job => job.status === 'open').length;
    const jobsInProgress = jobs.filter(job => job.status === 'in-progress').length;
    const jobsUnderReview = jobs.filter(job => job.status === 'under-review' || job.status === 'expanded-review' || job.status === 'shortlist-ready').length;
    const shortlistedJobs = jobs.filter(job => job.status === 'shortlisted').length;
    const completedJobs = jobs.filter(job => job.status === 'completed' || job.status === 'closed').length;
    const draftJobs = jobs.filter(job => job.status === 'draft').length;
    const allJobsCount = jobs.length;

    const filteredJobs = jobs.filter(job => {
        if (filter === 'all') return true;
        if (filter === 'completed') return job.status === 'completed' || job.status === 'closed';
        if (filter === 'under-review') return job.status === 'under-review' || job.status === 'expanded-review' || job.status === 'shortlist-ready';
        return job.status === filter;
    });

    // Pagination logic
    const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);
    const startIndex = (currentPage - 1) * jobsPerPage;
    const endIndex = startIndex + jobsPerPage;
    const paginatedJobs = filteredJobs.slice(startIndex, endIndex);

    // Reset to page 1 when filter changes
    useEffect(() => {
        setCurrentPage(1);
    }, [filter]);

    const getStatusBadge = (status: Job['status']) => {
        let text: string;
        let variant: "default" | "secondary" | "destructive" = "secondary";
        let className = "";
        
        switch (status) {
            case 'open':
                text = 'Open';
                variant = 'default';
                break;
            case 'in-progress':
                text = 'In Progress';
                variant = 'default';
                className = 'bg-primary hover:bg-primary/90 text-white';
                break;
            case 'under-review':
                text = 'Under Review';
                variant = 'default';
                break;
            case 'expanded-review':
                text = 'Expanded Review';
                variant = 'default';
                className = 'bg-yellow-500 hover:bg-yellow-600 text-white';
                break;
            case 'shortlist-ready':
                text = 'Shortlist Ready';
                variant = 'default';
                className = 'bg-primary hover:bg-primary/90 text-white';
                break;
            case 'shortlisted':
                text = 'Shortlisted';
                variant = 'default';
                className = 'bg-purple-600 hover:bg-purple-700 text-white';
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
                text = (status as string).charAt(0).toUpperCase() + (status as string).slice(1);
                break;
        }
        return <Badge variant={variant} className={className}>{text}</Badge>;
    }


  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row justify-between md:items-start gap-4">
        <div>
            <h1 className="text-3xl font-bold font-headline">Manage Jobs</h1>
            <p className="text-muted-foreground">Oversee your job postings, from active listings to completed hires.</p>
        </div>
        <Button asChild className="w-full md:w-auto">
          <Link href="/client/post-job">
            <PlusCircle className="mr-2 h-4 w-4"/>
            Post a New Job
          </Link>
        </Button>
      </div>

       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard title="All Jobs" value={allJobsCount} icon={FolderKanban} />
            <StatCard title="Open" value={jobsOpen} icon={Hourglass} />
            <StatCard title="In Progress" value={jobsInProgress} icon={Briefcase} />
            <StatCard title="Under Review" value={jobsUnderReview} icon={UserCheck} />
            <StatCard title="Shortlisted" value={shortlistedJobs} icon={UserCheck} />
            <StatCard title="Completed" value={completedJobs} icon={CheckCircle2} />
       </div>

      <Card>
        <CardHeader>
          <CardTitle>Job Postings</CardTitle>
           <CardDescription>A list of all your job postings. Use the filters to view specific categories.</CardDescription>
        </CardHeader>
        <CardContent>
            <div className="flex items-center gap-2 mb-4 flex-wrap">
                <Button variant={filter === 'all' ? 'default' : 'outline'} onClick={() => setFilter('all')}>All ({allJobsCount})</Button>
                <Button variant={filter === 'open' ? 'default' : 'outline'} onClick={() => setFilter('open')}>Open ({jobsOpen})</Button>
                <Button variant={filter === 'in-progress' ? 'default' : 'outline'} onClick={() => setFilter('in-progress')}>In Progress ({jobsInProgress})</Button>
                <Button variant={filter === 'under-review' ? 'default' : 'outline'} onClick={() => setFilter('under-review')}>Under Review ({jobsUnderReview})</Button>
                <Button variant={filter === 'shortlisted' ? 'default' : 'outline'} onClick={() => setFilter('shortlisted')}>Shortlisted ({shortlistedJobs})</Button>
                <Button variant={filter === 'completed' ? 'default' : 'outline'} onClick={() => setFilter('completed')}>Completed ({completedJobs})</Button>
                <Button variant={filter === 'draft' ? 'default' : 'outline'} onClick={() => setFilter('draft')}>Drafts ({draftJobs})</Button>
            </div>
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
                 <TableRow><TableCell colSpan={3} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
              ) : paginatedJobs.length > 0 ? paginatedJobs.map((job) => (
                <TableRow key={job.id}>
                  <TableCell className="font-medium">{job.title}</TableCell>
                  <TableCell>
                     {getStatusBadge(job.status)}
                  </TableCell>
                  <TableCell className="text-right space-x-2">
                    <Button variant="outline" size="sm" asChild><Link href={`/client/manage-jobs/${job.id}`}><Eye className="mr-2 h-3 w-3" /> View Job</Link></Button>
                    {job.status === 'draft' && (
                        <Button variant="outline" size="sm" asChild>
                            <Link href={`/client/post-job/${job.id}/edit`}>
                                <Edit className="mr-2 h-3 w-3" /> Edit
                            </Link>
                        </Button>
                    )}
                  </TableCell>
                </TableRow>
              )) : (
                <TableRow>
                    <TableCell colSpan={3} className="text-center h-24">No jobs found for this category.</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {filteredJobs.length > jobsPerPage && (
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
        </CardContent>
      </Card>
    </div>
  );
}
