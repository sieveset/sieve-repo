

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Eye, Briefcase, CheckCircle, Loader2, FolderKanban, Hourglass, CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, onSnapshot, getDoc, doc } from 'firebase/firestore';
import { format } from 'date-fns';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

interface Application {
    id: string;
    jobId: string;
    jobTitle: string;
    companyName: string;
    status: 'under-review' | 'hired' | 'rejected' | 'completed' | 'withdrawn' | 'offer-pending';
    appliedAt: string;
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

const applicationsPerPage = 10;

export default function ManageJobsPage() {
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [user, setUser] = useState<User | null>(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [activeTab, setActiveTab] = useState('all-applications');
    const router = useRouter();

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
        const appsQuery = query(collection(db, 'applications'), where('userId', '==', user.uid));

        const unsubscribeSnapshot = onSnapshot(appsQuery, async (snapshot) => {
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
                    status: appData.status,
                    appliedAt: appData.appliedAt ? format(appData.appliedAt.toDate(), 'PPP') : 'N/A'
                } as Application;
            }));
            setApplications(appsData);
            setLoading(false);
        }, (error) => {
            console.error('Error fetching applications:', error);
            setLoading(false);
        });

        return () => unsubscribeSnapshot();
    }, [user]);

    const filterApplicationsByStatus = (statuses: Application['status'][]) => {
        return applications.filter(app => statuses.includes(app.status));
    };

    const activeApplications = filterApplicationsByStatus(['under-review', 'under-review', 'offer-pending']);
    const activeContracts = filterApplicationsByStatus(['hired']);
    const completedJobs = filterApplicationsByStatus(['completed']);

    // Get current data based on active tab
    const getCurrentData = () => {
        switch (activeTab) {
            case 'all-applications': return applications;
            case 'contracts': return activeContracts;
            case 'completed': return completedJobs;
            default: return applications;
        }
    };

    const currentData = getCurrentData();
    const totalPages = Math.ceil(currentData.length / applicationsPerPage);
    const startIndex = (currentPage - 1) * applicationsPerPage;
    const endIndex = startIndex + applicationsPerPage;
    const paginatedData = currentData.slice(startIndex, endIndex);

    // Reset to page 1 when tab changes
    useEffect(() => {
        setCurrentPage(1);
    }, [activeTab]);
    
    const getStatusBadge = (status: Application['status']) => {
        let text: string;
        let variant: "default" | "secondary" | "destructive" = "secondary";
        let className = "";
    
        switch (status) {
            case 'hired':
                text = 'Contract Active';
                variant = 'default';
                className = 'bg-primary hover:bg-primary/90';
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
            case 'offer-pending':
                text = 'Offer Pending';
                variant = 'default';
                className = 'bg-yellow-500 hover:bg-yellow-600 text-white';
                break;
            default:
                text = status;
                text = text.charAt(0).toUpperCase() + text.slice(1);
                break;
        }
        return <Badge variant={variant} className={cn("capitalize", className)}>{text}</Badge>;
    }

    const renderTable = (data: Application[], emptyMessage: string) => (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Job Title</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Date Applied</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {loading ? (
                    <TableRow><TableCell colSpan={5} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
                ) : data.length > 0 ? data.map((app) => (
                    <TableRow key={app.id} onClick={() => router.push(`/professional/jobs/${app.jobId}`)} className="cursor-pointer">
                        <TableCell className="font-medium">{app.jobTitle}</TableCell>
                        <TableCell>{app.companyName}</TableCell>
                        <TableCell>{app.appliedAt}</TableCell>
                        <TableCell>
                            {getStatusBadge(app.status)}
                        </TableCell>
                        <TableCell className="text-right space-x-2">
                           <Button variant="outline" size="sm" asChild>
                                <Link href={`/professional/jobs/${app.jobId}`}><Eye className="mr-2 h-3 w-3"/> View Job</Link>
                           </Button>
                        </TableCell>
                    </TableRow>
                )) : (
                    <TableRow><TableCell colSpan={5} className="h-24 text-center">{emptyMessage}</TableCell></TableRow>
                )}
            </TableBody>
        </Table>
    );

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Manage Jobs</h1>
        <p className="text-muted-foreground">Track the status of all your applications and ongoing work.</p>
      </div>

       <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <StatCard title="Active Applications" value={activeApplications.length} icon={Hourglass} />
            <StatCard title="Active Contracts" value={activeContracts.length} icon={Briefcase} />
            <StatCard title="Completed Jobs" value={completedJobs.length} icon={CheckCircle2} />
       </div>

      <Tabs defaultValue="all-applications" onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="all-applications"><FolderKanban className="mr-2 h-4 w-4"/>All Applications</TabsTrigger>
          <TabsTrigger value="contracts"><Briefcase className="mr-2 h-4 w-4"/>Active Contracts</TabsTrigger>
          <TabsTrigger value="completed"><CheckCircle className="mr-2 h-4 w-4"/>Completed</TabsTrigger>
        </TabsList>
        <Card>
            <TabsContent value="all-applications" className="mt-0">
                    <CardHeader>
                        <CardTitle>All Applications</CardTitle>
                        <CardDescription>A complete history of all your job applications.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        {renderTable(paginatedData, "You have no applications.")}
                    </CardContent>
            </TabsContent>
            <TabsContent value="contracts" className="mt-0">
                <CardHeader>
                    <CardTitle>Active Contracts</CardTitle>
                    <CardDescription>Jobs you have been hired for and are currently working on.</CardDescription>
                </CardHeader>
                <CardContent>
                    {renderTable(paginatedData, "You have no active contracts.")}
                </CardContent>
            </TabsContent>
            <TabsContent value="completed" className="mt-0">
                <CardHeader>
                    <CardTitle>Completed Jobs</CardTitle>
                    <CardDescription>A history of all the jobs you have successfully completed.</CardDescription>
                </CardHeader>
                <CardContent>
                    {renderTable(paginatedData, "You have not completed any jobs yet.")}
                </CardContent>
            </TabsContent>
        </Card>
        {currentData.length > applicationsPerPage && (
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
