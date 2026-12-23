
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Bot, BrainCircuit, CheckCircle } from 'lucide-react';
import { db } from '@/lib/firebase';
import { doc, onSnapshot, collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { aiVettingLabel } from '../vetting-status';

interface Candidate {
  id: string;
  name: string;
  avatar: string;
  testScore: number;
  aiScore?: number;
  aiRank?: number;
  aiRationale?: string;
}

interface Job {
  id: string;
  title: string;
  aiVettingStatus?: string;
  aiOcccScore?: number;
  aiVettingResults?: {
    [key: string]: {
      applicationId: string;
      score: number;
      rank: number;
      rationale: string;
    }[];
  };
  aiShortlist?: {
    applicationId: string;
    averageScore: number;
    rank: number;
  }[];
}

const modelDisplayNames: {[key: string]: string} = {
    gemini: "Gemini",
    openai: "OpenAI",
    deepseek: "DeepSeek",
    mistral: "Mistral",
    cohere: "Cohere",
    anthropic: "Anthropic",
};

const AITabContent = ({ candidates, provider }: { candidates: Candidate[], provider: string }) => {
    if (!candidates || candidates.length === 0) {
        return (
            <div className="text-center py-10 text-muted-foreground">
                <p>No AI review results from {provider} for this Job.</p>
            </div>
        );
    }

    return (
        <Table>
            <TableHeader>
                <TableRow>
                    <TableHead>Rank</TableHead>
                    <TableHead>Candidate</TableHead>
                    <TableHead>Test Score</TableHead>
                    <TableHead>AI Score</TableHead>
                    <TableHead>AI Rationale</TableHead>
                </TableRow>
            </TableHeader>
            <TableBody>
                {candidates.map(candidate => (
                    <TableRow key={candidate.id}>
                         <TableCell className="font-bold text-lg">
                            {candidate.aiRank ? `#${candidate.aiRank}` : 'N/A'}
                        </TableCell>
                        <TableCell>
                            <div className="flex items-center gap-3">
                                <Avatar>
                                    <AvatarImage src={candidate.avatar} data-ai-hint="person portrait"/>
                                    <AvatarFallback>{candidate.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <span className="font-medium">{candidate.name}</span>
                            </div>
                        </TableCell>
                         <TableCell>
                            <div className="font-semibold">{candidate.testScore}/10</div>
                        </TableCell>
                        <TableCell>
                            {candidate.aiScore !== undefined ? (
                                <div className="font-semibold">{Math.round(candidate.aiScore)}/100</div>
                            ) : (
                                <span className="text-muted-foreground text-xs">Not scored</span>
                            )}
                        </TableCell>
                        <TableCell className="text-muted-foreground italic text-xs max-w-[300px] whitespace-pre-wrap">
                            "{candidate.aiRationale || 'N/A'}"
                        </TableCell>
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
};


export default function AiReviewerJobDetailsPage() {
    const router = useRouter();
    const params = useParams();
    const jobId = params.jobId as string;

    const [job, setJob] = useState<Job | null>(null);
    const [allCandidates, setAllCandidates] = useState<Candidate[]>([]);
    
    const [candidatesLoading, setCandidatesLoading] = useState(true);
    const [jobLoading, setJobLoading] = useState(true);

    const [consensusCandidates, setConsensusCandidates] = useState<Candidate[]>([]);

    const aiModelKeys = useMemo(() => job?.aiVettingResults ? Object.keys(job.aiVettingResults) : [], [job]);

    useEffect(() => {
        if (!jobId) return;

        const fetchCandidates = async () => {
            setCandidatesLoading(true);
            try {
                const appsQuery = query(collection(db, 'applications'), where('jobId', '==', jobId));
                const appsSnapshot = await getDocs(appsQuery);
                const candidatesData = await Promise.all(
                    appsSnapshot.docs.map(async (appDoc) => {
                        const appData = appDoc.data();
                        const userDoc = await getDoc(doc(db, 'users', appData.userId));
                        const userData = userDoc.exists() ? userDoc.data() : { name: 'Unknown', personalDetails: {} };
                        return {
                            id: appDoc.id,
                            name: userData.name,
                            avatar: userData.personalDetails?.photoUrl || `https://placehold.co/100x100.png`,
                            testScore: appData.score || 0,
                        };
                    })
                );
                setAllCandidates(candidatesData as Candidate[]);
            } catch (error) {
                console.error("Error fetching candidates:", error);
            } finally {
                setCandidatesLoading(false);
            }
        };

        fetchCandidates();
    }, [jobId]);

    useEffect(() => {
        if (!jobId) return;
        setJobLoading(true);

        const jobDocRef = doc(db, 'jobs', jobId);
        const unsubscribe = onSnapshot(jobDocRef, (jobDoc) => {
             if (jobDoc.exists()) {
                setJob({ id: jobDoc.id, ...jobDoc.data() } as Job);
            } else {
                 router.push('/admin/ai-reviewer');
            }
            setJobLoading(false);
        }, (error) => {
            console.error("Error subscribing to job:", error);
            setJobLoading(false);
        });

        return () => unsubscribe();
    }, [jobId, router]);


    const aiResults = useMemo(() => {
        if (!job || !job.aiVettingResults || allCandidates.length === 0) return {};

        const processAiResults = (aiName: string) => {
            const results = job.aiVettingResults?.[aiName] || [];
            const dataMap = new Map(results.map((r: any) => [r.applicationId, { score: r.score, rank: r.rank, rationale: r.rationale }]));

            return allCandidates.map(c => {
                const aiData = dataMap.get(c.id);
                return {
                    ...c,
                    aiScore: aiData?.score,
                    aiRank: aiData?.rank,
                    aiRationale: aiData?.rationale || 'Not ranked.'
                };
            }).sort((a, b) => {
                const rankA = a.aiRank ?? Infinity;
                const rankB = b.aiRank ?? Infinity;
                return rankA - rankB;
            });
        };

        const allAiResults: {[key: string]: Candidate[]} = {};
        for(const modelKey in job.aiVettingResults) {
            allAiResults[modelKey] = processAiResults(modelKey);
        }
        return allAiResults;
    }, [job, allCandidates]);


    useEffect(() => {
        if (!job?.aiShortlist) {
             if (job && !job.aiShortlist) setConsensusCandidates([]);
             return;
        }

        const processConsensusResults = async () => {
            const shortlist = job.aiShortlist || [];
             const consensusData = await Promise.all(shortlist.map(async (item) => {
                const matchingCandidate = allCandidates.find(c => c.id === item.applicationId);
                if (matchingCandidate) {
                    return {
                        ...matchingCandidate,
                        aiScore: item.averageScore,
                        aiRank: item.rank,
                        aiRationale: "Consensus Pick",
                    } as Candidate;
                }
                
                try {
                    const appDoc = await getDoc(doc(db, 'applications', item.applicationId));
                    if (!appDoc.exists()) return null;
                    
                    const userDoc = await getDoc(doc(db, 'users', appDoc.data().userId));
                    const userData = userDoc.exists() ? userDoc.data() : null;

                    return {
                        id: item.applicationId,
                        name: userData?.name || 'Unknown',
                        avatar: userData?.personalDetails?.photoUrl || `https://placehold.co/100x100.png`,
                        testScore: appDoc.data()!.score || 0,
                        aiScore: item.averageScore,
                        aiRank: item.rank,
                        aiRationale: "Consensus Pick",
                    } as Candidate;
                } catch (e) {
                    return null;
                }
            }));

            const filteredAndSorted = consensusData
                .filter((c): c is Candidate => c !== null)
                .sort((a, b) => (a.aiRank || 0) - (b.aiRank || 0));

            setConsensusCandidates(filteredAndSorted);
        };

        processConsensusResults();
    }, [job?.aiShortlist, allCandidates]);

    if (jobLoading || candidatesLoading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>
    }

    if (!job) {
        return <div className="text-center py-10">Job not found.</div>
    }

    const vettingLabel = aiVettingLabel(job.aiVettingStatus);

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => router.back()}>
                        <ArrowLeft />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold font-headline">{job.title}</h1>
                        <p className="text-muted-foreground">AI Vetting Analysis for all {allCandidates.length} applicants</p>
                    </div>
                </div>
                 <div className="flex items-center gap-3">
                    <Badge variant={vettingLabel === 'Completed' ? 'default' : 'secondary'}>
                        {vettingLabel === 'Completed' && <CheckCircle className="mr-2 h-3 w-3"/>}
                        AI Status: {vettingLabel}
                        </Badge>
                 </div>
            </div>

            <Card>
                 <Tabs defaultValue="consensus">
                    <CardHeader>
                        <TabsList className="grid w-full" style={{ gridTemplateColumns: `repeat(${aiModelKeys.length + 1}, minmax(0, 1fr))` }}>
                            <TabsTrigger value="consensus"><BrainCircuit className="mr-2"/>Consensus</TabsTrigger>
                            {aiModelKeys.map(key => (
                               <TabsTrigger key={key} value={key} className="capitalize"><Bot className="mr-2"/>{modelDisplayNames[key] || key}</TabsTrigger>
                            ))}
                        </TabsList>
                    </CardHeader>
                    <CardContent>
                        <TabsContent value="consensus">
                            <Card className="mb-6">
                                <CardHeader>
                                    <CardTitle>AI Agreement Score (SSM (Sieve Statistical Method))</CardTitle>
                                    <CardDescription>This score measures the agreement between AI models. A score above 0.7 indicates high agreement.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-6xl font-bold text-center">{job.aiOcccScore ? job.aiOcccScore.toFixed(4) : 'N/A'}</p>
                                </CardContent>
                            </Card>
                            <AITabContent candidates={consensusCandidates} provider="AI Consensus" />
                        </TabsContent>
                         {aiModelKeys.map(key => (
                            <TabsContent key={key} value={key}>
                               <AITabContent candidates={aiResults[key] || []} provider={modelDisplayNames[key] || key} />
                            </TabsContent>
                        ))}
                    </CardContent>
                </Tabs>
            </Card>
        </div>
    )
}
