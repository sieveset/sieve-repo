'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Loader2, ArrowLeft, BrainCircuit, Calculator } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { db } from '@/lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface Reviewer {
  id: string;
  name: string;
}

interface ApplicantReview {
  score: number;
  feedback: string;
}

interface Applicant {
  id: string;
  name: string;
  reviews: { [reviewerId: string]: ApplicantReview };
  totalScore: number;
}

const ExpandableFeedback = ({ text }: { text: string }) => {
    const [isExpanded, setIsExpanded] = useState(false);
    const limit = 150;
    const shouldTruncate = text && text.length > limit;

    if (!text) return <span className="text-muted-foreground italic">No feedback provided</span>;

    return (
        <div className="text-xs text-muted-foreground italic mt-1 max-w-[250px] mx-auto">
            "{isExpanded || !shouldTruncate ? text : `${text.substring(0, limit)}...`}"
            {shouldTruncate && (
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="ml-1 text-primary hover:underline font-semibold not-italic block mt-1 w-full text-center"
                >
                    {isExpanded ? 'Show less' : 'Show more'}
                </button>
            )}
        </div>
    );
};

export default function ReviewerRationalePage() {
  const router = useRouter();
  const params = useParams();
  const { toast } = useToast();
  const jobId = params.jobId as string;

  const [job, setJob] = useState<any>(null);
  const [reviewers, setReviewers] = useState<Reviewer[]>([]);
  const [applicants, setApplicants] = useState<Applicant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!jobId) {
        toast({ variant: 'destructive', title: 'Error', description: 'Job ID missing.' });
        router.back();
        return;
    }

    const fetchData = async () => {
      setLoading(true);
      try {
        const jobDocRef = doc(db, 'jobs', jobId);
        const jobDoc = await getDoc(jobDocRef);
        let jobData: any;
        if (jobDoc.exists()) {
          jobData = jobDoc.data();
          setJob(jobData);
        } else {
          throw new Error('Job not found');
        }

        const assignmentsQuery = query(collection(db, 'reviewAssignments'), where('jobId', '==', jobId));
        const assignmentsSnapshot = await getDocs(assignmentsQuery);
        const reviewersData = await Promise.all(
          assignmentsSnapshot.docs.map(async (assignDoc) => {
            const reviewerId = assignDoc.data().reviewerId;
            const userDoc = await getDoc(doc(db, 'users', reviewerId));
            return {
              id: reviewerId,
              name: userDoc.exists() ? userDoc.data().name : 'Unknown Reviewer',
            };
          })
        );
        setReviewers(reviewersData);

        const appsQuery = query(collection(db, 'applications'), where('jobId', '==', jobId), where('status', 'in', ['under-review', 'shortlisted', 'shortlist-ready', 'closed', 'completed']));
        const appsSnapshot = await getDocs(appsQuery);
        const applicantsData = await Promise.all(
          appsSnapshot.docs.map(async (appDoc) => {
            const appData = appDoc.data();
            const userDoc = await getDoc(doc(db, 'users', appData.userId));
            const userName = userDoc.exists() ? userDoc.data().name : appData.dynamicUsername;

            const reviews: { [reviewerId: string]: ApplicantReview } = {};
            if (appData.reviews && Array.isArray(appData.reviews)) {
              appData.reviews.forEach((review: any) => {
                reviews[review.reviewerId] = {
                  score: review.overallScore,
                  feedback: review.feedback,
                };
              });
            }
            
            let totalScore = 0;
            const includedReviewers = jobData.occcIncludedReviewers;

            reviewersData.forEach(reviewer => {
                const isExcluded = jobData.occcMethod === 'best-subset' && includedReviewers && !includedReviewers.includes(reviewer.id);
                if (!isExcluded) {
                    const review = reviews[reviewer.id];
                    if (review) {
                        totalScore += review.score;
                    }
                }
            });

            return {
              id: appDoc.id,
              name: userName,
              reviews,
              totalScore: totalScore,
            };
          })
        );
        
        applicantsData.sort((a, b) => b.totalScore - a.totalScore);
        setApplicants(applicantsData);

      } catch (error: any) {
        toast({ variant: 'destructive', title: 'Error', description: error.message || 'Failed to load data.' });
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [jobId, router, toast]);

  if (loading) {
    return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }
  
  return (
    <div className="space-y-8">
        <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={() => router.back()}>
                <ArrowLeft />
            </Button>
            <div>
                <h1 className="text-3xl font-bold font-headline">Reviewer Rationale</h1>
                <p className="text-muted-foreground">Detailed breakdown for job: {job?.title}</p>
            </div>
        </div>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><BrainCircuit /> SSM (Sieve Statistical Method) Score</CardTitle>
                <CardDescription>This score measures the agreement between reviewers. A score above 0.7 indicates high agreement.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-6xl font-bold text-center">
                    {(job?.occcScore !== undefined && job?.occcScore !== null) ? job.occcScore.toFixed(4) : 'N/A'}
                </p>
                <div className="flex justify-center gap-8 text-sm text-muted-foreground">
                    <div className="flex flex-col items-center">
                        <span className="font-semibold text-xs uppercase tracking-wide">Method</span>
                        <span className="text-foreground font-medium">{job?.occcMethod === 'best-subset' ? 'Best Subset Consensus' : 'Full Panel Agreement'}</span>
                    </div>
                    {(job?.occcCiLower !== undefined && job?.occcCiLower !== null) && (
                        <div className="flex flex-col items-center">
                             <span className="font-semibold text-xs uppercase tracking-wide">95% Confidence Interval</span>
                             <span className="text-foreground font-medium font-mono">[{job.occcCiLower.toFixed(3)}, {job.occcCiUpper?.toFixed(3)}]</span>
                        </div>
                    )}
                </div>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2"><Calculator /> SSM (Sieve Statistical Method) Calculation Data</CardTitle>
                <CardDescription>
                    The SSM (Sieve Statistical Method) score is calculated based on the agreement between reviewers' scores for each candidate.
                    {job?.occcMethod === 'best-subset' && " Only the scores from the highlighted reviewers were used for the final ranking."}
                </CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[200px]">Candidate</TableHead>
                            {reviewers.map(reviewer => {
                                const isExcluded = job?.occcMethod === 'best-subset' && job?.occcIncludedReviewers && !job.occcIncludedReviewers.includes(reviewer.id);
                                const isIncluded = !isExcluded;
                                return (
                                    <TableHead key={reviewer.id} className={cn("text-center transition-opacity", isIncluded ? 'text-primary font-bold' : 'text-muted-foreground opacity-50')}>
                                        {reviewer.name}
                                        {isExcluded && <span className="block text-[10px] font-normal uppercase mt-1">(Excluded)</span>}
                                    </TableHead>
                                );
                            })}
                             <TableHead className="text-right font-bold">Final Score</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {applicants.map(applicant => (
                            <TableRow key={applicant.id}>
                                <TableCell className="font-medium">{applicant.name}</TableCell>
                                {reviewers.map(reviewer => {
                                    const isExcluded = job?.occcMethod === 'best-subset' && job?.occcIncludedReviewers && !job.occcIncludedReviewers.includes(reviewer.id);
                                    const isIncluded = !isExcluded;
                                    return (
                                        <TableCell key={reviewer.id} className={cn("text-center font-mono text-lg transition-opacity", isIncluded ? 'font-bold' : 'text-muted-foreground opacity-40')}>
                                            {applicant.reviews[reviewer.id]?.score !== undefined ? Math.round(applicant.reviews[reviewer.id].score) : <span className="text-sm text-muted-foreground">N/A</span>}
                                        </TableCell>
                                    );
                                })}
                                <TableCell className="text-right font-bold text-lg text-primary">
                                    {Math.round(applicant.totalScore)}
                                </TableCell>
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Review Breakdown</CardTitle>
                 <CardDescription>Comparison of feedback from all human reviewers, ranked by final score.</CardDescription>
            </CardHeader>
            <CardContent>
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead className="w-[200px]">Candidate</TableHead>
                            {reviewers.map(reviewer => (
                                <TableHead key={reviewer.id} className="text-center">{reviewer.name}</TableHead>
                            ))}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {applicants.map(applicant => (
                            <TableRow key={applicant.id}>
                                <TableCell className="font-medium">{applicant.name}</TableCell>
                                {reviewers.map(reviewer => (
                                    <TableCell key={reviewer.id} className="text-center align-top">
                                        {applicant.reviews[reviewer.id] ? (
                                            <ExpandableFeedback text={applicant.reviews[reviewer.id].feedback} />
                                        ) : (
                                            <span className="text-muted-foreground text-sm">Not reviewed</span>
                                        )}
                                    </TableCell>
                                ))}
                            </TableRow>
                        ))}
                    </TableBody>
                </Table>
            </CardContent>
        </Card>
    </div>
  );
}