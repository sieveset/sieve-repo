'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Briefcase, User, ShieldCheck, Eye, EyeOff, ArrowLeft, Search } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import { useRouter, useSearchParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { createUserWithEmailAndPassword, sendEmailVerification, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, User as AuthUser } from 'firebase/auth';
import { establishServerSession, signOutEverywhere } from '@/lib/session-client';
import { doc, setDoc, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { getNames, getCode } from 'country-list';
import PhoneInput, { isPossiblePhoneNumber, getCountryCallingCode } from 'react-phone-number-input';
import 'react-phone-number-input/style.css'
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useTheme } from 'next-themes';


const GoogleIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">
        <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
        <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
        <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
        <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
        <path d="M1 1h22v22H1z" fill="none"/>
    </svg>
);


type UserType = 'client' | 'candidate' | 'reviewer' | null;

const UserTypeCard = ({ icon, title, description, selected, onClick }: { icon: React.ReactNode, title: string, description: string, selected: boolean, onClick: () => void }) => (
  <Card
    className={cn(
      "cursor-pointer transition-all duration-200",
      selected ? "border-accent ring-2 ring-accent" : "hover:shadow-md"
    )}
    onClick={onClick}
  >
    <CardHeader className="flex flex-row items-center gap-4">
      {icon}
      <CardTitle className="text-xl font-headline">{title}</CardTitle>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-gray-500">{description}</p>
    </CardContent>
  </Card>
);

