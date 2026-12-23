
'use client';

import { useState, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs, getCountFromServer } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit, Briefcase, Mail, Phone, MapPin, Building, Globe } from 'lucide-react';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';

export default function ClientProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [hiringStats, setHiringStats] = useState({
      activeJobs: 0,
      totalHires: 0,
      totalSpent: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUserData(userDoc.data());
        }
        
        // Fetch hiring stats
        const jobsQuery = query(collection(db, 'jobs'), where('clientId', '==', user.uid));
        const jobsSnapshot = await getDocs(jobsQuery);
        
        const activeJobs = jobsSnapshot.docs.filter(doc => doc.data().status === 'open' || doc.data().status === 'under-review').length;
        const totalHires = jobsSnapshot.docs.filter(doc => doc.data().status === 'closed').length;

        const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', user.uid), where('type', '==', 'payment'));
        const transactionsSnapshot = await getDocs(transactionsQuery);
        let totalSpent = 0;
        transactionsSnapshot.forEach(doc => {
            totalSpent += Math.abs(doc.data().amount);
        });

        setHiringStats({ activeJobs, totalHires, totalSpent });

      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-full">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!userData) {
    return <div>User data not found.</div>;
  }

  const { name, email, personalDetails, companyDetails } = userData;

  return (
    <div className="space-y-8">
        <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold font-headline">My Profile</h1>
                <p className="text-muted-foreground">This is how your profile appears to others on the platform.</p>
            </div>
            <Button asChild>
                <Link href="/client/settings">
                    <Edit className="mr-2 h-4 w-4" />
                    Edit Profile
                </Link>
            </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-1 space-y-8">
                <Card>
                    <CardContent className="pt-6 flex flex-col items-center text-center">
                        <Avatar className="w-32 h-32 mb-4 border-4 border-primary">
                            <AvatarImage src={personalDetails?.photoUrl || "https://placehold.co/128x128.png"} alt={name} data-ai-hint="person portrait"/>
                            <AvatarFallback>{name?.[0]}</AvatarFallback>
                        </Avatar>
                        <h2 className="text-2xl font-bold">{name}</h2>
                        <p className="text-muted-foreground">{companyDetails?.name || 'No company specified'}</p>
                    </CardContent>
                    <Separator />
                     <CardContent className="pt-6 space-y-4 text-sm">
                        <div className="flex items-start gap-3"><Mail className="w-4 h-4 mt-1 text-muted-foreground" /> <span>{email}</span></div>
                        <div className="flex items-start gap-3"><Phone className="w-4 h-4 mt-1 text-muted-foreground" /> <span>{userData.phone || "Not provided"}</span></div>
                        <div className="flex items-start gap-3"><MapPin className="w-4 h-4 mt-1 text-muted-foreground" /> <span>{personalDetails?.cityState}, {personalDetails?.country}</span></div>
                    </CardContent>
                </Card>
            </div>
            <div className="lg:col-span-2 space-y-8">
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Building className="w-5 h-5 text-accent"/> Company Information</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <h3 className="font-semibold">Company Name</h3>
                            <p className="text-muted-foreground">{companyDetails?.name || 'N/A'}</p>
                        </div>
                        <div>
                            <h3 className="font-semibold">Website</h3>
                            <p className="text-muted-foreground">{companyDetails?.website ? <a href={companyDetails.website} target="_blank" rel="noreferrer noopener" className="text-accent hover:underline">{companyDetails.website}</a> : 'N/A'}</p>
                        </div>
                         <div>
                            <h3 className="font-semibold">About the Company</h3>
                            <p className="text-muted-foreground whitespace-pre-wrap">{companyDetails?.about || 'N/A'}</p>
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Globe className="w-5 h-5 text-accent"/> Hiring Activity</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4">
                       <div className="p-4 rounded-lg bg-muted/50">
                            <p className="text-sm text-muted-foreground">Active Jobs</p>
                            <p className="text-2xl font-bold">{hiringStats.activeJobs}</p>
                       </div>
                       <div className="p-4 rounded-lg bg-muted/50">
                            <p className="text-sm text-muted-foreground">Total Hires</p>
                            <p className="text-2xl font-bold">{hiringStats.totalHires}</p>
                       </div>
                       <div className="p-4 rounded-lg bg-muted/50 col-span-2">
                            <p className="text-sm text-muted-foreground">Total Spent</p>
                            <p className="text-2xl font-bold">${hiringStats.totalSpent.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                       </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    </div>
  );
}
