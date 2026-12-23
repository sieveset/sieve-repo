'use client';

import * as React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TrendingUp, Users, Clock, Loader2 } from "lucide-react";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { Bar, BarChart as BarChartComponent, Pie, PieChart as PieChartComponent, CartesianGrid, XAxis, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { differenceInDays, format } from 'date-fns';

const chartConfig = {
  spending: { label: "Spending", color: "hsl(var(--chart-1))" },
  'AI/ML & APP Development': { label: "AI/Software", color: "hsl(var(--chart-1))" },
  'Cybersecurity & Pen Testing': { label: "Cybersecurity", color: "hsl(var(--chart-2))" },
  'Design': { label: "Design", color: "hsl(var(--chart-3))" },
  'Other': { label: "Other", color: "hsl(var(--chart-4))" },
};

interface Job {
  id: string;
  status: string;
  createdAt?: Timestamp;
  hiredAt?: Timestamp;
  categories?: {
    main: string;
  };
  [key: string]: any;
}

export default function ClientAnalyticsPage() {
  const [user, setUser] = React.useState<User | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [stats, setStats] = React.useState({
    totalHires: 0,
    avgTimeToHire: 0,
    totalSpending: 0,
  });
  const [spendingData, setSpendingData] = React.useState<any[]>([]);
  const [hiresByCategoryData, setHiresByCategoryData] = React.useState<any[]>([]);

  React.useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      if (!currentUser) setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  React.useEffect(() => {
    if (!user) return;
    
    const fetchAnalytics = async () => {
      setLoading(true);
      try {
        const jobsQuery = query(collection(db, 'jobs'), where('clientId', '==', user.uid));
        const jobsSnapshot = await getDocs(jobsQuery);
        const jobs = jobsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job));

        const hiredJobs = jobs.filter(job => job.status === 'closed' || job.status === 'hired' || job.status === 'completed');
        const totalHires = hiredJobs.length;

        let totalHireTime = 0;
        let hiresWithTime = 0;
        for (const job of hiredJobs) {
            if (job.createdAt && job.hiredAt) {
                totalHireTime += differenceInDays(job.hiredAt.toDate(), job.createdAt.toDate());
                hiresWithTime++;
            }
        }
        const avgTimeToHire = hiresWithTime > 0 ? Math.round(totalHireTime / hiresWithTime) : 0;

        // Fetch transactions to calculate spending
        const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', user.uid), where('type', 'in', ['payment', 'commitment_fee']));
        const transactionsSnapshot = await getDocs(transactionsQuery);
        const transactions = transactionsSnapshot.docs.map(doc => doc.data());

        let totalSpending = 0;
        const spendingByMonth: { [key: string]: number } = {};
        transactions.forEach(t => {
            const amount = Math.abs(t.amount);
            totalSpending += amount;
            const month = format(t.date.toDate(), 'MMM');
            spendingByMonth[month] = (spendingByMonth[month] || 0) + amount;
        });

        const hiresByCategory: { [key: string]: number } = {};
        hiredJobs.forEach(job => {
            const category = job.categories?.main || 'Other';
            hiresByCategory[category] = (hiresByCategory[category] || 0) + 1;
        });
        
        setStats({ totalHires, avgTimeToHire, totalSpending });
        
        const monthOrder = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
        const formattedSpending = monthOrder.map(month => ({
            month,
            spending: spendingByMonth[month] || 0,
        })).filter(d => d.spending > 0);

        setSpendingData(formattedSpending);
        
        const categoryFillMap: { [key: string]: string } = {
            'AI/ML & APP Development': 'var(--color-AI/ML & APP Development)',
            'Cybersecurity & Pen Testing': 'var(--color-Cybersecurity & Pen Testing)',
            'Design': 'var(--color-Design)',
            'Other': 'var(--color-Other)'
        };
        setHiresByCategoryData(Object.entries(hiresByCategory).map(([category, value]) => ({
            category,
            value,
            fill: categoryFillMap[category] || 'var(--color-default)',
        })));

      } catch (error) {
        console.error("Error fetching client analytics:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAnalytics();
  }, [user]);

  if (loading) {
    return <div className="flex items-center justify-center h-64"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Hiring Analytics</h1>
        <p className="text-muted-foreground">Insights into your hiring activity and spending.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Hires</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalHires}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg. Time to Hire</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.avgTimeToHire} days</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Spending</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${stats.totalSpending.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>
            <p className="text-xs text-muted-foreground">All time spending</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
        <Card className="lg:col-span-3">
          <CardHeader>
            <CardTitle>Monthly Spending Overview</CardTitle>
            <CardDescription>Your spending on professional over time.</CardDescription>
          </CardHeader>
          <CardContent>
            <ChartContainer config={chartConfig} className="h-[300px] w-full">
                <BarChartComponent data={spendingData} margin={{ top: 5, right: 0, left: 0, bottom: 5 }}>
                    <CartesianGrid vertical={false} />
                    <XAxis dataKey="month" tickLine={false} axisLine={false} tickMargin={8} />
                     <Tooltip cursor={false} content={<ChartTooltipContent indicator="dot" />} />
                    <Bar dataKey="spending" fill="hsl(var(--primary))" radius={4} />
                </BarChartComponent>
            </ChartContainer>
          </CardContent>
        </Card>
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Hires by Category</CardTitle>
            <CardDescription>Breakdown of your hires by professional category.</CardDescription>
          </CardHeader>
           <CardContent className="flex items-center justify-center">
             <ChartContainer config={chartConfig} className="h-[300px]">
                <PieChartComponent>
                    <Tooltip content={<ChartTooltipContent nameKey="category" />} />
                    <Pie data={hiresByCategoryData} dataKey="value" nameKey="category" />
                </PieChartComponent>
             </ChartContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}