'use client';

import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { Button } from "@/components/ui/button";
import { Briefcase, User, ShieldCheck, ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { User as FirebaseUser } from 'firebase/auth';
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { HexagonGrid } from "@/components/animations/hexagon-grid";
import { HexagonCheckIcon } from "@/components/icons/hexagon-check-icon";
import { cn } from "@/lib/utils";

// Define UserData locally as it's not in the shared types
interface UserData {
    userType: 'client' | 'professional' | 'reviewer';
}

const Section = ({ id, icon, title, description, benefits, buttonText, buttonLink, imageSrc, imageAlt, reverse = false }: {
    id: string;
    icon: React.ReactNode;
    title: string;
    description: string;
    benefits: string[];
    buttonText: string;
    buttonLink: string;
    imageSrc: string;
    imageAlt: string;
    reverse?: boolean;
}) => (
    <section id={id} className="py-20 px-4 scroll-mt-20 overflow-hidden">
        <ScrollReveal>
            <div className="container mx-auto">
                <div className={`grid grid-cols-1 md:grid-cols-2 gap-12 md:gap-16 items-center ${reverse ? 'md:grid-flow-col-dense' : ''}`}>
                    <div className={reverse ? 'md:col-start-2' : ''}>
                        <div className="flex items-center gap-4 mb-6">
                            {icon}
                            <h2 className="text-3xl md:text-4xl font-bold font-headline text-foreground">{title}</h2>
                        </div>
                        <p className="text-lg text-muted-foreground mb-6">{description}</p>
                        <ul className="space-y-3 mb-8">
                            {benefits.map((benefit, index) => (
                                <li key={index} className="flex items-start gap-3">
                                    <HexagonCheckIcon className="w-6 h-6 text-primary flex-shrink-0 mt-1" />
                                    <span className="text-foreground/80">{benefit}</span>
                                </li>
                            ))}
                        </ul>
                        <Button asChild size="lg">
                            <Link href={buttonLink}>
                                {buttonText} <ArrowRight className="ml-2" />
                            </Link>
                        </Button>
                    </div>
                    <div className={`flex items-center justify-center relative aspect-square w-full max-w-[500px] ${reverse ? 'md:col-start-1' : ''}`}>
                        <Image
                            src={imageSrc}
                            alt={imageAlt}
                            fill
                            className="rounded-lg shadow-xl border border-border object-cover object-top"
                        />
                    </div>
                </div>
            </div>
        </ScrollReveal>
    </section>
);

export default function RolesPage() {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [userData, setUserData] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Dynamically import Firebase modules only on the client-side
        const setupFirebaseAuth = async () => {
            try {
                const { auth, db } = await import('@/lib/firebase');
                const { onAuthStateChanged } = await import('firebase/auth');
                const { doc, getDoc } = await import('firebase/firestore');

                const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
                    if (currentUser) {
                        setUser(currentUser);
                        const userDocRef = doc(db, 'users', currentUser.uid);
                        const userDoc = await getDoc(userDocRef);
                        if (userDoc.exists()) {
                            setUserData(userDoc.data() as UserData);
                        }
                    } else {
                        setUser(null);
                        setUserData(null);
                    }
                    setLoading(false);
                });
                return () => unsubscribe();
            } catch (error) {
                console.error("Firebase initialization error:", error);
                setLoading(false);
            }
        };

        if (typeof window !== 'undefined') {
            const unsubscribePromise = setupFirebaseAuth();

            // Handle hash scrolling
            const hash = window.location.hash;
            if (hash) {
                const element = document.querySelector(hash);
                if (element) {
                    element.scrollIntoView({ behavior: 'smooth' });
                }
            }

            return () => {
                unsubscribePromise.then(unsub => unsub && unsub());
            };
        }
    }, []);
    

    const getButtonLink = (role: 'client' | 'professional' | 'reviewer'): string => {
        if (user && userData) {
            if (userData.userType === 'client' && role === 'client') return '/client/post-job';
            if (userData.userType === 'professional' && role === 'professional') return '/professional/find-jobs';
            if (userData.userType === 'reviewer' && role === 'reviewer') return '/reviewer/dashboard';
        }
        if (role === 'client') return '/signup?role=client';
        if (role === 'professional') return '/find-jobs';
        if (role === 'reviewer') return '/signup?role=reviewer';
        return '/signup';
    };

    return (
        <PublicPageLayout>
             <section className="py-24 px-4 text-center bg-background dark overflow-hidden border-b border-border relative">
                <HexagonGrid />
                <ScrollReveal className="relative z-10">
                    <div className="container mx-auto">
                        <h1 className="text-4xl md:text-5xl font-bold font-headline text-foreground">Find Your Role in the Sieve Ecosystem</h1>
                        <p className="mt-4 text-lg text-muted-foreground max-w-3xl mx-auto">
                            Whether you're a business looking to hire top-tier talent, a skilled professional seeking your next opportunity, or an expert wanting to shape the future of your industry, Sieve has a place for you.
                        </p>
                        <div className="mt-8 flex justify-center gap-4 flex-wrap">
                            <Button asChild variant="secondary" className="bg-white/10 text-white border-white/20 hover:bg-white/20">
                                <Link href="#businesses">For Businesses</Link>
                            </Button>
                            <Button asChild variant="secondary" className="bg-white/10 text-white border-white/20 hover:bg-white/20">
                                <Link href="#candidates">For Candidates</Link>
                            </Button>
                            <Button asChild variant="secondary" className="bg-white/10 text-white border-white/20 hover:bg-white/20">
                                <Link href="#reviewers">For Reviewers</Link>
                            </Button>
                        </div>
                    </div>
                </ScrollReveal>
            </section>
            <div className="bg-background">
                <Section
                    id="businesses"
                    icon={<Briefcase className="w-10 h-10 text-primary" />}
                    title="For Businesses"
                    description="Hire proven talent faster with AI and peer review. Eliminate bias, reduce cost, and gain measurable proof of skill. Sieve Scientific – Hiring, evolved."
                    benefits={[
                        "Access a global pool of elite, peer-reviewed professionals.",
                        "Save time and resources with our automated, bias-free vetting process.",
                        "Hire with confidence knowing skills are verified through objective assessments.",
                        "Reduce hiring costs and improve project outcomes significantly."
                    ]}
                    buttonText="Start Hiring Smarter"
                    buttonLink={getButtonLink('client')}
                    imageSrc="/business.webp"
                    imageAlt="Business professional illustration"
                />

                <Section
                    id="candidates"
                    icon={<User className="w-10 h-10 text-primary" />}
                    title="For Candidates"
                    description="Showcase your skills and get recognized for your true merit. Sieve's fair, peer-driven evaluation system ensures you're judged on expertise, not just your resume."
                    benefits={[
                        "Get objectively assessed and ranked based on your actual skill level.",
                        "Gain access to high-quality projects from top companies.",
                        "Compete on a level playing field, free from conventional hiring biases.",
                        "Build a trusted reputation backed by verified skills and peer validation."
                    ]}
                    buttonText="Join the Merit Revolution"
                    buttonLink={getButtonLink('professional')}
                    imageSrc="/candidate.webp"
                    imageAlt="Professional candidate illustration"
                    reverse={true}
                />

                <Section
                    id="reviewers"
                    icon={<ShieldCheck className="w-10 h-10 text-primary" />}
                    title="For Peer-Reviewers"
                    description="Become a vital part of the Sieve ecosystem by lending your expertise. As a reviewer, you uphold the quality of our network and get rewarded for your contributions."
                    benefits={[
                        "Shape the future of merit-based hiring in your industry.",
                        "Earn rewards and build your reputation as a leading expert.",
                        "Participate in a double-blind review process that ensures fairness and objectivity.",
                        "Contribute to a community built on trust and verified skills."
                    ]}
                    buttonText="Become a Reviewer"
                    buttonLink={getButtonLink('reviewer')}
                    imageSrc="/reviewer.webp"
                    imageAlt="Expert reviewer illustration"
                />
            </div>
        </PublicPageLayout>
    );
}