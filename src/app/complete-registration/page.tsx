'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Briefcase, User, ShieldCheck } from 'lucide-react';
import { SieveLogo } from '@/components/icons';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { onAuthStateChanged, User as AuthUser } from 'firebase/auth';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { getNames, getCode } from 'country-list';
import PhoneInput, { isPossiblePhoneNumber, getCountryCallingCode } from 'react-phone-number-input';
import 'react-phone-number-input/style.css';

type UserType = 'client' | 'candidate' | 'reviewer' | null;

export default function CompleteProfilePage() {
    const [userType, setUserType] = useState<UserType>(null);
    const [formData, setFormData] = useState({
        country: '',
        phone: '',
    });
    const [isLoading, setIsLoading] = useState(false);
    const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
    const [userName, setUserName] = useState('');

    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    const countryNames = useMemo(() => getNames(), []);

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (user) => {
            if (user) {
                setCurrentUser(user);
                // Pre-fill from URL params or user object
                setUserName(searchParams.get('name') || user.displayName || '');

                // Check if profile is already complete to prevent re-completion
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    if (data.profileCompleted) {
                        router.push(`/${data.userType}/dashboard`);
                        return;
                    }

                    // Pre-fill fields if they exist in DB
                    if (data.userType) setUserType(data.userType);
                    if (data.country) setFormData(prev => ({ ...prev, country: data.country }));
                    if (data.phone) setFormData(prev => ({ ...prev, phone: data.phone }));
                }
            } else {
                router.push('/login');
            }
        });
        return () => unsubscribe();
    }, [router, searchParams]);

    const handleUpdate = (field: keyof typeof formData, value: string | undefined) => {
        if (field === 'country' && value) {
            const countryCode = getCode(value);
            let newPhone = formData.phone;
            if (countryCode) {
                try {
                    const callingCode = getCountryCallingCode(countryCode as any);
                    if (callingCode) {
                        newPhone = `+${callingCode}`;
                    }
                } catch (error) {
                    console.error('Error getting calling code:', error);
                }
            }
            setFormData(prev => ({ ...prev, country: value, phone: newPhone }));
        } else {
            setFormData(prev => ({ ...prev, [field]: value || '' }));
        }
    };

    const countryCode = useMemo(() => {
        return getCode(formData.country) as any;
    }, [formData.country]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser || !userType || !formData.country) {
            toast({ variant: 'destructive', title: 'Missing Information', description: 'Please fill out all required fields.' });
            return;
        }

        if (formData.phone && !isPossiblePhoneNumber(formData.phone)) {
            toast({ variant: 'destructive', title: 'Invalid Phone Number', description: 'Please enter a valid phone number.' });
            return;
        }
        
        setIsLoading(true);

        try {
            const userDocRef = doc(db, 'users', currentUser.uid);
            await updateDoc(userDocRef, {
                userType: userType,
                country: formData.country,
                phone: formData.phone,
                // profileCompleted remains false until onboarding is finished
            });
            
            toast({ title: 'Profile Complete!', description: `Welcome to Sieve! Let's get started.` });
            
            if (userType === 'client') router.push('/client/onboarding');
            else if (userType === 'candidate') router.push('/onboarding');
            else if (userType === 'reviewer') router.push('/reviewer-onboarding');
            else router.push('/');

        } catch (error: any) {
            console.error('Profile completion error:', error);
            toast({ variant: 'destructive', title: 'Error', description: 'Could not complete your profile. Please try again.' });
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 p-4 font-body">
            <div className="absolute top-8 left-8">
                <SieveLogo />
            </div>
            <Card className="w-full max-w-lg shadow-lg">
                <CardHeader className="text-center">
                    <CardTitle className="text-3xl font-headline">Complete Your Profile</CardTitle>
                    <CardDescription>Welcome, {userName}! Just a few more details to get you started.</CardDescription>
                </CardHeader>
                <CardContent>
                    <form className="space-y-6" onSubmit={handleSubmit}>
                        <div className="space-y-2">
                            <Label>Account Type</Label>
                            {userType ? (
                                <Input value={userType.charAt(0).toUpperCase() + userType.slice(1)} disabled />
                            ) : (
                                <Select onValueChange={(value) => setUserType(value as UserType)} value={userType || ''} required>
                                    <SelectTrigger>
                                        <SelectValue placeholder="Select your account type" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="client"><div className="flex items-center gap-2"><Briefcase/>Client</div></SelectItem>
                                        <SelectItem value="candidate"><div className="flex items-center gap-2"><User/>Candidate</div></SelectItem>
                                        <SelectItem value="reviewer"><div className="flex items-center gap-2"><ShieldCheck/>Reviewer</div></SelectItem>
                                    </SelectContent>
                                </Select>
                            )}
                        </div>

                         <div className="space-y-2">
                            <Label htmlFor="country">Country</Label>
                            <Select onValueChange={(value) => handleUpdate('country', value)} value={formData.country} required>
                                <SelectTrigger id="country">
                                    <SelectValue placeholder="Select your country" />
                                </SelectTrigger>
                                <SelectContent>
                                    {countryNames.map(name => (
                                        <SelectItem key={name} value={name}>{name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Phone Number</Label>
                            <PhoneInput
                                id="phone"
                                placeholder="Enter phone number"
                                value={formData.phone}
                                onChange={(value) => handleUpdate('phone', value)}
                                international
                                country={countryCode}
                                className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                            />
                        </div>

                        <Button type="submit" className="w-full" disabled={isLoading}>
                            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Finish Setup
                        </Button>
                    </form>
                </CardContent>
            </Card>
        </div>
    );
}
