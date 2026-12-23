'use client';

import { useState, useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, ArrowRight, Edit2 } from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { useRouter } from 'next/navigation';
import { useReviewerOnboarding } from '@/context/ReviewerOnboardingContext';
import { getNames } from 'country-list';
import { DatePicker } from '@/components/ui/date-picker';
import { Timestamp } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

type PersonalDetails = {
    photoUrl: string;
    dob?: Date;
    country: string;
    address: string;
    aptSuite: string;
    zipCode: string;
    cityState: string;
};

export default function PersonalDetailsPage() {
    const { data, updateData, saveData, user } = useReviewerOnboarding();
    const router = useRouter();
    const { toast } = useToast();
    const [details, setDetails] = useState<PersonalDetails>(data.personalDetails);
    const photoInputRef = useRef<HTMLInputElement>(null);
    const [ageError, setAgeError] = useState<string | null>(null);

    useEffect(() => {
        setDetails(data.personalDetails);
    }, [data.personalDetails]);

    const checkAge = (birthDate?: Date) => {
        if (!birthDate) {
            setAgeError(null);
            return;
        }
        const today = new Date();
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) {
            age--;
        }
        if (age < 18) {
            setAgeError('You must be at least 18 years old to use Sieve.');
        } else {
            setAgeError(null);
        }
    };

    const handleUpdate = (field: keyof PersonalDetails, value: any) => {
        const newDetails = { ...details, [field]: value };
        setDetails(newDetails);
        if (field === 'dob') {
            checkAge(value);
        }
    };

    const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files && e.target.files[0]) {
            const file = e.target.files[0];
            const reader = new FileReader();
            reader.onloadend = () => {
                handleUpdate('photoUrl', reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const handleNext = async () => {
        if (ageError || !user) return;
        const nextStep = 13;
        const updates = { 
            personalDetails: {
                ...details,
                dob: details.dob,
            }, 
            onboardingStep: nextStep,
            profileCompleted: true,
            status: 'Pending'
        };
        updateData(updates);
        await saveData(updates);

        toast({
            title: 'Application Submitted!',
            description: "Your reviewer profile is pending approval.",
        });

        router.push('/reviewer-onboarding/success');
    };

    const handleBack = () => {
        router.push('/reviewer-onboarding/languages');
    };

    const countryNames = getNames();
    const isNextDisabled = !details.photoUrl || !details.dob || !details.country || !details.address || !details.cityState || !!ageError;

    return (
        <Card className="w-full max-w-4xl shadow-lg">
             <div className="p-6 border-b hidden md:block">
                <Progress value={(12 / 12) * 100} className="w-full h-2" />
            </div>
            <CardHeader>
                <h2 className="text-3xl font-bold font-headline">Just a few final details to secure your profile.</h2>
                <p className="text-muted-foreground">A professional photo enhances trust within the community. We require your personal details for payment and security purposes.</p>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div className="flex flex-col items-center gap-4">
                    <div className="relative">
                        <Avatar className="w-32 h-32 border-2 border-dashed">
                            <AvatarImage src={details.photoUrl} alt="User photo" data-ai-hint="person face" />
                            <AvatarFallback>U</AvatarFallback>
                        </Avatar>
                        <Button size="icon" variant="outline" className="absolute bottom-1 right-1 rounded-full bg-white h-8 w-8" onClick={() => photoInputRef.current?.click()}>
                            <Edit2 className="w-4 w-4" />
                        </Button>
                         <Input id="photo-upload" ref={photoInputRef} type="file" className="sr-only" accept="image/*" onChange={handlePhotoChange} />
                    </div>
                    <p className="text-sm text-muted-foreground text-center">Please upload a clear, professional headshot.</p>
                </div>
                <div className="md:col-span-2 grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                         <Label>Date of birth <span className="text-destructive">*</span></Label>
                         <DatePicker 
                            date={details.dob}
                            setDate={(date) => handleUpdate('dob', date)}
                            fromYear={1920}
                            toYear={new Date().getFullYear()}
                            useCustom={true}
                            maxDate={new Date().toISOString().split('T')[0]}
                         />
                         {ageError && <p className="text-sm text-destructive">{ageError}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="country">Country <span className="text-destructive">*</span></Label>
                        <Select onValueChange={(value) => handleUpdate('country', value)} value={details.country} required>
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
                     <div className="md:col-span-2 space-y-2">
                        <Label htmlFor="address">Address <span className="text-destructive">*</span></Label>
                        <Input id="address" placeholder="e.g., 123 Main St" value={details.address} onChange={(e) => handleUpdate('address', e.target.value)} required/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="aptSuite">Apt/Suite</Label>
                        <Input id="aptSuite" placeholder="Optional" value={details.aptSuite} onChange={(e) => handleUpdate('aptSuite', e.target.value)}/>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="zipCode">Zip code</Label>
                        <Input id="zipCode" placeholder="Optional" value={details.zipCode} onChange={(e) => handleUpdate('zipCode', e.target.value)}/>
                    </div>
                    <div className="md:col-span-2 space-y-2">
                        <Label htmlFor="cityState">City, State <span className="text-destructive">*</span></Label>
                        <Input id="cityState" placeholder="e.g., San Francisco, CA" value={details.cityState} onChange={(e) => handleUpdate('cityState', e.target.value)} required/>
                    </div>
                </div>
            </CardContent>
            <div className="flex justify-between p-6 border-t">
                <Button onClick={handleBack} variant="outline">
                    <ArrowLeft className="mr-2 h-4 w-4" /> Back
                </Button>
                <Button onClick={handleNext} disabled={isNextDisabled}>
                    Submit Application <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
            </div>
            <div className="px-6 pb-6 md:hidden">
                <Progress value={(12 / 12) * 100} className="w-full h-2" />
            </div>
        </Card>
    );
}