const SignupStep1 = ({ onSelectUserType, onGoogleSignUp, isGoogleLoading, currentUser }: { onSelectUserType: (userType: UserType) => void, onGoogleSignUp: (userType: UserType) => void, isGoogleLoading: boolean, currentUser: AuthUser | null }) => {
  const [selectedType, setSelectedType] = useState<UserType>(null);

  const handleSelect = (userType: UserType) => {
    setSelectedType(userType);
  };
  
  const handleContinue = () => {
    if (selectedType) {
      onSelectUserType(selectedType);
    }
  };

  const handleGoogleClick = async () => {
      if (selectedType) {
        await onGoogleSignUp(selectedType);
      }
  }

  return (
    <Card className="w-full max-w-2xl shadow-lg">
      <CardHeader className="text-center">
        <CardTitle className="text-3xl font-headline">Join Sieve</CardTitle>
        <CardDescription>First, tell us what you're looking for.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <UserTypeCard
            icon={<Briefcase className="w-8 h-8 text-accent" />}
            title="I'm a Client"
            description="Hire candidates for your projects."
            selected={selectedType === 'client'}
            onClick={() => handleSelect('client')}
          />
          <UserTypeCard
            icon={<User className="w-8 h-8 text-accent" />}
            title="I'm a Candidate"
            description="Find work and showcase your skills."
            selected={selectedType === 'candidate'}
            onClick={() => handleSelect('candidate')}
          />
          <UserTypeCard
            icon={<ShieldCheck className="w-8 h-8 text-accent" />}
            title="I'm a Reviewer"
            description="Evaluate and verify the skills of candidates."
            selected={selectedType === 'reviewer'}
            onClick={() => handleSelect('reviewer')}
          />
        </div>
        <Button onClick={handleContinue} disabled={!selectedType} className="w-full">
          Continue {currentUser ? '' : 'with Email'}
        </Button>
        {!currentUser && (
          <>
            <div className="relative my-4">
                <Separator />
                <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-background px-2 text-sm text-muted-foreground">OR</span>
            </div>
            <Button variant="outline" className="w-full" onClick={handleGoogleClick} disabled={!selectedType || isGoogleLoading}>
                {isGoogleLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <GoogleIcon />
                )}
                Continue with Google
            </Button>
            <div className="mt-4 text-center text-sm">
              Already have an account?{' '}
              <Link href="/login" className="font-medium text-accent hover:underline">
                Log in
              </Link>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
};

const SignupStep2 = ({ userType, onBack, currentUser }: { userType: UserType, onBack: () => void, currentUser: AuthUser | null }) => {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [agreedToTerms, setAgreedToTerms] = useState(false);
    const [formData, setFormData] = useState({
      name: currentUser?.displayName || '',
      email: currentUser?.email || '',
      country: '',
      phone: '',
      password: '',
      confirmPassword: ''
    });
    const router = useRouter();
    const { toast } = useToast();
      const [countrySearch, setCountrySearch] = useState('');
    const countryNames = useMemo(() => getNames(), []);

    const filteredCountries = useMemo(() =>
        countryNames.filter(name =>
            name.toLowerCase().includes(countrySearch.toLowerCase())
        ),
    [countryNames, countrySearch]);

    React.useEffect(() => {
      if (currentUser) {
        setFormData(prev => ({
          ...prev,
          name: currentUser.displayName || prev.name,
          email: currentUser.email || prev.email
        }));
      }
    }, [currentUser]);

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      setFormData({ ...formData, [e.target.id]: e.target.value });
    };

    const handleCountryChange = (value: string) => {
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
        setFormData({ ...formData, country: value, phone: newPhone });
    }

    const handlePhoneChange = (value: string | undefined) => {
        setFormData({ ...formData, phone: value || '' });
    }

    const createUserDocument = async (user: any, sendVerification: boolean = false) => {
        const userDataForDb = {
            uid: user.uid,
            name: formData.name,
            email: formData.email,
            country: formData.country,
            phone: formData.phone,
            userType: userType,
            profileCompleted: false,
            createdAt: new Date(),
        };
        await setDoc(doc(db, "users", user.uid), userDataForDb);
        
        if (sendVerification) {
            await sendEmailVerification(user);
        }

        toast({ title: 'Account Created!', description: 'A verification email has been sent to your address.' });
        router.push(`/verify-email?email=${formData.email}`);
    };


    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);

        if (!currentUser && formData.password !== formData.confirmPassword) {
            toast({ variant: 'destructive', title: 'Error', description: 'Passwords do not match.' });
            setIsLoading(false);
            return;
        }

        if (formData.phone && !isPossiblePhoneNumber(formData.phone)) {
             toast({ variant: 'destructive', title: 'Error', description: 'Please enter a valid phone number.' });
            setIsLoading(false);
            return;
        }

        try {
            if (currentUser) {
                await createUserDocument(currentUser, !currentUser.emailVerified);
            } else {
                const userCredential = await createUserWithEmailAndPassword(auth, formData.email, formData.password);
                await establishServerSession(userCredential.user);
                await createUserDocument(userCredential.user, true);
            }

        } catch (error: any) {
            console.error('Signup error:', error);
            if (error.code === 'auth/email-already-in-use') {
                toast({
                    variant: 'destructive',
                    title: 'Account Exists',
                    description: "An account with this email already exists. Please log in.",
                });
                router.push('/login');
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Signup Failed',
                    description: error.message || 'An unexpected error occurred. Please try again.',
                });
            }
        } finally {
            setIsLoading(false);
        }
    };

    const countryCode = useMemo(() => {
        return getCode(formData.country) as any;
    }, [formData.country]);

    return (
        <Card className="w-full max-w-md shadow-lg">
            <CardHeader>
                 <div className="relative flex items-center justify-center">
                    <Button variant="ghost" size="icon" onClick={onBack} className="absolute left-0 h-8 w-8">
                        <ArrowLeft className="h-5 w-5" />
                    </Button>
                    <div className="text-center">
                        <CardTitle className="text-xl font-headline capitalize">Create {userType} Account</CardTitle>
                        <CardDescription>Complete the form to get started.</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <form className="space-y-4" onSubmit={handleSubmit}>
                    <div className="space-y-2">
                        <Label htmlFor="name">Full Name</Label>
                        <Input id="name" placeholder="John Doe" required onChange={handleChange} value={formData.name} />
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" type="email" placeholder="you@example.com" required onChange={handleChange} value={formData.email} disabled={!!currentUser} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="country">Country</Label>
                        <Select onValueChange={handleCountryChange} value={formData.country} required>
                            <SelectTrigger id="country">
                                <SelectValue placeholder="Select your country" />
                            </SelectTrigger>
                            <SelectContent>
                                <div className="p-2">
                                    <div className="relative">
                                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                        <Input
                                            placeholder="Search country..."
                                            className="pl-8"
                                            value={countrySearch}
                                            onChange={(e) => setCountrySearch(e.target.value)}
                                            onMouseDown={(e) => e.preventDefault()}
                                        />
                                    </div>
                                </div>
                                <ScrollArea className="h-[200px]">
                                    {filteredCountries.map(name => (
                                        <SelectItem key={name} value={name}>{name}</SelectItem>
                                    ))}
                                </ScrollArea>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="phone">Phone Number</Label>
                        <PhoneInput
                            id="phone"
                            placeholder="Enter phone number"
                            value={formData.phone}
                            onChange={handlePhoneChange}
                            international
                            country={countryCode}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                        />
                    </div>
                    {!currentUser && (
                        <>
                            <div className="space-y-2">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="••••••••"
                                    required
                                    onChange={handleChange}
                                    value={formData.password}
                                    />
                                    <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute inset-y-0 right-0 h-full px-3"
                                    onClick={() => setShowPassword(!showPassword)}
                                    >
                                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    <span className="sr-only">{showPassword ? 'Hide password' : 'Show password'}</span>
                                    </Button>
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="confirmPassword">Confirm Password</Label>
                                <div className="relative">
                                    <Input
                                    id="confirmPassword"
                                    type={showConfirmPassword ? "text" : "password"}
                                    placeholder="••••••••"
                                    required
                                    onChange={handleChange}
                                    value={formData.confirmPassword}
                                    />
                                    <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute inset-y-0 right-0 h-full px-3"
                                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                    >
                                    {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                    <span className="sr-only">{showConfirmPassword ? 'Hide password' : 'Show password'}</span>
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                    <div className="flex items-center space-x-2">
                        <Checkbox id="terms" checked={agreedToTerms} onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)} />
                        <label
                            htmlFor="terms"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                        >
                            I agree to the{' '}
                            <Link href="/terms-of-service" target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">
                                Sieve Terms and Conditions
                            </Link>
                        </label>
                    </div>
                    <Button type="submit" className="w-full" disabled={isLoading || !agreedToTerms}>
                        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        {currentUser ? 'Complete Setup' : 'Create Account'}
                    </Button>
                </form>
            </CardContent>
        </Card>
    );
};


