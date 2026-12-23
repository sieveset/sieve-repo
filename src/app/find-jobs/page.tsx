
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Briefcase, Bookmark, ArrowRight, SlidersHorizontal, Loader2, DollarSign, Clock, ChevronDown } from "lucide-react";
import Link from "next/link";
import { db, auth } from '@/lib/firebase';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { onAuthStateChanged, User } from 'firebase/auth';
import { useRouter, useSearchParams } from 'next/navigation';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { PublicPageLayout } from '@/components/layout/public-page-layout';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Separator } from '@/components/ui/separator';


interface Job {
    id: string;
    slug?: string;
    title: string;
    companyName: string;
    location: string;
    type: string;
    tags: string[];
    posted: string;
    categories: { main: string, sub: string[] };
    description: string;
    scope: { size: string, duration: string };
    budget: { type: string, from?: string, to?: string, fixedPrice?: string };
}

interface Category {
    id: string;
    name: string;
}


export default function PublicFindJobsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchTerm, setSearchTerm] = useState('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const jobsPerPage = 5;

  useEffect(() => {
    const categoryFromUrl = searchParams.get('category');
    if (categoryFromUrl) {
      setSelectedCategory(categoryFromUrl);
    }
  }, [searchParams]);

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
            const appsQuery = query(collection(db, 'applications'), where('userId', '==', currentUser.uid));
            onSnapshot(appsQuery, (snapshot) => {
                const jobIds = new Set<string>();
                snapshot.forEach(doc => jobIds.add(doc.data().jobId));
                setAppliedJobIds(jobIds);
            }, (error) => console.error('Error in live query:', error));
        }
    });

    const categoriesCollection = collection(db, 'categories');
    const unsubscribeCategories = onSnapshot(categoriesCollection, (snapshot) => {
        const categoriesData = snapshot.docs.map(doc => ({
            id: doc.id,
            name: doc.data().name
        } as Category));
        setCategories(categoriesData);
    }, (error) => console.error('Error in live query:', error));

    setLoading(true);
    const jobsCollection = collection(db, 'jobs');
    const q = query(jobsCollection, where('status', '==', 'open'));

    const unsubscribeSnapshot = onSnapshot(q, (querySnapshot) => {
        const jobsData = querySnapshot.docs.map((jobDoc) => {
            const jobData = jobDoc.data();
            return {
                id: jobDoc.id,
                slug: jobData.slug,
                title: jobData.title,
                description: jobData.description,
                companyName: 'Private Client',
                location: jobData.budget?.location || 'Remote',
                type: jobData.budget?.type === 'fixed' ? 'Fixed Price' : 'Hourly',
                tags: jobData.skills || [],
                posted: jobData.createdAt ? formatDistanceToNow(jobData.createdAt.toDate(), { addSuffix: true }) : 'N/A',
                categories: jobData.categories || { main: '', sub: [] },
                scope: jobData.scope,
                budget: jobData.budget
            };
        });
        setJobs(jobsData);
        setLoading(false);
    }, (error) => {
        console.error("Error fetching jobs:", error);
        setLoading(false);
    });

    return () => {
        unsubscribeAuth();
        unsubscribeSnapshot();
        unsubscribeCategories();
    };
  }, []);

  const handleApply = (jobId: string) => {
    if (user) {
        router.push(`/professional/apply?jobId=${jobId}`);
    } else {
        router.push('/signup');
    }
  }

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesCategory = selectedCategory === 'all' || 
                              job.categories.main === selectedCategory ||
                              job.categories.sub.includes(selectedCategory);
      
      const matchesSearch = !searchTerm ||
                            job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            job.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                            job.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));

      return matchesCategory && matchesSearch;
    });
  }, [jobs, selectedCategory, searchTerm]);

  
  const indexOfLastJob = currentPage * jobsPerPage;
  const indexOfFirstJob = indexOfLastJob - jobsPerPage;
  const currentJobs = filteredJobs.slice(indexOfFirstJob, indexOfLastJob);
  const totalPages = Math.ceil(filteredJobs.length / jobsPerPage);

  const handleSearch = () => {
    setCurrentPage(1);
    // The useMemo hook will automatically re-filter
  }

  return (
    <PublicPageLayout>
        <div className="py-16 md:py-24 px-4">
            <div className="container mx-auto space-y-8">
                <div>
                    <h1 className="text-3xl font-bold font-headline">Find Your Next Opportunity</h1>
                    <p className="text-muted-foreground">Search through hundreds of jobs and find the perfect match for your skills.</p>
                </div>

                <Card>
                    <CardContent className="p-4 md:p-6">
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="lg:col-span-2">
                                <div className="relative">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                                    <Input 
                                        placeholder="Job title, keywords, or company" 
                                        className="pl-10"
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                                    />
                                </div>
                            </div>
                            <Select value={selectedCategory} onValueChange={(value) => { setSelectedCategory(value); setCurrentPage(1); }}>
                                <SelectTrigger>
                                    <SelectValue placeholder="All Categories" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Categories</SelectItem>
                                    {categories.map(category => (
                                        <SelectItem key={category.id} value={category.name}>{category.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button className="w-full" onClick={handleSearch}>
                                <Search className="mr-2 h-4 w-4" />
                                Search Jobs
                            </Button>
                        </div>
                        <div className="mt-4 flex items-center gap-2">
                            <Button variant="ghost" size="sm">
                                <SlidersHorizontal className="mr-2 h-4 w-4"/>
                                Advanced Filters
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                
                <div className="space-y-6">
                    <h2 className="text-xl font-semibold">Open Positions ({filteredJobs.length})</h2>
                    {loading ? (
                        <div className="flex justify-center items-center h-48">
                            <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                    ) : currentJobs.length > 0 ? (
                        currentJobs.map((job) => {
                            const hasApplied = appliedJobIds.has(job.id);
                            return (
                                <Collapsible key={job.id} asChild>
                                <Card className="hover:shadow-md transition-shadow">
                                    <CardContent className="p-6">
                                        <div className="flex flex-col sm:flex-row justify-between gap-4">
                                            <div>
                                                <CardTitle className="text-xl mb-1 hover:text-accent transition-colors">
                                                    <Link href={job.slug ? `/jobs/${job.slug}` : `/professional/apply?jobId=${job.id}`}>
                                                        {job.title}
                                                    </Link>
                                                </CardTitle>
                                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                                    <span className="flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {job.companyName}</span>
                                                    <span className="flex items-center gap-1.5"><MapPin className="h-4 w-4" /> {job.location}</span>
                                                </div>
                                                <div className="mt-4 flex flex-wrap gap-2">
                                                    {job.tags.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
                                                </div>
                                            </div>
                                            <div className="flex flex-col items-start sm:items-end justify-between gap-4">
                                                <div className="flex items-center gap-2">
                                                    <CollapsibleTrigger asChild>
                                                        <Button variant="outline" size="sm">
                                                            View Details
                                                            <ChevronDown className="h-4 w-4 ml-2" />
                                                        </Button>
                                                    </CollapsibleTrigger>
                                                    <Button onClick={() => handleApply(job.id)} disabled={hasApplied}>
                                                        {hasApplied ? 'Applied' : 'Apply Now'}
                                                        {!hasApplied && <ArrowRight className="ml-2 h-4 w-4" />}
                                                    </Button>
                                                </div>
                                                <p className="text-xs text-muted-foreground mt-auto">Posted {job.posted}</p>
                                            </div>
                                        </div>
                                         <CollapsibleContent className="space-y-4 mt-6 pt-6 border-t">
                                            <div>
                                                <h3 className="font-semibold mb-2">Job Description</h3>
                                                <p className="text-muted-foreground whitespace-pre-wrap">{job.description}</p>
                                            </div>
                                            <div>
                                                <h3 className="font-semibold mb-2">Project Scope</h3>
                                                <p className="text-muted-foreground">{job.scope?.size} ({job.scope?.duration})</p>
                                            </div>
                                            <div>
                                                <h3 className="font-semibold mb-2">Budget</h3>
                                                <p className="text-muted-foreground">{job.budget.type === 'fixed' ? `$${job.budget.fixedPrice} (Fixed Price)` : `$${job.budget.from} - $${job.budget.to}/hr`}</p>
                                            </div>
                                            <div>
                                                <h3 className="font-semibold mb-2">Required Skills</h3>
                                                <div className="flex flex-wrap gap-2">
                                                    {job.tags.map(skill => <Badge key={skill}>{skill}</Badge>)}
                                                </div>
                                            </div>
                                        </CollapsibleContent>
                                    </CardContent>
                                </Card>
                                </Collapsible>
                            )
                        })
                    ) : (
                        <Card>
                            <CardContent className="p-6 text-center text-muted-foreground">
                                No open jobs found matching your criteria. Please try different filters.
                            </CardContent>
                        </Card>
                    )}
                </div>

                {filteredJobs.length > jobsPerPage && (
                    <Pagination>
                        <PaginationContent>
                            <PaginationItem>
                                <PaginationPrevious onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))} />
                            </PaginationItem>
                            {[...Array(totalPages)].map((_, i) => (
                                <PaginationItem key={i}>
                                    <PaginationLink onClick={() => setCurrentPage(i + 1)} isActive={currentPage === i + 1}>
                                        {i + 1}
                                    </PaginationLink>
                                </PaginationItem>
                            ))}
                             <PaginationItem>
                                <PaginationNext onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))} />
                            </PaginationItem>
                        </PaginationContent>
                    </Pagination>
                )}

            </div>
        </div>
    </PublicPageLayout>
  );
}
