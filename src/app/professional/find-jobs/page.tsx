
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Briefcase, DollarSign, ArrowRight, SlidersHorizontal, Loader2, ChevronDown, ChevronUp, Clock, Star, AlertTriangle } from "lucide-react";
import Link from "next/link";
import { db, auth } from '@/lib/firebase';
import { collection, query, where, onSnapshot, getDoc, doc } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { formatDistanceToNow, subDays } from 'date-fns';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';


interface Job {
    id: string;
    title: string;
    description: string;
    companyName: string;
    budget: { type: string, from?: string, to?: string, fixedPrice?: string };
    scope: { size: string, duration: string };
    skills: string[];
    posted: string;
    createdAt: Date;
    categories: { main: string, sub: string[] };
}

export default function ProfessionalFindJobsPage() {
  const [searchTerm, setSearchTerm] = useState('');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<User | null>();
  const [userSkills, setUserSkills] = useState<string[]>([]);
  const [appliedJobIds, setAppliedJobIds] = useState<Set<string>>(new Set());
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  
  // Filter states
  const [jobType, setJobType] = useState('all');
  const [postedDate, setPostedDate] = useState('all');

  useEffect(() => {
    const unsubscribeAuth = onAuthStateChanged(auth, async (currentUser) => {
        setUser(currentUser);
        if (currentUser) {
            const userDocRef = doc(db, 'users', currentUser.uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists()) {
                const userData = userDoc.data();
                setUserSkills(userData.skills?.map((s: any) => s.name.toLowerCase()) || []);
            }
            
            // Fetch applications to check which jobs user has applied to
            const appsQuery = query(collection(db, 'applications'), where('userId', '==', currentUser.uid));
            onSnapshot(appsQuery, (snapshot) => {
                const jobIds = new Set<string>();
                snapshot.forEach(doc => jobIds.add(doc.data().jobId));
                setAppliedJobIds(jobIds);
            }, (error) => console.error('Error in live query:', error));

        }
    });

    setLoading(true);
    const jobsCollection = collection(db, 'jobs');
    const q = query(jobsCollection, where('status', '==', 'open'));

    const unsubscribeSnapshot = onSnapshot(q, (querySnapshot) => {
        const jobsData = querySnapshot.docs.map((jobDoc) => {
            const jobData = jobDoc.data();
            const createdAt = jobData.createdAt?.toDate() || new Date();
            return {
                id: jobDoc.id,
                title: jobData.title,
                description: jobData.description,
                companyName: 'Private Client',
                budget: jobData.budget,
                scope: jobData.scope,
                skills: jobData.skills || [],
                posted: formatDistanceToNow(createdAt, { addSuffix: true }),
                createdAt: createdAt,
                categories: jobData.categories || { main: '', sub: [] }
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
    };
  }, []);

  const calculateMatch = (jobSkills: string[]) => {
      if (!jobSkills || jobSkills.length === 0 || userSkills.length === 0) {
          return 0;
      }
      const jobSkillSet = new Set(jobSkills.map(s => s.toLowerCase()));
      const matchingSkills = userSkills.filter(userSkill => jobSkillSet.has(userSkill));
      return Math.round((matchingSkills.length / jobSkills.length) * 100);
  }

  const filteredJobs = useMemo(() => {
    return jobs.filter(job => {
      const matchesSearch = !searchTerm ||
        job.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.companyName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        job.skills.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()));
      
      const matchesJobType = jobType === 'all' || 
                             (jobType === 'fixed' && job.budget.type === 'fixed') ||
                             (jobType === 'hourly' && job.budget.type === 'range');

      const now = new Date();
      let matchesDate = true;
      if (postedDate !== 'all') {
          const days = parseInt(postedDate);
          const cutoffDate = subDays(now, days);
          matchesDate = job.createdAt >= cutoffDate;
      }

      return matchesSearch && matchesJobType && matchesDate;
    });
  }, [jobs, searchTerm, jobType, postedDate]);

  return (
    <div className="space-y-8">
        <div>
            <h1 className="text-3xl font-bold font-headline">Find Your Next Opportunity</h1>
            <p className="text-muted-foreground">Search through open jobs and find the perfect match for your skills.</p>
        </div>

        <Card>
            <CardContent className="p-4 md:p-6">
                <div className="flex gap-4">
                    <div className="relative flex-grow">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                        <Input 
                            placeholder="Job title, keywords, or company" 
                            className="pl-10"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                    <Button>
                        <Search className="mr-2 h-4 w-4" />
                        Search
                    </Button>
                </div>
                 <Collapsible open={isFiltersOpen} onOpenChange={setIsFiltersOpen}>
                    <CollapsibleTrigger asChild>
                         <Button variant="ghost" size="sm" className="mt-4">
                            <SlidersHorizontal className="mr-2 h-4 w-4"/>
                            Advanced Filters
                            {isFiltersOpen ? <ChevronUp className="ml-2 h-4 w-4" /> : <ChevronDown className="ml-2 h-4 w-4" />}
                        </Button>
                    </CollapsibleTrigger>
                    <CollapsibleContent className="animate-collapsible-down mt-4">
                        <Separator />
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-6">
                             <div>
                                <h4 className="font-semibold mb-2">Job Type</h4>
                                <RadioGroup value={jobType} onValueChange={setJobType}>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="all" id="type-all" /><Label htmlFor="type-all">All</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="fixed" id="type-fixed" /><Label htmlFor="type-fixed">Fixed Price</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="hourly" id="type-hourly" /><Label htmlFor="type-hourly">Hourly</Label></div>
                                </RadioGroup>
                            </div>
                            <div>
                                <h4 className="font-semibold mb-2">Date Posted</h4>
                                <RadioGroup value={postedDate} onValueChange={setPostedDate}>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="all" id="date-all" /><Label htmlFor="date-all">All Time</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="1" id="date-24h" /><Label htmlFor="date-24h">Last 24 hours</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="7" id="date-7d" /><Label htmlFor="date-7d">Last 7 days</Label></div>
                                    <div className="flex items-center space-x-2"><RadioGroupItem value="30" id="date-30d" /><Label htmlFor="date-30d">Last 30 days</Label></div>
                                </RadioGroup>
                            </div>
                        </div>
                    </CollapsibleContent>
                </Collapsible>
            </CardContent>
        </Card>
        
        <div className="space-y-6">
            <h2 className="text-xl font-semibold">Open Positions ({filteredJobs.length})</h2>
            {loading ? (
                <div className="flex justify-center items-center h-48">
                    <Loader2 className="h-8 w-8 animate-spin" />
                </div>
            ) : filteredJobs.length > 0 ? (
                filteredJobs.map((job) => {
                    const matchPercentage = calculateMatch(job.skills);
                    const canApply = matchPercentage >= 70;
                    const hasApplied = appliedJobIds.has(job.id);

                    return (
                        <Collapsible key={job.id} asChild>
                            <Card className="hover:shadow-md transition-shadow">
                                <CardContent className="p-6">
                                    <div className="flex flex-col sm:flex-row justify-between gap-4">
                                        <div>
                                            <CardTitle className="text-xl mb-1">{job.title}</CardTitle>
                                            <div className="flex items-center flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                                                <span className="flex items-center gap-1.5"><Briefcase className="h-4 w-4" /> {job.companyName}</span>
                                                <span className="flex items-center gap-1.5"><DollarSign className="h-4 w-4" /> {job.budget.type === 'fixed' ? `$${job.budget.fixedPrice}` : `$${job.budget.from} - $${job.budget.to}/hr`}</span>
                                                <span className="flex items-center gap-1.5"><Clock className="h-4 w-4" />Est. duration: {job.scope.duration}</span>
                                            </div>
                                            <p className="text-xs text-muted-foreground mt-2">Posted {job.posted}</p>
                                        </div>
                                        <div className="flex flex-col items-start sm:items-end justify-between gap-4">
                                            <div className="flex items-center gap-2">
                                                <div className={`flex items-center gap-1.5 text-sm font-semibold ${canApply ? 'text-green-600' : 'text-orange-600'}`}>
                                                    <Star className="h-4 w-4"/>
                                                    <span>{matchPercentage}% Match</span>
                                                </div>
                                                <CollapsibleTrigger asChild>
                                                    <Button variant="outline" size="sm">
                                                        View Details
                                                        <ChevronDown className="h-4 w-4 ml-2" />
                                                    </Button>
                                                </CollapsibleTrigger>
                                                <Button asChild disabled={!canApply || hasApplied}>
                                                    {hasApplied ? (
                                                        <span className="cursor-not-allowed">Applied</span>
                                                    ) : (
                                                        <Link href={`/professional/apply?jobId=${job.id}`}>
                                                            Apply Now <ArrowRight className="ml-2 h-4 w-4" />
                                                        </Link>
                                                    )}
                                                </Button>
                                            </div>
                                            {!canApply && !hasApplied && (
                                                <div className="flex items-center gap-1 text-xs text-orange-600 p-2 bg-orange-50 border border-orange-200 rounded-md">
                                                    <AlertTriangle className="h-4 w-4" />
                                                    <span>Requires 70% skill match to apply</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <CollapsibleContent className="space-y-4 mt-6 pt-6 border-t">
                                        <div>
                                            <h3 className="font-semibold mb-2">Job Description</h3>
                                            <p className="text-muted-foreground whitespace-pre-wrap">{job.description}</p>
                                        </div>
                                        <div>
                                            <h3 className="font-semibold mb-2">Project Size</h3>
                                            <p className="text-muted-foreground">{job.scope.size}</p>
                                        </div>
                                        <div>
                                            <h3 className="font-semibold mb-2">Required Skills</h3>
                                            <div className="flex flex-wrap gap-2">
                                                {job.skills.map(tag => <Badge key={tag} variant="secondary">{tag}</Badge>)}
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
                        No open jobs found matching your criteria.
                    </CardContent>
                </Card>
            )}
        </div>
    </div>
  );
}