export default function SignupPage() {
  const [step, setStep] = useState(1);
  const [userType, setUserType] = useState<UserType>(null);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
        if (user) {
            const userDocRef = doc(db, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);
            if (userDoc.exists() && userDoc.data().profileCompleted) {
                // If user is logged in and profile is complete, redirect to their dashboard
                router.push(`/${userDoc.data().userType}/dashboard`);
            } else {
                // User is logged in but profile is not complete, stay on signup to finish it
                setCurrentUser(user);
            }
        } else {
            // No user is logged in
            setCurrentUser(null);
        }
    });
    return () => unsubscribe();
  }, [router]);

  const handleSelectUserType = (type: UserType) => {
    setUserType(type);
    setStep(2);
  };
  
  const handleBack = () => {
    // If the user was partially signed in with Google, sign them out to allow a clean switch
    if (currentUser && currentUser.providerData.some(p => p.providerId === 'google.com')) {
      signOutEverywhere().then(() => {
        toast({ title: "Signed Out", description: "You can now sign up with a different method." });
      }).catch(error => console.error('Logout error:', error));
    }
    setStep(1);
    setUserType(null);
  }

  const handleGoogleSignUp = async (selectedType: UserType) => {
    if (!selectedType) {
        toast({
            variant: 'destructive',
            title: 'User Type Required',
            description: 'Please select a user type before signing up with Google.',
        });
        return;
    }

    setIsGoogleLoading(true);
    const provider = new GoogleAuthProvider();
    
    provider.setCustomParameters({
      prompt: 'select_account'
    });
    
    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        await establishServerSession(user);

        const userDocRef = doc(db, 'users', user.uid);
        let userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
             const userData = userDoc.data();
             
             if (userData.userType === 'reviewer' && userData.status === 'Pending') {
                toast({
                    title: 'Application Pending',
                    description: 'Your reviewer application is still under review. You will be notified upon approval.'
                });
                await signOutEverywhere();
                setIsGoogleLoading(false);
                return;
             }

             if (userData.profileCompleted) {
                toast({ title: 'Welcome Back!', description: 'You have been successfully logged in.' });
                if (userData.userType === 'client') router.push('/client/dashboard');
                else if (userData.userType === 'candidate') router.push('/professional/dashboard');
                else if (userData.userType === 'reviewer') router.push('/reviewer/dashboard');
                else router.push('/');
             } else {
                 router.push(`/complete-registration?userType=${selectedType}`);
             }
        } else {
            const userDataForDb = {
                uid: user.uid,
                name: user.displayName,
                email: user.email,
                country: '', 
                phone: user.phoneNumber || '',
                userType: selectedType,
                profileCompleted: false,
                createdAt: new Date(),
            };
            await setDoc(userDocRef, userDataForDb);
            
            toast({ title: 'Success', description: 'Account created! Let\'s complete your profile.' });
            
            router.push(`/complete-registration?userType=${selectedType}`);
        }
    } catch (error: any) {
        console.error('Google Sign-Up Error:', error);
        
        if (error.code === 'auth/popup-closed-by-user') {
            toast({
                variant: 'destructive',
                title: 'Sign-up Cancelled',
                description: 'Please try again and complete the sign-up process.',
            });
        } else if (error.code === 'auth/popup-blocked') {
            toast({
                variant: 'destructive',
                title: 'Popup Blocked',
                description: 'Please allow popups for this site and try again.',
            });
        } else if (error.code === 'auth/account-exists-with-different-credential') {
            toast({
                variant: 'destructive',
                title: 'Account Exists',
                description: 'An account already exists with this email address. Please sign in with your original method.',
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Google Sign-Up Failed',
                description: error.message || 'Could not sign up with Google. Please try again.',
            });
        }
    } finally {
        setIsGoogleLoading(false);
    }
  };


  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background p-4 font-body">
      <div className="w-full max-w-2xl px-4 pt-8 pb-4 md:absolute md:top-8 md:left-8 md:p-0">
        <Link href="/">
            <SieveLogo width={120} height={28} className="mx-auto md:mx-0" />
        </Link>
      </div>
      {step === 1 && <SignupStep1 onSelectUserType={handleSelectUserType} onGoogleSignUp={handleGoogleSignUp} isGoogleLoading={isGoogleLoading} currentUser={currentUser} />}
      {step === 2 && <SignupStep2 userType={userType} onBack={handleBack} currentUser={currentUser}/>}
    </div>
  );
}
