
'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { CheckCircle, DollarSign, Activity, Loader2 } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart as BarChartComponent, Line, LineChart as LineChartComponent, CartesianGrid, XAxis, YAxis, Tooltip } from "recharts";
import { auth, db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, getDocs } from 'firebase/firestore';
import { onAuthStateChanged, User } from 'firebase/auth';
import { format, differenceInHours } from 'date-fns';

const chartConfig = {
  reviews: {
    label: "Reviews",
    color: "hsl(var(--chart-1))",
  },
  earnings: {
     label: "Earnings",
     color: "hsl(var(--chart-2))",
  }
};


export default function ReviewerAnalyticsPage() {
  const [loading, setLoading] = React.useState(true);
  const [user, setUser] = React.useState<User | null>(null);
  const [stats, setStats] = React.useState({
      reviewsCompleted: 0,
      totalEarned: 0,
      avgReviewTime: 0
  });
  const [earningsData, setEarningsData] = React.useState<any[]>([]);
  const [reviewActivityData, setReviewActivityData] = React.useState<any[]>([]);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
        if (currentUser) {
            setUser(currentUser);
        } else {
            setLoading(false);
            // Optionally redirect to login
        }
    });
    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!user) return;
    
    setLoading(true);

    const fetchAnalytics = async () => {
        try {
            // Fetch review assignments
            const reviewsQuery = query(collection(db, 'reviewAssignments'), where('reviewerId', '==', user.uid), where('status', '==', 'Completed'));
            const reviewsSnapshot = await getDocs(reviewsQuery);
            const completedReviews = reviewsSnapshot.docs;
            const reviewsCompletedCount = completedReviews.length;

            // Calculate average review time
            let totalReviewHours = 0;
            completedReviews.forEach(doc => {
                const data = doc.data();
                if (data.assignedAt && data.completedAt) {
                    const hours = differenceInHours(data.completedAt.toDate(), data.assignedAt.toDate());
                    totalReviewHours += hours;
                }
            });
            const avgReviewTime = reviewsCompletedCount > 0 ? Math.round(totalReviewHours / reviewsCompletedCount) : 0;


            // Fetch transactions for earnings
            const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', user.uid), where('type', '==', 'review_fee'));
            const transactionsSnapshot = await getDocs(transactionsQuery);
            const transactions = transactionsSnapshot.docs.map(d => d.data());

            let totalEarned = 0;
            const monthlyEarnings: { [key: string]: number } = {};
            const monthlyReviews: { [key: string]: number } = {};

            transactions.forEach(t => {
                const amount = Math.abs(t.amount || 0);
                totalEarned += amount;
                const month = format(t.date.toDate(), 'MMM');
                monthlyEarnings[month] = (monthlyEarnings[month] || 0) + amount;
            });
            
            completedReviews.forEach(doc => {
                const data = doc.data();
                if (data.assignedAt) {
                    const month = format(data.assignedAt.toDate(), 'MMM');
                    monthlyReviews[month] = (monthlyReviews[month] || 0) + 1;
                }
            });
            
            const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            const last6Months = monthOrder.slice(-6); 
            
            const formattedEarnings = last6Months.map(month => ({
                month,
                earnings: monthlyEarnings[month] || 0,
            }));
            const formattedReviews = last6Months.map(month => ({
                month,
                reviews: monthlyReviews[month] || 0,
            }));

            setEarningsData(formattedEarnings);
            setReviewActivityData(formattedReviews);
            setStats({ reviewsCompleted: reviewsCompletedCount, totalEarned, avgReviewTime });

        } catch (error) {
            console.error("Error fetching reviewer analytics:", error);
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
        <p className="text-muted-foreground">Insights into your review activity and earnings.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Reviews Completed</CardTitle>
            <CheckCircle className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.reviewsCompleted}</div>
            <p className="text-xs text-muted-foreground">All time completed reviews</p>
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
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Review Time</CardTitle>
            <Activity className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">~{stats.avgReviewTime} hours</div>
            <p className="text-xs text-muted-foreground">From assignment to completion</p>
          </CardContent>
        </Card>
      </div>
      
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
         <Card>
            <CardHeader>
                <CardTitle>Monthly Earnings</CardTitle>
                <CardDescription>Your earnings from completed reviews over the past 6 months.</CardDescription>
            </CardHeader>
            <CardContent>
                 <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <LineChartComponent data={earningsData} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} />
                        <YAxis tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`}/>
                        <Tooltip content={<ChartTooltipContent indicator="dot" />} />
                        <Line type="monotone" dataKey="earnings" stroke="hsl(var(--primary))" strokeWidth={2} dot={true} />
                    </LineChartComponent>
                 </ChartContainer>
            </CardContent>
        </Card>
         <Card>
            <CardHeader>
                <CardTitle>Review Activity</CardTitle>
                <CardDescription>Number of reviews you completed per month.</CardDescription>
            </CardHeader>
            <CardContent>
                 <ChartContainer config={chartConfig} className="h-[300px] w-full">
                    <BarChartComponent data={reviewActivityData} margin={{ top: 5, right: 0, left: -20, bottom: 5 }}>
                        <CartesianGrid vertical={false} />
                        <XAxis dataKey="month" tickLine={false} axisLine={false} />
                         <YAxis tickLine={false} axisLine={false} />
                        <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                        <Bar dataKey="reviews" fill="hsl(var(--primary))" radius={4} />
                    </BarChartComponent>
                 </ChartContainer>
            </CardContent>
        </Card>
      </div>

    </div>
  );
}
