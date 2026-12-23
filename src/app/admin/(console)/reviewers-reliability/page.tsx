
'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Search, MoreHorizontal, Star, Loader2, Check, TrendingUp, AlertTriangle, User } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { TruncatedPagination } from '@/components/admin/truncated-pagination';
import { collection, onSnapshot, doc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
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
} from "@/components/ui/alert-dialog";
import Link from 'next/link';

interface ReviewerStats {
  id: string;
  name: string;
  email: string;
  status: 'Active' | 'Suspended' | 'Pending';
  totalJoined: number;
  totalCompleted: number;
  consensusHits: number;
  missedDeadlines: number;
  photoUrl?: string;
}

const StatCard = ({ title, value, description, icon: Icon, colorClass }: { title: string, value: string, description?: string, icon: React.ElementType, colorClass?: string }) => (
    <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{title}</CardTitle>
            <Icon className={`h-5 w-5 ${colorClass || 'text-primary'}`} />
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold">{value}</div>
            {description && <p className="text-xs text-muted-foreground mt-1">{description}</p>}
        </CardContent>
    </Card>
);

export default function ReviewersReliabilityPage() {
  const [reviewers, setReviewers] = useState<ReviewerStats[]>([]);
  const [loading, setLoading] = useState(true);
  const [userToAction, setUserToAction] = useState<ReviewerStats | null>(null);
  const [actionType, setActionType] = useState<'suspend' | 'activate' | null>(null);
  const [isAlertDialogOpen, setIsAlertDialogOpen] = useState(false);
  const { toast } = useToast();

  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

  useEffect(() => {
    const reviewersQuery = query(collection(db, 'users'), where('userType', '==', 'reviewer'));
    const unsubscribe = onSnapshot(reviewersQuery, (snapshot) => {
      const data = snapshot.docs.map(doc => {
        const d = doc.data();
        return {
          id: doc.id,
          name: d.name || 'Anonymous',
          email: d.email || 'N/A',
          status: d.status || 'Active',
          totalJoined: d.totalJoined || 0,
          totalCompleted: d.totalCompleted || 0,
          consensusHits: d.consensusHits || 0,
          missedDeadlines: d.missedDeadlines || 0,
          photoUrl: d.personalDetails?.photoUrl
        } as ReviewerStats;
      });
      setReviewers(data);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching reviewers:", error);
      toast({ variant: "destructive", title: "Error", description: "Failed to fetch reviewers." });
      setLoading(false);
    });

    return () => unsubscribe();
  }, [toast]);

  const handleActionClick = (reviewer: ReviewerStats, type: 'suspend' | 'activate') => {
    setUserToAction(reviewer);
    setActionType(type);
    setIsAlertDialogOpen(true);
  };

  const confirmAction = async () => {
    if (!userToAction || !actionType) return;

    try {
        const userDocRef = doc(db, 'users', userToAction.id);
        const newStatus = actionType === 'suspend' ? 'Suspended' : 'Active';
        await updateDoc(userDocRef, { status: newStatus });
        toast({ title: "Success", description: `Reviewer ${userToAction.name} has been ${actionType}d.` });
    } catch (error: any) {
       console.error(`Error performing action ${actionType}:`, error);
       toast({ variant: "destructive", title: "Error", description: error.message || `Failed to ${actionType} reviewer.` });
    } finally {
        setIsAlertDialogOpen(false);
        setUserToAction(null);
        setActionType(null);
    }
  };

  const filteredReviewers = useMemo(() => {
    return reviewers.filter(r =>
      r.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      r.email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [reviewers, searchTerm]);

  const totalPages = Math.ceil(filteredReviewers.length / itemsPerPage);
  const paginatedReviewers = filteredReviewers.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const calculateReliability = (r: ReviewerStats) => {
    if (r.totalJoined === 0) return 0;
    return (r.totalCompleted / r.totalJoined) * 100;
  };

  const calculateAlignment = (r: ReviewerStats) => {
    if (r.totalCompleted === 0) return 0;
    return (r.consensusHits / r.totalCompleted) * 100;
  };

  const averageReliability = reviewers.length > 0
    ? reviewers.reduce((sum, r) => sum + calculateReliability(r), 0) / reviewers.length
    : 0;

  const averageAlignment = reviewers.length > 0
    ? reviewers.reduce((sum, r) => sum + calculateAlignment(r), 0) / reviewers.length
    : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Reviewers' Reliability</h1>
        <p className="text-muted-foreground">Monitor performance, speed, and accuracy of your expert reviewers.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <StatCard
            title="Avg. Reliability"
            value={`${averageReliability.toFixed(1)}%`}
            description="Percentage of jobs finished on time"
            icon={Check}
            colorClass="text-green-500"
        />
        <StatCard
            title="Avg. Alignment"
            value={`${averageAlignment.toFixed(1)}%`}
            description="How often reviewer matches consensus"
            icon={TrendingUp}
            colorClass="text-primary"
        />
        <StatCard
            title="Missed Deadlines"
            value={reviewers.reduce((sum, r) => sum + r.missedDeadlines, 0).toString()}
            description="Total kicks across all reviewers"
            icon={AlertTriangle}
            colorClass="text-destructive"
        />
      </div>

      <Card>
        <CardHeader>
            <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
                <Input
                    placeholder="Search reviewers..."
                    className="pl-10"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Reviewer</TableHead>
                <TableHead className="text-center">Joined / Done</TableHead>
                <TableHead className="text-center">Kicked</TableHead>
                <TableHead className="text-center">Consensus Hits</TableHead>
                <TableHead className="text-right">Reliability Rate</TableHead>
                <TableHead className="text-right">Alignment Score</TableHead>
                <TableHead className="text-right">Status</TableHead>
                <TableHead className="w-[50px]"></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow><TableCell colSpan={8} className="h-24 text-center"><Loader2 className="mx-auto h-8 w-8 animate-spin" /></TableCell></TableRow>
              ) : paginatedReviewers.length > 0 ? paginatedReviewers.map((r) => {
                const reliability = calculateReliability(r);
                const alignment = calculateAlignment(r);
                return (
                  <TableRow key={r.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="w-9 h-9">
                          <AvatarImage src={r.photoUrl} alt={r.name} />
                          <AvatarFallback>{r.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{r.name}</p>
                          <p className="text-sm text-muted-foreground">{r.email}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-center font-medium">
                        {r.totalJoined} / {r.totalCompleted}
                    </TableCell>
                    <TableCell className="text-center">
                        <Badge variant={r.missedDeadlines > 0 ? "destructive" : "outline"} className="font-mono">
                            {r.missedDeadlines}
                        </Badge>
                    </TableCell>
                    <TableCell className="text-center font-medium">
                        {r.consensusHits}
                    </TableCell>
                    <TableCell className="text-right">
                        <div className="flex flex-col items-end">
                            <span className={`font-bold ${reliability > 80 ? 'text-green-600' : reliability > 50 ? 'text-orange-500' : 'text-destructive'}`}>
                                {reliability.toFixed(1)}%
                            </span>
                            <div className="w-20 h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                                <div className={`h-full ${reliability > 80 ? 'bg-green-600' : reliability > 50 ? 'bg-orange-500' : 'bg-destructive'}`} style={{ width: `${reliability}%` }}></div>
                            </div>
                        </div>
                    </TableCell>
                    <TableCell className="text-right">
                         <div className="flex flex-col items-end">
                            <span className={`font-bold ${alignment > 70 ? 'text-primary' : alignment > 40 ? 'text-orange-500' : 'text-destructive'}`}>
                                {alignment.toFixed(1)}%
                            </span>
                            <div className="w-20 h-1.5 bg-muted rounded-full mt-1 overflow-hidden">
                                <div className={`h-full ${alignment > 70 ? 'bg-primary' : alignment > 40 ? 'bg-orange-500' : 'bg-destructive'}`} style={{ width: `${alignment}%` }}></div>
                            </div>
                        </div>
                    </TableCell>
                    <TableCell className="text-right">
                        <Badge variant={r.status === 'Active' ? 'default' : 'destructive'}>
                            {r.status}
                        </Badge>
                    </TableCell>
                    <TableCell>
                        <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                                <DropdownMenuItem asChild><Link href={`/admin/users/${r.id}`}>View Profile</Link></DropdownMenuItem>
                                <DropdownMenuSeparator />
                                {r.status === 'Active' ? (
                                    <DropdownMenuItem className="text-destructive" onClick={() => handleActionClick(r, 'suspend')}>
                                        Suspend Reviewer
                                    </DropdownMenuItem>
                                ) : (
                                    <DropdownMenuItem className="text-green-600" onClick={() => handleActionClick(r, 'activate')}>
                                        Activate Reviewer
                                    </DropdownMenuItem>
                                )}
                            </DropdownMenuContent>
                        </DropdownMenu>
                    </TableCell>
                  </TableRow>
                );
              }) : (
                <TableRow><TableCell colSpan={8} className="h-24 text-center">No reviewers found.</TableCell></TableRow>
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

      <AlertDialog open={isAlertDialogOpen} onOpenChange={setIsAlertDialogOpen}>
          <AlertDialogContent>
              <AlertDialogHeader>
                  <AlertDialogTitle>{actionType === 'suspend' ? 'Suspend Reviewer?' : 'Activate Reviewer?'}</AlertDialogTitle>
                  <AlertDialogDescription>
                      {actionType === 'suspend'
                        ? `This will prevent ${userToAction?.name} from joining new review jobs and accessing their dashboard.`
                        : `This will restore full access for ${userToAction?.name}.`}
                  </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={confirmAction} className={actionType === 'suspend' ? 'bg-destructive hover:bg-destructive/90' : ''}>
                      Yes, {actionType === 'suspend' ? 'Suspend' : 'Activate'}
                  </AlertDialogAction>
              </AlertDialogFooter>
          </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
