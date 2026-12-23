'use client';

import React, { useMemo, useState, useEffect } from 'react';
import Image from 'next/image';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Eye, EyeOff, User, Briefcase, Star, ArrowLeft, Loader2, ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';
import Link from 'next/link';
import { SieveLogo } from '@/components/icons';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { createUserWithEmailAndPassword, sendEmailVerification, signInWithPopup, GoogleAuthProvider, onAuthStateChanged, signInWithEmailAndPassword, User as AuthUser } from 'firebase/auth';
import { establishServerSession, signOutEverywhere } from '@/lib/session-client';
import { doc, setDoc, collection, query, where, getDocs, getDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { getNames, getCode } from 'country-list';
import PhoneInput, { isPossiblePhoneNumber } from 'react-phone-number-input';
import 'react-phone-number-input/style.css'
import { Checkbox } from '@/components/ui/checkbox';
import { Separator } from '@/components/ui/separator';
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


export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [formData, setFormData] = useState({ email: '', password: '' });
  const router = useRouter();
  const { toast } = useToast();


  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.id]: e.target.value });
  };
  
  const handleRedirect = (user: any, userData: any) => {
    if (!user.emailVerified) {
        toast({
            title: 'Email Not Verified',
            description: 'Please check your email to verify your account before logging in.',
            variant: 'destructive',
        });
        router.push(`/verify-email?email=${user.email}`);
        return;
    }

    const userType = userData.userType;

    if (userData.status === 'Pending') {
        toast({ title: 'Account Pending', description: 'Your account is pending approval. You will be notified via email once it is approved.' });
        signOutEverywhere().catch(error => console.error('Logout error:', error));
        return;
    }
    
    if (userData.profileCompleted) {
        if (userType === 'client') router.push('/client/dashboard');
        else if (userType === 'candidate') router.push('/professional/dashboard');
        else if (userType === 'reviewer') router.push('/reviewer/dashboard');
        else router.push(`/${userType}/dashboard`);
    } else {
        // Check if basic registration details are missing
        if (!userType || !userData.country || !userData.phone) {
             router.push(`/complete-registration?name=${encodeURIComponent(user.displayName || '')}&email=${encodeURIComponent(user.email || '')}`);
        } else {
            // Redirect to appropriate onboarding
            if (userType === 'client') router.push('/client/onboarding');
            else if (userType === 'candidate') router.push('/onboarding');
            else if (userType === 'reviewer') router.push('/reviewer-onboarding');
            else router.push('/');
        }
    }
    toast({ title: 'Success', description: 'Logged in successfully!' });
  };

  /** Starts the server session, then sends admins to the console. True when it has redirected. */
  const startSession = async (user: AuthUser): Promise<boolean> => {
    await establishServerSession(user);
    // Navigation only: the console checks the claim again on the server.
    const { claims } = await user.getIdTokenResult();
    if (claims.admin !== true) return false;
    router.push('/admin/dashboard');
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const userCredential = await signInWithEmailAndPassword(auth, formData.email, formData.password);
      const user = userCredential.user;
      if (await startSession(user)) return;
      
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);

      if (userDoc.exists()) {
        handleRedirect(user, userDoc.data());
      } else {
          toast({ 
              title: 'Finalizing Setup', 
              description: 'Account profile not found. Please complete your registration.'
          });
          
          router.push(`/complete-registration?name=${encodeURIComponent(user.displayName || '')}&email=${encodeURIComponent(user.email || '')}`);
      }

    } catch (error: any) {
      console.error('Login error:', error);
      if (error.code === 'auth/user-not-found' || error.code === 'auth/wrong-password') {
            toast({
                variant: 'destructive',
                title: 'Login Failed',
                description: 'Invalid email or password. Please try again.',
            });
        } else {
            toast({
                variant: 'destructive',
                title: 'Login Failed',
                description: error.message || 'An unexpected error occurred.',
            });
        }
    } finally {
      setIsLoading(false);
    }
  };
  
    // If you see an 'auth/unauthorized-domain' error for localhost, add 'localhost'
    // to the authorized domains list in your Firebase project's authentication settings.
    // Link: https://console.firebase.google.com/project/_/authentication/settings
    const handleGoogleSignIn = async () => {
        setIsGoogleLoading(true);
        const provider = new GoogleAuthProvider();

        provider.setCustomParameters({
            prompt: 'select_account'
        });

        try {
            const result = await signInWithPopup(auth, provider);
            const user = result.user;
            if (await startSession(user)) return;

            const userDocRef = doc(db, 'users', user.uid);
            let userDoc = await getDoc(userDocRef);

            if (userDoc.exists()) {
                // Existing user, normal redirect
                handleRedirect(user, userDoc.data());
            } else {
                // New user, create partial profile and redirect to completion page
                await setDoc(userDocRef, {
                    uid: user.uid,
                    name: user.displayName,
                    email: user.email,
                    profileCompleted: false, // Mark as incomplete
                    createdAt: new Date(),
                });

                toast({
                    title: 'Welcome!',
                    description: 'Just a few more steps to complete your profile.',
                });
                
                router.push(`/complete-registration?name=${encodeURIComponent(user.displayName || '')}&email=${encodeURIComponent(user.email || '')}`);
            }
        } catch (error: any) {
            console.error('Google Sign-In Error:', error);
            
            if (error.code === 'auth/popup-closed-by-user') {
                toast({
                    variant: 'destructive',
                    title: 'Sign-in Cancelled',
                    description: 'Please try again and complete the sign-in process.',
                });
            } else if (error.code === 'auth/popup-blocked') {
                toast({
                    variant: 'destructive',
                    title: 'Popup Blocked',
                    description: 'Please allow popups for this site and try again.',
                });
            } else {
                toast({
                    variant: 'destructive',
                    title: 'Google Sign-In Failed',
                    description: error.message || 'Could not sign in with Google. Please try again.',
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-background p-4 font-body">
       <div className="absolute top-8 left-8">
        <Link href="/">
          <SieveLogo width={120} height={28} />
        </Link>
      </div>
      <Card className="w-full max-w-md shadow-lg">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl font-headline">Welcome Back</CardTitle>
          <CardDescription>Log in to continue your journey with Sieve.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-6" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="you@example.com" required value={formData.email} onChange={handleChange} />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">Password</Label>
                <Link href="/forgot-password" className="text-sm text-accent hover:underline">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  required
                  value={formData.password} 
                  onChange={handleChange}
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
            <Button type="submit" className="w-full" disabled={isLoading || isGoogleLoading}>
              {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Log In
            </Button>
          </form>

           <div className="relative my-6">
                <Separator />
                <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-background px-2 text-sm text-muted-foreground">OR CONTINUE WITH</span>
            </div>

            <Button variant="outline" className="w-full" onClick={handleGoogleSignIn} disabled={isLoading || isGoogleLoading}>
                {isGoogleLoading ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                    <GoogleIcon />
                )}
                Sign in with Google
            </Button>

          <div className="mt-6 text-center text-sm">
            Don't have an account?{' '}
            <Link href="/signup" className="font-medium text-accent hover:underline">
              Sign up
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
