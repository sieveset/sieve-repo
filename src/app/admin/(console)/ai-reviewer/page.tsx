
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, CheckCircle2, Bot, FolderKanban, Search } from "lucide-react";
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { format } from 'date-fns';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TruncatedPagination } from '@/components/admin/truncated-pagination';
import { aiVettingLabel, type AiVettingLabel } from './vetting-status';

interface Job {
    id: string;
    title: string;
    status: string;
    posted: string;
    aiVettingStatus: AiVettingLabel;
}

export default function AiReviewerPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [aiStatusFilter, setAiStatusFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 20;

  useEffect(() => {
    const jobsWithApplicantsQuery = query(
      collection(db, 'jobs'), 
      where('status', 'in', ['open', 'under-review', 'closed', 'completed'])
    );
    
    const unsubscribe = onSnapshot(jobsWithApplicantsQuery, (snapshot) => {
      const jobsData = snapshot.docs.map((jobDoc) => {
        const data = jobDoc.data();
        return {
          id: jobDoc.id,
          title: data.title,
          status: data.status,
          posted: data.createdAt ? format(data.createdAt.toDate(), 'yyyy-MM-dd') : 'N/A',
          aiVettingStatus: aiVettingLabel(data.aiVettingStatus),
        } as Job;
      });
      setJobs(jobsData);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching jobs for AI Reviewer:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);
  
  const stats = {
      totalJobs: jobs.length,
      completedReviews: jobs.filter(j => j.aiVettingStatus === 'Completed').length,
  };
  
  const handleRowClick = (jobId: string) => {
    router.push(`/admin/ai-reviewer/${jobId}`);
  };
  
  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
        const matchesSearch = job.title.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === 'all' || job.status === statusFilter;
        const matchesAiStatus = aiStatusFilter === 'all' || job.aiVettingStatus === aiStatusFilter;
        return matchesSearch && matchesStatus && matchesAiStatus;
    });
  }, [jobs, searchTerm, statusFilter, aiStatusFilter]);

  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);
  const paginatedJobs = filteredJobs.slice((currentPage - 1) * jobsPerPage, currentPage * jobsPerPage);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, aiStatusFilter]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">AI Reviewer</h1>
        <p className="text-muted-foreground">Past AI vetting results. New vetting is turned off.</p>
      </div>
      
       <div className="grid gap-6 md:grid-cols-2">
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">Total Jobs with Applicants</CardTitle>
                    <FolderKanban className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.totalJobs}</div>
                </CardContent>
            </Card>
            <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium">AI Reviews Completed</CardTitle>
                    <CheckCircle2 className="h-5 w-5 text-primary" />
                </CardHeader>
                <CardContent>
                    <div className="text-2xl font-bold">{stats.completedReviews}</div>
                </CardContent>
            </Card>
       </div>

      <Card>
        <CardHeader>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div className="lg:col-span-1 relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                    <Input 
                        placeholder="Search by job title..." 
                        className="pl-10"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by Job Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All Job Statuses</SelectItem>
                        <SelectItem value="open">Open</SelectItem>
                        <SelectItem value="under-review">Interviewing</SelectItem>
                        <SelectItem value="closed">Closed</SelectItem>
                    </SelectContent>
                </Select>
                 <Select value={aiStatusFilter} onValueChange={setAiStatusFilter}>
                    <SelectTrigger>
                        <SelectValue placeholder="Filter by AI Status" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">All AI Statuses</SelectItem>
                        <SelectItem value="Not run">Not run</SelectItem>
                        <SelectItem value="Completed">Completed</SelectItem>
                        <SelectItem value="Did not finish">Did not finish</SelectItem>
                    </SelectContent>
                </Select>
            </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Job Title</TableHead>
                <TableHead>Job Status</TableHead>
                <TableHead>Date Posted</TableHead>
                <TableHead>AI Vetting Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                 <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                        <Loader2 className="mx-auto h-8 w-8 animate-spin" />
                    </TableCell>
                  </TableRow>
              ) : paginatedJobs.length > 0 ? paginatedJobs.map((job) => (
                <TableRow key={job.id} onClick={() => handleRowClick(job.id)} className="cursor-pointer">
                  <TableCell className="font-medium">{job.title}</TableCell>
                  <TableCell>
                    <Badge variant={job.status === 'open' ? 'default' : 'secondary'} className="capitalize">{job.status}</Badge>
                  </TableCell>
                  <TableCell>{job.posted}</TableCell>
                  <TableCell>
                    <Badge variant={job.aiVettingStatus === 'Completed' ? 'default' : 'outline'}>
                      {job.aiVettingStatus === 'Completed' && <CheckCircle2 className="mr-2 h-3 w-3"/>}
                      {job.aiVettingStatus}
                    </Badge>
                  </TableCell>
                </TableRow>
              )) : (
                 <TableRow>
                    <TableCell colSpan={4} className="h-24 text-center">
                       No jobs found matching your filters.
                    </TableCell>
                  </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
         {totalPages > 1 && (
            <CardHeader>
              <TruncatedPagination
                currentPage={currentPage}
                totalPages={totalPages}
                setCurrentPage={setCurrentPage}
              />
            </CardHeader>
          )}
      </Card>
    </div>
  );
}
