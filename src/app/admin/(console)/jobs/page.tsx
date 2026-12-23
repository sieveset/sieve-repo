'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Search, MoreHorizontal, Eye, Trash2, FolderKanban, Hourglass, UserCheck, CheckCircle2, Loader2, Briefcase } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { collection, onSnapshot, doc, getDoc, deleteDoc, query, where, getCountFromServer, writeBatch } from 'firebase/firestore';
import { TruncatedPagination } from '@/components/admin/truncated-pagination';
import { db, auth } from '@/lib/firebase';
import { useToast } from '@/hooks/use-toast';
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
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { storedDate, storedText } from '../stored-values';


interface Job {
    id: string;
    title: string;
    client: string;
    status: string;
    posted: string;
    proposals: number;
}

const StatCard = ({ title, value, icon: Icon }: { title: string, value: string, icon: React.ElementType }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className="h-5 w-5 text-primary" />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
        </CardContent>
    </Card>
);


export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 20;
  const { toast } = useToast();
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('newest');

  // Bulk Selection State
  const [selectedJobs, setSelectedJobs] = useState<string[]>([]);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);
  const [isBulkDeleteDialogOpen, setIsBulkDeleteDialogOpen] = useState(false);


  useEffect(() => {
    const jobsCollection = collection(db, 'jobs');
    const unsubscribe = onSnapshot(jobsCollection, async (snapshot) => {
      const jobsData = await Promise.all(snapshot.docs.map(async (jobDoc) => {
        const data = jobDoc.data();
        let clientName = 'N/A';
        if (data.clientId) {
            const userDoc = await getDoc(doc(db, 'users', data.clientId));
            if (userDoc.exists()) {
                const client = userDoc.data();
                clientName = storedText(client.companyDetails?.name, storedText(client.name, 'Private Client'));
            }
        }
        
        const proposalsQuery = query(
          collection(db, 'applications'), 
          where('jobId', '==', jobDoc.id),
          where('status', 'not-in', ['rejected', 'withdrawn'])
        );
        const proposalsSnapshot = await getCountFromServer(proposalsQuery);
        const proposalsCount = proposalsSnapshot.data().count;

        const postedAt = storedDate(data.createdAt);
        return {
          id: jobDoc.id,
          title: storedText(data.title, 'Untitled Job'),
          client: clientName,
          status: data.status,
          posted: postedAt ? format(postedAt, 'yyyy-MM-dd') : 'N/A',
          proposals: proposalsCount
        } as Job;
      }));
      setJobs(jobsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching jobs:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to fetch jobs." });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);


  const handleRemoveJob = async (jobId: string) => {
      try {
        await deleteDoc(doc(db, 'jobs', jobId));
        toast({
            title: "Job Removed",
            description: "The job posting has been successfully removed.",
        });
      } catch (error) {
        console.error("Error removing job:", error);
        toast({ variant: "destructive", title: "Error", description: "Failed to remove job." });
      }
  }

    const stats = {
      total: jobs.length,
      underReview: jobs.filter(j => j.status === 'under-review' || j.status === 'expanded-review' || j.status === 'shortlist-ready').length,
      open: jobs.filter(j => j.status === 'open').length,
      inProgress: jobs.filter(j => j.status === 'in-progress').length,
      completed: jobs.filter(j => j.status === 'closed' || j.status === 'completed').length,
      shortlisted: jobs.filter(j => j.status === 'shortlisted').length,
    };

  const filteredAndSortedJobs = useMemo(() => {
    let processedJobs = [...jobs];

    // Filtering logic
    processedJobs = processedJobs.filter(job => {
      const matchesSearch = searchTerm === '' ||
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.client.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesStatus = statusFilter === 'all' || job.status === statusFilter;

      return matchesSearch && matchesStatus;
    });

    // Sorting logic
    processedJobs.sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.posted).getTime() - new Date(b.posted).getTime();
        case 'proposals_desc':
          return b.proposals - a.proposals;
        case 'proposals_asc':
          return a.proposals - b.proposals;
        case 'newest':
        default:
          return new Date(b.posted).getTime() - new Date(a.posted).getTime();
      }
    });

    return processedJobs;
  }, [jobs, searchTerm, statusFilter, sortBy]);


  useEffect(() => {
      setCurrentPage(1);
  }, [searchTerm, statusFilter, sortBy]);

  const totalPages = Math.ceil(filteredAndSortedJobs.length / jobsPerPage);
  const startIndex = (currentPage - 1) * jobsPerPage;
  const endIndex = startIndex + jobsPerPage;
  const paginatedJobs = filteredAndSortedJobs.slice(startIndex, endIndex);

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
            text = status.charAt(0).toUpperCase() + status.slice(1);
            break;
    }
    return <Badge variant={variant} className={className}>{text}</Badge>;
}

    const toggleSelectJob = (jobId: string) => {
        setSelectedJobs(prev =>
            prev.includes(jobId)
                ? prev.filter(id => id !== jobId)
                : [...prev, jobId]
        );
    };

    const toggleSelectAll = () => {
        const pageJobIds = paginatedJobs.map(j => j.id);
        const allSelected = pageJobIds.every(id => selectedJobs.includes(id));

        if (allSelected) {
            setSelectedJobs(prev => prev.filter(id => !pageJobIds.includes(id)));
        } else {
            const newSelected = new Set([...selectedJobs, ...pageJobIds]);
            setSelectedJobs(Array.from(newSelected));
        }
    };

    const confirmBulkDelete = async () => {
        setIsBulkDeleting(true);
        try {
            const user = auth.currentUser;
            if (!user) {
                toast({ variant: "destructive", title: "Error", description: "Authentication error. Please log in again." });
                return;
            }

            const batch = writeBatch(db);
            selectedJobs.forEach(id => {
                batch.delete(doc(db, 'jobs', id));
            });
            await batch.commit();

            toast({ title: "Success", description: `${selectedJobs.length} jobs have been deleted.` });
            setSelectedJobs([]);
        } catch (error: any) {
            console.error("Error deleting jobs:", error);
            toast({ variant: "destructive", title: "Error", description: "Failed to delete jobs." });
        } finally {
            setIsBulkDeleting(false);
            setIsBulkDeleteDialogOpen(false);
        }
    };


  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Job Management</h1>
        <p className="text-muted-foreground">Oversee all job postings on the platform.</p>
      </div>

       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <StatCard title="All Jobs" value={stats.total.toString()} icon={FolderKanban} />
            <StatCard title="Open" value={stats.open.toString()} icon={Hourglass} />
            <StatCard title="In Progress" value={stats.inProgress.toString()} icon={Briefcase} />
            <StatCard title="Under Review" value={stats.underReview.toString()} icon={UserCheck} />
            <StatCard title="Shortlisted" value={stats.shortlisted.toString()} icon={UserCheck} />
            <StatCard title="Completed" value={stats.completed.toString()} icon={CheckCircle2} />
       </div>

      <Card>
        <CardHeader>
           {selectedJobs.length > 0 ? (
               <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                   <div className="flex items-center gap-2">
                       <span className="font-medium text-sm pl-2">{selectedJobs.length} jobs selected</span>
                   </div>
                   <div className="flex items-center gap-2">
                       <Button variant="ghost" size="sm" onClick={() => setSelectedJobs([])}>Cancel</Button>
                       <Button variant="destructive" size="sm" onClick={() => setIsBulkDeleteDialogOpen(true)}>
                           <Trash2 className="h-4 w-4 mr-2" />
                           Delete Selected
                       </Button>
                   </div>
               </div>
           ) : (
           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="lg:col-span-2 relative">
                     <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by title, client..." 
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Statuses</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="under-review">Under Review</SelectItem>
                        <SelectItem value="expanded-review">Expanded Review</SelectItem>
                        <SelectItem value="shortlist-ready">Shortlist Ready</SelectItem>
                        <SelectItem value="shortlisted">Shortlisted</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                    </SelectContent>
                </Select>
                 <Select value={sortBy} onValueChange={setSortBy}>
                    <SelectTrigger>
                        <SelectValue placeholder="Sort by" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="newest">Newest</SelectItem>
                        <SelectItem value="oldest">Oldest</SelectItem>
                        <SelectItem value="proposals_desc">Proposals (High-Low)</SelectItem>
                         <SelectItem value="proposals_asc">Proposals (Low-High)</SelectItem>
                    </SelectContent>
                </Select>
            </div>
            )}
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                    <Checkbox
                        checked={paginatedJobs.length > 0 && paginatedJobs.every(j => selectedJobs.includes(j.id))}
                        onCheckedChange={toggleSelectAll}
                        aria-label="Select all"
                    />
                </TableHead>
                <TableHead>Job Title</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Proposals</TableHead>
                <TableHead>Date Posted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                 <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                      <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                    </TableCell>
                  </TableRow>
              ) : paginatedJobs.length > 0 ? (
                paginatedJobs.map((job) => (
                    <TableRow key={job.id} onClick={() => router.push(`/admin/jobs/${job.id}`)} className="cursor-pointer">
                      <TableCell onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                            checked={selectedJobs.includes(job.id)}
                            onCheckedChange={() => toggleSelectJob(job.id)}
                            aria-label={`Select ${job.title}`}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{job.title}</TableCell>
                      <TableCell>{job.client}</TableCell>
                      <TableCell>{job.proposals}</TableCell>
                      <TableCell>{job.posted}</TableCell>
                      <TableCell>
                        {getStatusBadge(job.status)}
                      </TableCell>
                      <TableCell className="text-right" onClick={(e) => e.stopPropagation()}>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem asChild>
                                  <Link href={`/admin/jobs/${job.id}`}>
                                      <Eye className="mr-2 h-4 w-4" />View Job
                                  </Link>
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <AlertDialog>
                                  <AlertDialogTrigger asChild>
                                    <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()}>
                                        <Trash2 className="mr-2 h-4 w-4" />Remove Job
                                    </DropdownMenuItem>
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
                                        <AlertDialogAction onClick={() => handleRemoveJob(job.id)} className="bg-destructive hover:bg-destructive/90">
                                          Yes, remove job
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                               </AlertDialog>
                            </DropdownMenuContent>
                          </DropdownMenu>
                      </TableCell>
                    </TableRow>
                ))
              ) : (
                 <TableRow>
                    <TableCell colSpan={7} className="h-24 text-center">
                        No jobs found for the selected filters.
                    </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          {totalPages > 1 && (
            <div className="mt-4">
              <TruncatedPagination
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
              />
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={isBulkDeleteDialogOpen} onOpenChange={setIsBulkDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {selectedJobs.length} Jobs?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. This will permanently delete the selected jobs and all associated data.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isBulkDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); confirmBulkDelete(); }} disabled={isBulkDeleting} className="bg-destructive hover:bg-destructive/90">
              {isBulkDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Yes, Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
