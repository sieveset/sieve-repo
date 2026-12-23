
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Eye, FileText, MessageSquare, DollarSign, Loader2 } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart as BarChartComponent, Line, LineChart as LineChartComponent, CartesianGrid, XAxis, YAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { auth, db } from '@/lib/firebase';
import { collection, query, where, getCountFromServer, onSnapshot, getDocs } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { format } from 'date-fns';

const chartConfig = {
  applications: {
    label: "Applications",
    color: "hsl(var(--chart-1))",
  },
  earnings: {
     label: "Earnings",
     color: "hsl(var(--chart-2))",
  }
};


export default function ProfessionalAnalyticsPage() {
  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);
  const [stats, setStats] = React.useState({
      profileViews: 0,
      jobsApplied: 0,
      interviewInvites: 0,
      totalEarned: 0
  });
  const [applicationFunnelData, setApplicationFunnelData] = React.useState([
      { stage: 'Applied', count: 0 },
      { stage: 'Viewed', count: 0 },
      { stage: 'Shortlisted', count: 0 },
      { stage: 'Interviewing', count: 0 },
  ]);
  const [earningsData, setEarningsData] = React.useState<any[]>([]);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (currentUser) {
            setUser(currentUser);
        } else {
            setLoading(false);
        }
    });
    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!user) return;
    
    setLoading(true);

    const fetchAnalytics = async () => {
        try {
            const appsCollection = collection(db, 'applications');
            const userAppsQuery = query(appsCollection, where('userId', '==', user.uid));
            
            // Queries for stats
            const underReviewQuery = query(userAppsQuery, where('status', '==', 'under-review'));
            const shortlistedQuery = query(userAppsQuery, where('status', 'in', ['shortlisted', 'hired', 'under-review']));

            const [appliedSnapshot, underReviewSnapshot, shortlistedSnapshot] = await Promise.all([
                getDocs(userAppsQuery),
                getDocs(underReviewQuery),
                getDocs(shortlistedQuery)
            ]);

            const jobsApplied = appliedSnapshot.size;
            const interviewInvites = underReviewSnapshot.size;
            const profileViews = shortlistedSnapshot.size;
            const shortlistedCount = shortlistedSnapshot.size;

            // Fetch transactions for earnings
            const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', user.uid), where('type', '==', 'review_fee'));
            const transactionsSnapshot = await getDocs(transactionsQuery);
            const transactions = transactionsSnapshot.docs.map(d => d.data());

            let totalEarned = 0;
            const monthlyEarnings: { [key: string]: number } = {};
            transactions.forEach(t => {
                const amount = Math.abs(t.amount);
                totalEarned += amount;
                const month = format(t.date.toDate(), 'MMM');
                monthlyEarnings[month] = (monthlyEarnings[month] || 0) + amount;
            });
            
            const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const last6Months = monthOrder.slice(-6); // Simple slice for now
            const formattedEarnings = last6Months.map(month => ({
                month,
                earnings: monthlyEarnings[month] || 0,
            }));
            setEarningsData(formattedEarnings);

            setStats(prev => ({ ...prev, jobsApplied, interviewInvites, totalEarned, profileViews }));

            setApplicationFunnelData([
              { stage: 'Applied', count: jobsApplied },
              { stage: 'Viewed', count: profileViews },
              { stage: 'Shortlisted', count: shortlistedCount },
              { stage: 'Interviewing', count: interviewInvites },
            ]);


        } catch (error) {
            console.error("Error fetching analytics data:", error);
        } finally {
            setLoading(false);
        }
    };

    fetchAnalytics();
  }, [user]);


  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center">
        <Loader2 className="w-12 h-12 text-accent animate-spin mb-4" />
        <h2 className="text-2xl font-bold font-headline">Loading Analytics...</h2>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Your Analytics</h1>
        <p className="text-muted-foreground">Insights into your job applications and earnings.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Profile Views</CardTitle>
            <Eye className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.profileViews}</div>
            <p className="text-xs text-muted-foreground">Times shortlisted by clients</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Jobs Applied</CardTitle>
            <FileText className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.jobsApplied}</div>
            <p className="text-xs text-muted-foreground">All time applications</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Interview Invites</CardTitle>
            <MessageSquare className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.interviewInvites}</div>
            <p className="text-xs text-muted-foreground">All time invites</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Earned</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">All time earnings</p>
          </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <Card>
            <CardHeader>
                <CardTitle>Application Funnel</CardTitle>
                <CardDescription>How your applications are progressing through the hiring stages.</CardDescription>
            </CardHeader>
            <CardContent>
                <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChartComponent data={applicationFunnelData} layout="vertical" margin={{ left: 10 }}>
                        <XAxis type="number" hide />
                        <YAxis dataKey="stage" type="category" tickLine={false} axisLine={false} />
                        <Tooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<ChartTooltipContent />} />
                        <Bar dataKey="count" fill="hsl(var(--primary))" radius={4} />
                    </BarChartComponent>
                </ChartContainer>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Monthly Earnings</CardTitle>
                <CardDescription>Your earnings from completed contracts over the past 6 months.</CardDescription>
            </CardHeader>
            <CardContent>
                 <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <LineChartComponent data={earningsData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} />
                        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${value/1000}k`}/>
                        <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                        <Line type="monotone" dataKey="earnings" stroke="hsl(var(--primary))" strokeWidth={2} dot={true} />
                    </LineChartComponent>
                 </ChartContainer>
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
