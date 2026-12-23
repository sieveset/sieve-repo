
'use client';

import { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Briefcase, FileText, CheckCircle, MessageSquare, Loader2, DollarSign } from 'lucide-react';
import { db } from '@/lib/firebase';
import { collection, query, where, getDocs, doc, getDoc, orderBy, limit } from 'firebase/firestore';
import { format } from 'date-fns';

interface Activity {
    date: string;
    time: string;
    action: string;
    details: string;
    type: 'job' | 'application' | 'review' | 'transaction';
}


const StatCard = ({ title, value, icon: Icon }: { title: string, value: string, icon: React.ElementType }) => (
    <div className="p-4 rounded-lg bg-muted/50">
        <div className="flex items-center gap-3 mb-1">
            <Icon className="h-5 w-5 text-muted-foreground"/>
            <p className="text-sm text-muted-foreground">{title}</p>
        </div>
        <p className="text-2xl font-bold">{value}</p>
    </div>
);


export default function UserActivityPage() {
    const router = useRouter();
    const params = useParams();
    const userId = params.userId as string;
    const [stats, setStats] = useState<any>({});
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loading, setLoading] = useState(true);
    const [userName, setUserName] = useState('');
    const [userType, setUserType] = useState('');

    useEffect(() => {
        if (!userId) return;

        const fetchActivityData = async () => {
            setLoading(true);
            try {
                // Fetch user name and type
                const userDoc = await getDoc(doc(db, 'users', userId));
                let userTypeLocal = '';
                if (userDoc.exists()) {
                    const userData = userDoc.data();
                    setUserName(userData.name || userId);
                    userTypeLocal = userData.userType;
                    setUserType(userTypeLocal);
                }

                let fetchedActivities: Activity[] = [];

                if (userTypeLocal === 'client') {
                    const jobsQuery = query(collection(db, 'jobs'), where('clientId', '==', userId), orderBy('createdAt', 'desc'));
                    const jobsSnapshot = await getDocs(jobsQuery);
                    const jobsPosted = jobsSnapshot.size;
                    const jobsCompleted = jobsSnapshot.docs.filter(doc => doc.data().status === 'closed').length;
                    
                    jobsSnapshot.docs.forEach(jobDoc => {
                        const jobData = jobDoc.data();
                        fetchedActivities.push({
                            date: format(jobData.createdAt.toDate(), 'yyyy-MM-dd'),
                            time: format(jobData.createdAt.toDate(), 'p'),
                            action: 'Posted a new job',
                            details: jobData.title,
                            type: 'job'
                        });
                    });
                    
                    let proposalsReceived = 0;
                    const jobIds = jobsSnapshot.docs.map(jDoc => jDoc.id);
                    if (jobIds.length > 0) {
                        const appsQuery = query(collection(db, 'applications'), where('jobId', 'in', jobIds));
                        const appsSnapshot = await getDocs(appsQuery);
                        proposalsReceived = appsSnapshot.size;
                    }
                    
                    setStats({
                        jobsPosted,
                        proposalsReceived,
                        contractsCompleted: jobsCompleted,
                    });
                } else if (userTypeLocal === 'professional') {
                    const appsQuery = query(collection(db, 'applications'), where('userId', '==', userId), orderBy('appliedAt', 'desc'));
                    const appsSnapshot = await getDocs(appsQuery);
                    const jobsApplied = appsSnapshot.size;
                    const contractsCompleted = appsSnapshot.docs.filter(doc => doc.data().status === 'completed').length;
                    
                    for (const appDoc of appsSnapshot.docs) {
                        const appData = appDoc.data();
                        const jobDoc = await getDoc(doc(db, 'jobs', appData.jobId));
                        fetchedActivities.push({
                            date: format(appData.appliedAt.toDate(), 'yyyy-MM-dd'),
                            time: format(appData.appliedAt.toDate(), 'p'),
                            action: 'Applied for job',
                            details: jobDoc.exists() ? jobDoc.data().title : 'Unknown Job',
                            type: 'application'
                        });
                    }
                    setStats({
                        jobsApplied,
                        contractsCompleted,
                    });
                } else if (userTypeLocal === 'reviewer') {
                    const reviewsQuery = query(collection(db, 'reviewAssignments'), where('reviewerId', '==', userId), orderBy('assignedAt', 'desc'));
                    const reviewsSnapshot = await getDocs(reviewsQuery);
                    
                    const reviewsCompleted = reviewsSnapshot.docs.filter(d => d.data().status === 'Completed').length;
                    
                    for (const revDoc of reviewsSnapshot.docs) {
                        const revData = revDoc.data();
                        const jobDoc = await getDoc(doc(db, 'jobs', revData.jobId));
                        fetchedActivities.push({
                            date: format(revData.assignedAt.toDate(), 'yyyy-MM-dd'),
                            time: format(revData.assignedAt.toDate(), 'p'),
                            action: `Joined review for job`,
                            details: jobDoc.exists() ? jobDoc.data().title : 'Unknown Job',
                            type: 'review'
                        });
                    }

                    const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', userId), where('type', '==', 'review_fee'));
                    const transactionsSnapshot = await getDocs(transactionsQuery);
                    let totalEarned = 0;
                    transactionsSnapshot.forEach(doc => { totalEarned += doc.data().amount });

                    setStats({
                        reviewsCompleted,
                        totalEarned: totalEarned.toFixed(2)
                    });
                }
                
                fetchedActivities.sort((a,b) => new Date(`${b.date} ${b.time}`).getTime() - new Date(`${a.date} ${a.time}`).getTime());

                setActivities(fetchedActivities);

            } catch (error) {
                console.error("Error fetching user activity:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchActivityData();

    }, [userId]);


    return (
        <div className="space-y-8 max-w-4xl mx-auto">
            <div className="flex items-center gap-4">
                <Button variant="outline" size="icon" onClick={() => router.back()}>
                    <ArrowLeft />
                </Button>
                <div>
                    <h1 className="text-3xl font-bold font-headline">User Activity</h1>
                    <p className="text-muted-foreground">A log of recent activities for user: {userName}</p>
                </div>
            </div>

             {loading ? <div className="h-24 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div> : (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    {userType === 'client' && (
                        <>
                            <StatCard title="Jobs Posted" value={stats.jobsPosted} icon={Briefcase}/>
                            <StatCard title="Proposals Received" value={stats.proposalsReceived} icon={FileText}/>
                            <StatCard title="Contracts Completed" value={stats.contractsCompleted} icon={CheckCircle}/>
                        </>
                    )}
                    {userType === 'professional' && (
                         <>
                            <StatCard title="Jobs Applied" value={stats.jobsApplied} icon={Briefcase}/>
                            <StatCard title="Contracts Completed" value={stats.contractsCompleted} icon={CheckCircle}/>
                         </>
                    )}
                    {userType === 'reviewer' && (
                         <>
                            <StatCard title="Reviews Completed" value={stats.reviewsCompleted} icon={FileText}/>
                            <StatCard title="Total Earned" value={`$${stats.totalEarned}`} icon={DollarSign}/>
                         </>
                    )}
                </div>
            )}

            <Card>
                <CardHeader>
                    <CardTitle>Activity Timeline</CardTitle>
                </CardHeader>
                <CardContent>
                    {loading ? (
                         <div className="h-48 flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div>
                    ) : activities.length > 0 ? (
                        <div className="space-y-8">
                        {activities.map((activity, index) => (
                            <div key={index} className="flex gap-4">
                                <div className="flex flex-col items-center">
                                <div className="w-4 h-4 rounded-full bg-primary mt-1"></div>
                                <div className="flex-grow w-px bg-border"></div>
                                </div>
                                <div className="pb-8">
                                    <div className="flex items-baseline gap-2">
                                        <p className="font-semibold">{activity.action}</p>
                                        <p className="text-xs text-muted-foreground">{activity.date} at {activity.time}</p>
                                    </div>
                                    <p className="text-sm text-muted-foreground">{activity.details}</p>
                                </div>
                            </div>
                        ))}
                        </div>
                    ) : (
                        <div className="text-center py-10 text-muted-foreground">
                            No activity recorded for this user.
                        </div>
                    )}
                </CardContent>
            </Card>
        </div>
    )
}
