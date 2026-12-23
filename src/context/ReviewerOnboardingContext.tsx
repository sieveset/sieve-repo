'use client';

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { auth, db } from '@/lib/firebase';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { useRouter } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { SieveCvData } from '@/components/SieveCvTemplate';
import { Loader2 } from 'lucide-react';

// --- TYPE DEFINITIONS ---

type Language = {
  name: string;
  proficiency: string;
};

type PortfolioItem = {
    type: 'link' | 'file';
    value: string;
    fileName?: string;
}

type PersonalDetails = {
    photoUrl: string;
    dob?: Date;
    country: string;
    address: string;
    aptSuite: string;
    zipCode: string;
    cityState: string;
};

type Skill = {
  name: string;
  experience: string;
};

type ServiceOfferings = {
  [key: string]: string[];
};

export interface OnboardingData {
  name?: string;
  onboardingStep: number;
  profession: string;
  experienceLevel: string;
  serviceOfferings: ServiceOfferings;
  skills: Skill[];
  bio: string;
  languages: Language[];
  personalDetails: PersonalDetails;
  cv?: SieveCvData | null;
  portfolio: PortfolioItem[];
  profileCompleted: boolean;
}

interface ReviewerOnboardingContextType {
  data: OnboardingData;
  setData: React.Dispatch<React.SetStateAction<OnboardingData>>;
  updateData: (updates: Partial<OnboardingData>) => void;
  saveData: (updates: Partial<OnboardingData>) => Promise<void>;
  loading: boolean;
  user: User | null;
}

// --- INITIAL STATE ---

export const initialOnboardingData: OnboardingData = {
  onboardingStep: 1,
  profession: '',
  experienceLevel: '',
  serviceOfferings: {},
  skills: [],
  bio: '',
  languages: [{ name: 'English', proficiency: 'Native' }],
  portfolio: [],
  personalDetails: {
      photoUrl: '',
      dob: undefined,
      country: '',
      address: '',
      aptSuite: '',
      zipCode: '',
      cityState: '',
  },
  cv: null,
  profileCompleted: false,
};

// --- CONTEXT ---

const ReviewerOnboardingContext = createContext<ReviewerOnboardingContextType | undefined>(undefined);

// --- PROVIDER COMPONENT ---

export const ReviewerOnboardingProvider = ({ children }: { children: ReactNode }) => {
    const [data, setData] = useState<OnboardingData>(initialOnboardingData);
    const [user, setUser] = useState<User | null>(null);
    const [loading, setLoading] = useState(true);
    const { toast } = useToast();
    const router = useRouter();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
            if (currentUser) {
                setUser(currentUser);
                const userDocRef = doc(db, 'users', currentUser.uid);
                const userDoc = await getDoc(userDocRef);
                if (userDoc.exists()) {
                    const dbData = userDoc.data();
                    if (dbData.profileCompleted && dbData.status === 'Active') {
                        router.replace('/reviewer/dashboard');
                        return;
                    }
                    setData(prev => ({
                        ...prev,
                        ...dbData,
                        onboardingStep: dbData.onboardingStep || 1,
                        personalDetails: {
                            ...initialOnboardingData.personalDetails,
                            ...dbData.personalDetails,
                            country: dbData.country || dbData.personalDetails?.country,
                            photoUrl: dbData.personalDetails?.photoUrl || currentUser.photoURL,
                            dob: dbData.personalDetails?.dob?.toDate()
                        },
                        languages: dbData.languages || initialOnboardingData.languages,
                        portfolio: dbData.portfolio || [],
                    }));
                }
            } else {
                router.push('/login');
            }
            setLoading(false);
        });
        return () => unsubscribe();
    }, [router]);

    const updateData = useCallback((updates: Partial<OnboardingData>) => {
        setData(prevData => ({ ...prevData, ...updates }));
    }, []);

    const saveData = useCallback(async (updates: Partial<OnboardingData>) => {
        if (!user) {
            toast({ variant: 'destructive', title: 'Error', description: 'You are not logged in.' });
            return;
        }
        try {
            const userDocRef = doc(db, 'users', user.uid);
            await setDoc(userDocRef, updates, { merge: true });
        } catch (error) {
            console.error("Error saving data:", error);
            toast({ variant: 'destructive', title: 'Save Failed', description: 'Could not save your progress.' });
        }
    }, [user, toast]);

    const value = { data, setData, updateData, saveData, loading, user };

    return (
        <ReviewerOnboardingContext.Provider value={value}>
            {!loading ? children : (
                <div className="flex min-h-screen items-center justify-center">
                    <Loader2 className="h-16 w-16 animate-spin text-accent" />
                </div>
            )}
        </ReviewerOnboardingContext.Provider>
    );
};

// --- CUSTOM HOOK ---

export const useReviewerOnboarding = () => {
    const context = useContext(ReviewerOnboardingContext);
    if (context === undefined) {
        throw new Error('useReviewerOnboarding must be used within a ReviewerOnboardingProvider');
    }
    return context;
};
