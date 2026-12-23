
'use client';

import { useState, useEffect, useRef } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User, updatePassword, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { doc, getDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useToast } from '@/hooks/use-toast';
import { Loader2, User as UserIcon, Lock, Bell, Briefcase, Edit2, Upload, Edit } from 'lucide-react';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import Link from 'next/link';
import { getNames } from 'country-list';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import PhoneInput from 'react-phone-number-input';
import 'react-phone-number-input/style.css';
import { DatePicker } from '@/components/ui/date-picker';
import { extractCv } from '@/ai/flows/extract-cv-flow';
import { extractCoverLetter } from '@/ai/flows/extract-cover-letter-flow';
import { useRouter } from 'next/navigation';

const readFileAsDataURI = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
};


export default function ReviewerSettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [userData, setUserData] = useState<any>({ personalDetails: {}, notificationSettings: {} });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [loadingStates, setLoadingStates] = useState({
    account: false,
    notifications: false
  });
  
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const { toast } = useToast();
  const router = useRouter();
  
  const photoInputRef = useRef<HTMLInputElement>(null);
  const cvInputRef = useRef<HTMLInputElement>(null);
  const bioInputRef = useRef<HTMLInputElement>(null);
  const [isProcessingCv, setIsProcessingCv] = useState(false);
  const [isProcessingBio, setIsProcessingBio] = useState(false);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const countryNames = getNames();


  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        setUser(user);
        const userDocRef = doc(db, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          const data = userDoc.data();
          if(data.personalDetails?.dob && typeof data.personalDetails.dob.toDate === 'function') {
            data.personalDetails.dob = data.personalDetails.dob.toDate();
          }
          setUserData({ personalDetails: {}, notificationSettings: {reviewOpportunities: true, paymentUpdates: true, news: false}, ...data });
          setPhotoPreview(data.personalDetails?.photoUrl || null);
        }
      }
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleProfileChange = (section: 'personalDetails' | 'topLevel' | 'notificationSettings', field: string, value: any) => {
    if (section === 'topLevel') {
        setUserData({ ...userData, [field]: value });
    } else {
        setUserData({ 
            ...userData, 
            [section]: { ...userData[section], [field]: value } 
        });
    }
  };
  
   const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setPhotoFile(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoPreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

   const handleCvUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsProcessingCv(true);
        try {
            const cvDataUri = await readFileAsDataURI(file);
            const result = await extractCv({ cvDataUri });
            
            await updateDoc(doc(db, 'users', user.uid), { cv: result });
            
            toast({ title: 'CV Updated', description: 'Your new CV has been processed. Preview your changes now.'});
            router.push('/reviewer/profile/edit/cv');
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to process your new CV.' });
        } finally {
            setIsProcessingCv(false);
        }
    };

    const handleBioUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file || !user) return;

        setIsProcessingBio(true);
        try {
            const bioDataUri = await readFileAsDataURI(file);
            const result = await extractCoverLetter({ coverLetterDataUri: bioDataUri });
            
            await updateDoc(doc(db, 'users', user.uid), { bio: result.sanitizedText });
            
            toast({ title: 'Bio Updated', description: 'Your new bio has been generated. Preview your changes now.'});
            router.push('/reviewer/profile/edit/bio');
        } catch (err) {
            console.error(err);
            toast({ variant: 'destructive', title: 'Error', description: 'Failed to process your document for the bio.' });
        } finally {
            setIsProcessingBio(false);
        }
    };


  const handleSave = async (section: 'account' | 'profile' | 'notifications') => {
    if (!user) return;
    setSaving(true);
    setLoadingStates(prev => ({ ...prev, [section]: true }));
    
    let dataToSave: any = {};
    let sectionName = section.charAt(0).toUpperCase() + section.slice(1);

    try {
        if (section === 'account') {
            dataToSave = { 
                name: userData.name,
                phone: userData.phone,
                personalDetails: {
                    ...userData.personalDetails,
                     dob: userData.personalDetails.dob ? Timestamp.fromDate(new Date(userData.personalDetails.dob)) : null,
                }
            };
            if (photoFile && photoPreview) {
                dataToSave.personalDetails.photoUrl = photoPreview;
            }
        } else if (section === 'notifications') {
             dataToSave = { notificationSettings: userData.notificationSettings };
        } else {
            toast({ variant: 'destructive', title: "Error", description: "Invalid section to save." });
            setSaving(false);
            return;
        }

        const userDocRef = doc(db, 'users', user.uid);
        await updateDoc(userDocRef, dataToSave);
        toast({ title: "Success", description: `${sectionName} settings updated successfully.` });
        if(section === 'account') setPhotoFile(null); // Reset file after successful save
    } catch (error) {
      console.error("Error updating settings:", error);
      toast({ variant: 'destructive', title: "Error", description: "Failed to update settings." });
    } finally {
      setSaving(false);
      setLoadingStates(prev => ({ ...prev, [section]: false }));
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !user.email) {
        toast({ variant: "destructive", title: "Authentication Error", description: "User not found. Please log in again." });
        return;
    }
    if (newPassword !== confirmPassword) {
        toast({ variant: 'destructive', title: "Error", description: "New passwords do not match." });
        return;
    }
    setPasswordSaving(true);
    
    try {
        const credential = EmailAuthProvider.credential(user.email, currentPassword);
        await reauthenticateWithCredential(user, credential);
        await updatePassword(user, newPassword);
        
        toast({ title: "Success", description: "Password updated successfully." });
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
    } catch (error: any) {
        console.error("Password change error:", error);
        let description = "An unexpected error occurred. Please try again.";
        if (error.code === 'auth/wrong-password') {
            description = "The current password you entered is incorrect. Please try again.";
        } else if (error.code === 'auth/too-many-requests') {
            description = "You've made too many attempts. Please try again later.";
        }
        toast({ variant: 'destructive', title: "Password Change Failed", description });
    } finally {
        setPasswordSaving(false);
    }
};


  if (loading) {
    return <div className="flex justify-center items-center h-full"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold font-headline">Settings</h1>
        <p className="text-muted-foreground">Manage your reviewer account and profile.</p>
      </div>

        <Accordion type="single" collapsible className="w-full space-y-4">
            <AccordionItem value="account">
                <AccordionTrigger>
                    <div className="flex items-center gap-3">
                        <UserIcon className="h-5 w-5" />
                        <h3 className="text-lg font-semibold">Account</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <Card className="border-t-0 rounded-t-none">
                        <CardHeader>
                            <CardDescription>Update your personal details here.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex flex-col md:flex-row items-start gap-6">
                                <div className="flex flex-col items-center gap-4">
                                     <div className="relative">
                                        <Avatar className="w-24 h-24">
                                            <AvatarImage src={photoPreview || undefined} alt="User avatar" />
                                            <AvatarFallback>{userData.name?.[0]}</AvatarFallback>
                                        </Avatar>
                                        <Button size="icon" variant="outline" className="absolute -bottom-2 -right-2 rounded-full h-8 w-8" onClick={() => photoInputRef.current?.click()}>
                                            <Edit2 className="w-4 w-4" />
                                            <span className="sr-only">Edit photo</span>
                                        </Button>
                                        <Input ref={photoInputRef} type="file" className="hidden" accept="image/*" onChange={handlePhotoChange} />
                                    </div>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full">
                                    <div className="space-y-1">
                                        <Label htmlFor="name">Full Name</Label>
                                        <Input id="name" value={userData.name || ''} onChange={(e) => handleProfileChange('topLevel', 'name', e.target.value)} />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="phone">Phone Number</Label>
                                        <PhoneInput id="phone" value={userData.phone || ''} onChange={(value) => handleProfileChange('topLevel', 'phone', value)} />
                                    </div>
                                    <div className="space-y-1">
                                        <Label>Date of Birth</Label>
                                        <DatePicker
                                            date={userData.personalDetails?.dob}
                                            setDate={(date) => handleProfileChange('personalDetails', 'dob', date)}
                                            fromYear={1920}
                                            toYear={new Date().getFullYear()}
                                            useCustom={true}
                                            maxDate={new Date().toISOString().split('T')[0]}
                                        />
                                    </div>
                                    <div className="space-y-1">
                                        <Label htmlFor="country">Country</Label>
                                        <Select value={userData.personalDetails?.country || ''} onValueChange={(value) => handleProfileChange('personalDetails', 'country', value)}>
                                            <SelectTrigger id="country"><SelectValue placeholder="Select Country" /></SelectTrigger>
                                            <SelectContent>{countryNames.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                                        </Select>
                                    </div>
                                     <div className="sm:col-span-2 space-y-1">
                                        <Label htmlFor="address">Address</Label>
                                        <Input id="address" value={userData.personalDetails?.address || ''} onChange={(e) => handleProfileChange('personalDetails', 'address', e.target.value)} />
                                    </div>
                                     <div className="space-y-1">
                                        <Label htmlFor="aptSuite">Apt/Suite</Label>
                                        <Input id="aptSuite" value={userData.personalDetails?.aptSuite || ''} onChange={(e) => handleProfileChange('personalDetails', 'aptSuite', e.target.value)} />
                                    </div>
                                     <div className="space-y-1">
                                        <Label htmlFor="cityState">City, State</Label>
                                        <Input id="cityState" value={userData.personalDetails?.cityState || ''} onChange={(e) => handleProfileChange('personalDetails', 'cityState', e.target.value)} />
                                    </div>
                                </div>
                            </div>
                        </CardContent>
                         <CardHeader>
                            <div className="flex justify-end">
                                <Button onClick={() => handleSave('account')} disabled={saving || loadingStates.account}>
                                    {loadingStates.account ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    {loadingStates.account ? 'Saving...' : 'Save Changes'}
                                </Button>
                            </div>
                        </CardHeader>
                    </Card>
                </AccordionContent>
            </AccordionItem>
            
            <AccordionItem value="profile">
                <AccordionTrigger>
                    <div className="flex items-center gap-3">
                        <Briefcase className="h-5 w-5" />
                        <h3 className="text-lg font-semibold">Profile</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                     <Card className="border-t-0 rounded-t-none">
                        <CardHeader>
                            <CardDescription>Manage the core components of your reviewer profile.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <p className="font-medium">Sieve Resume</p>
                                <div className="flex items-center gap-2">
                                     <input type="file" ref={cvInputRef} onChange={handleCvUpload} className="hidden" accept=".pdf,.doc,.docx" />
                                     <Button variant="outline" size="sm" onClick={() => cvInputRef.current?.click()} disabled={isProcessingCv}>
                                        {isProcessingCv ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                                        Upload New
                                    </Button>
                                    <Button asChild variant="outline" size="sm"><Link href="/reviewer/profile/edit/cv"><Edit className="mr-2 h-4 w-4" />Edit</Link></Button>
                                </div>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <p className="font-medium">Competence Bio</p>
                                <div className="flex items-center gap-2">
                                    <input type="file" ref={bioInputRef} onChange={handleBioUpload} className="hidden" accept=".pdf,.doc,.docx,.txt" />
                                    <Button variant="outline" size="sm" onClick={() => bioInputRef.current?.click()} disabled={isProcessingBio}>
                                        {isProcessingBio ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Upload className="mr-2 h-4 w-4" />}
                                        Upload New
                                    </Button>
                                    <Button asChild variant="outline" size="sm"><Link href="/reviewer/profile/edit/bio"><Edit className="mr-2 h-4 w-4" />Edit</Link></Button>
                                </div>
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <p className="font-medium">Areas of Expertise</p>
                                <Button asChild variant="outline" size="sm"><Link href="/reviewer/profile/edit/expertise"><Edit className="mr-2 h-4 w-4" />Edit</Link></Button>
                            </div>
                        </CardContent>
                    </Card>
                </AccordionContent>
            </AccordionItem>

            <AccordionItem value="password">
                <AccordionTrigger>
                     <div className="flex items-center gap-3">
                        <Lock className="h-5 w-5" />
                        <h3 className="text-lg font-semibold">Password</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <Card className="border-t-0 rounded-t-none">
                        <CardHeader>
                            <CardDescription>Manage your password and security settings.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <form onSubmit={handlePasswordChange} className="space-y-4">
                                <div className="space-y-1">
                                    <Label htmlFor="currentPassword">Current Password</Label>
                                    <Input id="currentPassword" type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="newPassword">New Password</Label>
                                    <Input id="newPassword" type="password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required />
                                </div>
                                <div className="space-y-1">
                                    <Label htmlFor="confirmPassword">Confirm New Password</Label>
                                    <Input id="confirmPassword" type="password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required />
                                </div>
                                <div className="flex justify-end">
                                    <Button type="submit" disabled={passwordSaving}>
                                        {passwordSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                        Change Password
                                    </Button>
                                </div>
                            </form>
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h3 className="font-medium">Two-Factor Authentication (2FA)</h3>
                                    <p className="text-sm text-muted-foreground">Add an extra layer of security to your account.</p>
                                </div>
                                <Switch />
                            </div>
                        </CardContent>
                    </Card>
                </AccordionContent>
            </AccordionItem>

            <AccordionItem value="notifications">
                 <AccordionTrigger>
                     <div className="flex items-center gap-3">
                        <Bell className="h-5 w-5" />
                        <h3 className="text-lg font-semibold">Notifications</h3>
                    </div>
                </AccordionTrigger>
                <AccordionContent>
                    <Card className="border-t-0 rounded-t-none">
                        <CardHeader>
                            <CardDescription>Choose what you want to be notified about.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-6">
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h3 className="font-medium">Review Opportunities</h3>
                                    <p className="text-sm text-muted-foreground">Receive emails about new review jobs that match your expertise.</p>
                                </div>
                                <Switch checked={userData.notificationSettings?.reviewOpportunities} onCheckedChange={(checked) => handleProfileChange('notificationSettings', 'reviewOpportunities', checked)} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h3 className="font-medium">Payment Updates</h3>
                                    <p className="text-sm text-muted-foreground">Get notified about your earnings and payouts.</p>
                                </div>
                                <Switch checked={userData.notificationSettings?.paymentUpdates} onCheckedChange={(checked) => handleProfileChange('notificationSettings', 'paymentUpdates', checked)} />
                            </div>
                            <div className="flex items-center justify-between rounded-lg border p-4">
                                <div>
                                    <h3 className="font-medium">Platform News</h3>
                                    <p className="text-sm text-muted-foreground">Receive updates about new features and announcements.</p>
                                </div>
                                <Switch checked={userData.notificationSettings?.news} onCheckedChange={(checked) => handleProfileChange('notificationSettings', 'news', checked)} />
                            </div>
                        </CardContent>
                         <CardHeader>
                            <div className="flex justify-end">
                                <Button onClick={() => handleSave('notifications')} disabled={saving || loadingStates.notifications}>
                                    {loadingStates.notifications ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                                    {loadingStates.notifications ? 'Saving...' : 'Save Notifications'}
                                </Button>
                            </div>
                        </CardHeader>
                    </Card>
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    </div>
  );
}

    