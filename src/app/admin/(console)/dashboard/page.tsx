
'use client';

import { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Users, Briefcase, CreditCard, Activity, DollarSign, Loader2, FileText } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, XAxis, YAxis, Tooltip } from "recharts";
import { db } from '@/lib/firebase';
import { collection, getDocs, query, where, getCountFromServer } from 'firebase/firestore';

export default function AdminDashboardPage() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    totalUsers: 0,
    activeJobs: 0,
    totalRevenue: 0,
    platformActivity: 0
  });
  const [userDistribution, setUserDistribution] = useState([
    { name: "Clients", value: 0 },
    { name: "Candidates", value: 0 },
    { name: "Reviewers", value: 0 },
  ]);

  useEffect(() => {
    const fetchStats = async () => {
      setLoading(true);
      try {
        const usersSnapshot = await getDocs(collection(db, 'users'));
        const jobsSnapshot = await getDocs(query(collection(db, 'jobs'), where('status', '==', 'open')));
        const transactionsSnapshot = await getDocs(query(collection(db, 'transactions'), where('type', 'in', ['payment', 'commitment_fee'])));
        const applicationsSnapshot = await getCountFromServer(collection(db, 'applications'));
        
        const totalUsers = usersSnapshot.size;
        const activeJobs = jobsSnapshot.size;
        const platformActivity = applicationsSnapshot.data().count;

        let totalRevenue = 0;
        transactionsSnapshot.forEach(doc => {
          totalRevenue += Math.abs(doc.data().amount);
        });

        let clients = 0;
        let candidates = 0;
        let reviewers = 0;

        usersSnapshot.forEach(doc => {
          const userType = doc.data().userType?.toLowerCase();
          if (userType === 'client') clients++;
          else if (userType === 'candidate') candidates++;
          else if (userType === 'reviewer') reviewers++;
        });

        setStats(prev => ({ ...prev, totalUsers, activeJobs, totalRevenue, platformActivity }));
        setUserDistribution([
          { name: "Clients", value: clients },
          { name: "Candidates", value: candidates },
          { name: "Reviewers", value: reviewers },
        ]);

      } catch (error) {
        console.error("Error fetching admin dashboard stats:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Admin Dashboard</h1>
        <p className="text-muted-foreground">Platform overview and key metrics.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Users</CardTitle>
            <Users className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{stats.totalUsers}</div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Jobs</CardTitle>
            <Briefcase className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{stats.activeJobs}</div>}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
             {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">${stats.totalRevenue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</div>}
          </CardContent>
        </Card>
         <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Applications</CardTitle>
            <FileText className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            {loading ? <Loader2 className="h-6 w-6 animate-spin" /> : <div className="text-2xl font-bold">{stats.platformActivity}</div>}
          </CardContent>
        </Card>
      </div>

       <Card>
        <CardHeader>
          <CardTitle>User Distribution</CardTitle>
          <CardDescription>A breakdown of user types on the platform.</CardDescription>
        </CardHeader>
        <CardContent>
            {loading ? <div className="h-[300px] flex items-center justify-center"><Loader2 className="h-8 w-8 animate-spin" /></div> : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={userDistribution}>
                  <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false}/>
                  <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`}/>
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
        </CardContent>
       </Card>

    </div>
  );
}
