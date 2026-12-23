
'use client';

import { useEffect, useState, useRef } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Loader2, ArrowLeft, Mail, Phone, MapPin, Globe, Briefcase, Star, Building, Download, BookOpen, ExternalLink, GraduationCap } from 'lucide-react';
import { Separator } from '@/components/ui/separator';
import { SieveCvTemplate } from '@/components/SieveCvTemplate';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function AdminViewUserPage() {
    const params = useParams();
    const router = useRouter();
    const userId = params.userId as string;
    const [userData, setUserData] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const cvRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (!userId) return;
        const userDocRef = doc(db, 'users', userId);
        const unsubscribe = onSnapshot(userDocRef, (doc) => {
            if (doc.exists()) {
                setUserData({ id: doc.id, ...doc.data() });
            } else {
                // Handle user not found
            }
            setLoading(false);
        }, (error) => {
            console.error('Error in live query:', error);
            setLoading(false);
        });
        return () => unsubscribe();
    }, [userId]);

     const handleDownloadCv = async () => {
        if (!cvRef.current) return;
        const canvas = await html2canvas(cvRef.current, { scale: 2 });
        const data = canvas.toDataURL('image/png');

        const pdf = new jsPDF('p', 'mm', 'a4');
        const pdfWidth = pdf.internal.pageSize.getWidth();
        const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
        
        pdf.addImage(data, 'PNG', 0, 0, pdfWidth, pdfHeight);
        pdf.save(`${userData?.name?.replace(' ', '_')}_Sieve_CV.pdf`);
    };

    if (loading) {
        return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
    }

    if (!userData) {
        return <div className="text-center">User not found.</div>;
    }

    const { name, email, userType, status, personalDetails, companyDetails, profession, experienceLevel, bio, skills, cv } = userData;

    return (
        <div className="space-y-8 max-w-6xl mx-auto">
            <div className="flex justify-between items-start">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" onClick={() => router.back()}>
                        <ArrowLeft />
                    </Button>
                    <div>
                        <h1 className="text-3xl font-bold font-headline">{name}</h1>
                        <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                            <Badge variant="outline" className="capitalize">{userType}</Badge>
                            <Badge variant={status === 'Active' ? 'default' : 'destructive'}>{status}</Badge>
                        </div>
                    </div>
                </div>
                 {userType !== 'client' && cv && (
                     <Button variant="outline" onClick={handleDownloadCv}>
                        <Download className="mr-2 h-4 w-4" />
                        Download CV
                    </Button>
                 )}
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
                <div className="lg:col-span-1 space-y-8">
                     <Card>
                        <CardHeader>
                            <CardTitle>Contact Information</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                             <div className="flex items-start gap-3">
                                <Avatar className="w-10 h-10 mt-1">
                                    <AvatarImage src={personalDetails?.photoUrl} alt={name}  data-ai-hint="person portrait"/>
                                    <AvatarFallback>{name?.[0]}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold">{name}</p>
                                    <p className="text-muted-foreground">{email}</p>
                                </div>
                            </div>
                            <Separator/>
                            <div className="flex items-start gap-3"><Phone className="w-4 h-4 mt-1 text-muted-foreground" /> <span>{userData.phone || "Not provided"}</span></div>
                            <div className="flex items-start gap-3"><MapPin className="w-4 h-4 mt-1 text-muted-foreground" /> <span>{personalDetails?.cityState}, {personalDetails?.country}</span></div>
                        </CardContent>
                     </Card>
                     {userType !== 'client' && (
                        <>
                           <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><Star className="w-5 h-5 text-red-500"/> Skills</CardTitle>
                                </CardHeader>
                                <CardContent className="flex flex-wrap gap-2">
                                     {skills?.map((skill: any, index: number) => (
                                        <Badge key={index} variant="outline">{skill.name} ({skill.experience})</Badge>
                                    ))}
                                </CardContent>
                            </Card>
                            <Card>
                                <CardHeader>
                                    <CardTitle className="flex items-center gap-2"><BookOpen className="w-5 h-5 text-red-500"/> Bio</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <p className="text-muted-foreground whitespace-pre-wrap">{bio || 'N/A'}</p>
                                </CardContent>
                            </Card>
                        </>
                     )}
                </div>
                <div className="lg:col-span-2 space-y-8">
                     {userType === 'client' ? (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Building className="w-5 h-5 text-red-500"/> Company Information</CardTitle>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <h3 className="font-semibold">Company Name</h3>
                                    <p className="text-muted-foreground">{companyDetails?.name || 'N/A'}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold">Website</h3>
                                    <p className="text-muted-foreground">{companyDetails?.website ? <a href={companyDetails.website} target="_blank" rel="noreferrer noopener" className="text-red-500 hover:underline">{companyDetails.website}</a> : 'N/A'}</p>
                                </div>
                                <div>
                                    <h3 className="font-semibold">About the Company</h3>
                                    <p className="text-muted-foreground whitespace-pre-wrap">{companyDetails?.about || 'N/A'}</p>
                                </div>
                            </CardContent>
                        </Card>
                    ) : cv ? (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2"><Briefcase className="w-5 h-5 text-red-500"/> Sieve CV</CardTitle>
                                <CardDescription>Standardized CV generated from the user's profile information.</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="scale-90 origin-top-left">
                                    <SieveCvTemplate cvData={cv} cvRef={cvRef} onUpdate={() => {}} />
                                </div>
                            </CardContent>
                        </Card>
                    ) : (
                         <Card>
                            <CardHeader><CardTitle>No CV Data</CardTitle></CardHeader>
                            <CardContent><p className="text-muted-foreground">This user has not generated a Sieve CV yet.</p></CardContent>
                         </Card>
                    )}
                </div>
            </div>
        </div>
    )
}

    