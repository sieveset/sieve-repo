
'use client';

import { useState, useEffect } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, collection, query, where, getDocs, getCountFromServer } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, Edit, Briefcase, Mail, Phone, MapPin, BookOpen, Star, Award, Link as LinkIcon, FileJson } from 'lucide-react';
import Link from 'next/link';
import { Separator } from '@/components/ui/separator';

export default function ProfessionalProfilePage() {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>(null);
  const [jobStats, setJobStats] = useState({
      jobsCompleted: 0,
      totalEarned: 0,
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
        
        // Fetch job stats more efficiently
        const appsQuery = query(collection(db, 'applications'), where('userId', '==', user.uid));
        const completedQuery = query(appsQuery, where('status', '==', 'completed'));
        
        const completedSnapshot = await getCountFromServer(completedQuery);
        const jobsCompleted = completedSnapshot.data().count;

        const transactionsQuery = query(collection(db, 'transactions'), where('userId', '==', user.uid), where('type', '==', 'earning'));
        const transactionsSnapshot = await getDocs(transactionsQuery);
        let totalEarned = 0;
        transactionsSnapshot.forEach(doc => {
            totalEarned += Math.abs(doc.data().amount);
        });

        setJobStats({ jobsCompleted, totalEarned });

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

  const { name, email, personalDetails, profession, experienceLevel, bio, skills, portfolio } = userData;

  return (
    <div className="space-y-8">
        <div className="flex justify-between items-start">
            <div>
                <h1 className="text-3xl font-bold font-headline">My Profile</h1>
                <p className="text-muted-foreground">This is your public-facing profile. Keep it up-to-date.</p>
            </div>
            <Button asChild>
                <Link href="/professional/settings">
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
                        <p className="text-muted-foreground">{profession}</p>
                        <Badge variant="outline" className="mt-2 capitalize">{experienceLevel}</Badge>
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
                        <CardTitle className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-accent"/> Competence Bio</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground whitespace-pre-wrap">{bio || 'You have not set a bio yet.'}</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Star className="w-5 h-5 text-accent"/> Skills</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                        {skills && skills.length > 0 ? skills.map((skill: any, index: number) => (
                            <Badge key={index} variant="default">{skill.name} <span className="text-primary-foreground/70 ml-1.5">({skill.experience})</span></Badge>
                        )) : <p className="text-sm text-muted-foreground">No skills added yet.</p>}
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Briefcase className="w-5 h-5 text-accent"/> Portfolio</CardTitle>
                    </CardHeader>
                     <CardContent className="space-y-3">
                        {portfolio?.length > 0 ? portfolio.map((item: any, index: number) => (
                                <div key={index} className="flex items-center gap-3 p-3 bg-muted/50 rounded-md">
                                {item.type === 'link' ? <LinkIcon className="h-5 w-5 text-muted-foreground" /> : <FileJson className="h-5 w-5 text-muted-foreground" />}
                                <a href={item.value} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:underline truncate">
                                    {item.fileName || item.value}
                                </a>
                            </div>
                        )) : (
                            <p className="text-sm text-muted-foreground">No portfolio items have been added.</p>
                        )}
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Award className="w-5 h-5 text-accent"/> Work Activity</CardTitle>
                    </CardHeader>
                    <CardContent className="grid grid-cols-2 gap-4">
                       <div className="p-4 rounded-lg bg-muted/50">
                            <p className="text-sm text-muted-foreground">Jobs Completed</p>
                            <p className="text-2xl font-bold">{jobStats.jobsCompleted}</p>
                       </div>
                       <div className="p-4 rounded-lg bg-muted/50">
                            <p className="text-sm text-muted-foreground">Total Earned</p>
                            <p className="text-2xl font-bold">${jobStats.totalEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
                       </div>
                    </CardContent>
                </Card>

            </div>
        </div>
    </div>
  );
}
