'use client';

import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { HexagonGrid } from "@/components/animations/hexagon-grid";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
    ArrowRight,
    ShieldCheck,
    CheckCircle2,
    Lock,
    Users,
    Target,
    Clock,
    Briefcase,
    Eye,
    HelpCircle,
    DollarSign,
    Layers,
    UserCheck,
    AlertCircle,
    TrendingUp,
    Star
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { User as FirebaseUser } from 'firebase/auth';
import { motion } from "framer-motion";

interface UserData {
    userType: 'client' | 'professional' | 'reviewer';
}

export default function ForClientsPage() {
    const [user, setUser] = useState<FirebaseUser | null>(null);
    const [userData, setUserData] = useState<UserData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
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
            setupFirebaseAuth();
        }
    }, []);

    const getClientCTALink = (): string => {
        if (user && userData) {
            if (userData.userType === 'client') return '/client/dashboard';
            if (userData.userType === 'professional') return '/professional/dashboard';
            if (userData.userType === 'reviewer') return '/reviewer/dashboard';
        }
        return '/signup?role=client';
    };

    const getPostJobLink = (): string => {
        if (user && userData && userData.userType === 'client') {
            return '/client/post-job';
        }
        return '/signup?role=client';
    };

    return (
        <PublicPageLayout>
            {/* HERO SECTION */}
            <div className="bg-slate-950 dark border-b border-border relative overflow-hidden min-h-[650px] flex items-center justify-center text-white">
                <HexagonGrid />
                <ScrollReveal className="relative z-10 w-full">
                    <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20 md:py-28">
                        <motion.div
                            initial={{ opacity: 0, y: 30 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.8, ease: "easeOut" }}
                            className="text-left max-w-2xl space-y-6"
                        >
                            <Badge variant="outline" className="text-primary border-primary/30 px-4 py-1 rounded-full uppercase tracking-widest text-xs font-bold bg-primary/5">
                                For Clients
                            </Badge>
                            <h1 className="text-5xl md:text-6xl font-black font-headline tracking-tighter leading-[0.9]">
                                A Stronger Basis for <span className="text-primary animate-pulse">Choosing Talent.</span>
                            </h1>
                            <p className="text-lg md:text-xl text-slate-400 leading-relaxed font-body">
                                Sieve delivers an agreement-supported ranked shortlist based on independent peer assessment of role-relevant evidence. Review a controlled anonymous preview, choose how many ranked candidates you want to access, and retain the final selection.
                            </p>
                            <div className="flex flex-wrap gap-4 pt-2">
                                <Button asChild size="lg" className="rounded-full px-8 py-6 text-lg font-bold shadow-xl shadow-primary/20 transition-all hover:scale-105 active:scale-95 duration-300 relative z-10">
                                    <Link href={getPostJobLink()}>Post a Role →</Link>
                                </Button>
                                <Button asChild size="lg" variant="secondary" className="rounded-full px-8 py-6 text-lg bg-white/10 border border-white/20 text-white hover:bg-white/20 transition-all duration-300 relative z-10">
                                    <Link href={getClientCTALink()}>Apply for Pilot Access →</Link>
                                </Button>
                            </div>
                        </motion.div>
                        <div className="hidden lg:block relative h-[450px]">
                            <div className="absolute inset-0 bg-primary/20 rounded-full blur-[120px] opacity-20"></div>
                            <Image
                                src="/shot-3.png"
                                alt="Sieve Client Interface Dashboard"
                                fill
                                className="object-contain"
                                priority
                            />
                        </div>
                    </div>
                </ScrollReveal>
            </div>

            {/* SECTION 1 — WHAT YOU RECEIVE */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 1 — What You Receive</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">An Agreement-Supported Ranked Shortlist</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left text-muted-foreground leading-relaxed font-body text-base pt-4">
                        <div className="space-y-6">
                            <p>
                                When you post a role on Sieve, candidates submit role-relevant evidence, which may include résumés, prior work samples, portfolios, qualifications, and responses to clarifying questions. Sieve screens eligible submissions and removes or standardises identifying information before the evidence is provided to reviewers.
                            </p>
                            <p>
                                A panel of qualified peers in the same field then assesses the anonymised evidence independently, using Sieve’s structured evaluation framework together with the requirements and expectations defined in your role description. The core framework remains consistent across evaluations, while candidate evidence is assessed in the context of the specific role.
                            </p>
                        </div>
                        <div className="space-y-6">
                            <p>
                                The ranking is accompanied by a panel-level measure of reviewer agreement showing whether the independent assessments were sufficiently concordant to support aggregation. This is a single result for the panel and the ranking as a whole — not a per-candidate score.
                            </p>
                            <p>
                                Before the role opens, Sieve can provide you with controlled access to the applicable evaluation framework so you understand how candidate evidence will be assessed. The framework is not published for unrestricted public access.
                            </p>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 2 — HOW THE PROCESS WORKS (INTERACTIVE PREVIEW MECHANISM) */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-6xl">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 2 — How The Process Works</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">Anonymous Preview, Access Tiers, and Protected Rates</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    {/* INTERACTIVE STATE COMPARISON SHOWN SIZED SIDE-BY-SIDE */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-16">
                        {/* LEFT PANEL: PRE-PURCHASE STATE */}
                        <div className="bg-slate-900 text-white rounded-3xl p-8 border border-white/10 shadow-xl space-y-6 relative overflow-hidden flex flex-col justify-between">
                            <div className="absolute top-0 right-0 bg-primary/10 text-primary text-xs font-bold font-headline uppercase px-4 py-2 rounded-bl-2xl tracking-widest">
                                Pre-Purchase (Controlled Preview)
                            </div>
                            <div className="space-y-4">
                                <h4 className="text-xl font-bold font-headline text-white flex items-center gap-2">
                                    <Lock className="text-primary h-5 w-5" /> 1. Controlled Anonymous Preview
                                </h4>
                                <p className="text-slate-400 text-sm leading-relaxed font-body">
                                    Once peer review is complete and an agreement-supported ranking has been produced, you receive a controlled anonymous preview of the ranked pool. For each ranked professional, Sieve provides a standardised summary synthesised from the panel’s rubric scores, clarification responses, and relevant optional reviewer observations approved for inclusion.
                                </p>
                                <div className="p-4 bg-white/5 rounded-2xl border border-white/5 text-xs text-slate-400 leading-relaxed font-body italic">
                                    <strong>Claim Discipline Notice:</strong> Standardised summaries are prepared by Sieve from the evaluation record. They are not individual reviewer reports and should not be interpreted as evidence of performance outside the materials assessed. Strengths and limitations are properties of submitted evidence only.
                                </div>

                                <div className="border-t border-white/10 pt-4 space-y-3">
                                    <h5 className="text-xs font-bold uppercase tracking-widest text-primary">The preview shows (at the ranking level):</h5>
                                    <ul className="space-y-2 text-xs text-slate-300">
                                        <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> The number of professionals ranked</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> Panel-level agreement result (concordance confirmation)</li>
                                        <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary shrink-0" /> Available access tiers and prices</li>
                                    </ul>
                                </div>

                                <div className="border-t border-white/10 pt-4 space-y-3">
                                    <h5 className="text-xs font-bold uppercase tracking-widest text-red-400">The preview does NOT include:</h5>
                                    <ul className="space-y-2 text-xs text-slate-400">
                                        <li className="flex items-center gap-2">✕ Candidate names, contact details, employer or institution names</li>
                                        <li className="flex items-center gap-2">✕ Quoted rates or protected minimum rates</li>
                                        <li className="flex items-center gap-2">✕ Full résumés, complete portfolios, or work samples</li>
                                        <li className="flex items-center gap-2">✕ Individual reviewer scores or comments</li>
                                        <li className="flex items-center gap-2">✕ Evidence detailed enough to identify or contact candidate</li>
                                    </ul>
                                </div>
                            </div>
                            <div className="bg-primary/5 p-4 rounded-xl border border-primary/20 text-xs text-slate-300 font-body">
                                <strong>Note:</strong> The preview emphasises ranking position and the standardised evidence summary. Individual reviewer scores and aggregated numerical scores are not displayed before purchase.
                            </div>
                        </div>

                        {/* RIGHT PANEL: POST-PURCHASE STATE */}
                        <div className="bg-white text-slate-900 rounded-3xl p-8 border border-border shadow-xl space-y-6 relative overflow-hidden flex flex-col justify-between">
                            <div className="absolute top-0 right-0 bg-primary/20 text-slate-950 text-xs font-bold font-headline uppercase px-4 py-2 rounded-bl-2xl tracking-widest">
                                Post-Purchase (Unlocked Access)
                            </div>
                            <div className="space-y-4">
                                <h4 className="text-xl font-bold font-headline text-slate-950 flex items-center gap-2">
                                    <CheckCircle2 className="text-primary h-5 w-5" /> 2. Unlocked Candidates
                                </h4>
                                <p className="text-muted-foreground text-sm leading-relaxed font-body">
                                    After reviewing the anonymous preview, you choose how many ranked candidates you want access to — the top-ranked candidate, the top three, the top five, or another available tier. Purchasing access unlocks candidate details for your chosen tier.
                                </p>

                                <div className="border-y border-border py-4 space-y-3">
                                    <h5 className="text-xs font-bold uppercase tracking-widest text-primary">Purchasing access unlocks:</h5>
                                    <ul className="space-y-2 text-xs text-slate-700 font-body">
                                        <li className="flex items-start gap-2">
                                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                            <div>
                                                <strong>Identity & Contact Details:</strong>
                                                <p className="text-muted-foreground text-[11px]">Real names, email addresses, and approved direct contact options.</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                            <div>
                                                <strong>Two Distinct Rate Figures:</strong>
                                                <p className="text-muted-foreground text-[11px]">The professional's <em>Quoted Rate</em> and Sieve's calculated <em>Protected Minimum Rate</em> floor.</p>
                                            </div>
                                        </li>
                                        <li className="flex items-start gap-2">
                                            <CheckCircle2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                                            <div>
                                                <strong>Fuller Application Materials:</strong>
                                                <p className="text-muted-foreground text-[11px]">Fuller role-relevant application materials approved for client release (not necessarily everything submitted).</p>
                                            </div>
                                        </li>
                                    </ul>
                                </div>
                            </div>

                            <div className="bg-amber-500/10 border border-amber-500/20 p-4 rounded-xl text-xs text-slate-800 font-body space-y-2">
                                <span className="font-bold text-amber-700 dark:text-amber-400 block uppercase tracking-widest">Provisional Rate Policy</span>
                                <p className="text-muted-foreground">Provisional: Rate floor percentage not yet finalised. Update before the platform opens more broadly.</p>
                                <p className="text-muted-foreground">When applying, each professional submits a quoted rate and accepts Sieve's calculated protected minimum floor rate. After access is purchased, you and the professional discuss final engagement terms directly, subject to the protected minimum rate.</p>
                            </div>
                        </div>
                    </div>

                    {/* MOCK UI DEMONSTRATING PANEL-LEVEL AGREEMENT & LOCKED RATES */}
                    <div className="bg-slate-900 text-white rounded-3xl p-8 border border-white/10 shadow-2xl space-y-6">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center border-b border-white/10 pb-4 gap-4">
                            <div>
                                <Badge variant="outline" className="border-primary/30 text-primary mb-2">SSM Evaluation Complete</Badge>
                                <h4 className="text-xl font-bold font-headline">Mock Evaluation Result Preview: Data Scientist Role</h4>
                            </div>
                            <div className="bg-white/5 border border-white/10 p-3 rounded-2xl flex flex-col items-center">
                                <span className="text-[10px] text-slate-400 font-headline uppercase tracking-wider">Panel-Level Agreement</span>
                                <span className="text-lg font-black text-primary font-headline">0.82 (High Consensus)</span>
                                <span className="text-[9px] text-slate-400">Single result for the panel. Never per-candidate.</span>
                            </div>
                        </div>

                        <div className="space-y-4">
                            {/* Candidate 1 (Top Rank) */}
                            <div className="bg-white/5 border border-white/5 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <Badge className="bg-primary text-slate-950 font-bold">Rank 1</Badge>
                                        <span className="font-bold text-sm text-slate-300">Candidate: [ANONYMOUS_A]</span>
                                    </div>
                                    <p className="text-xs text-slate-400 max-w-xl font-body leading-relaxed">
                                        <strong>Evidence Summary:</strong> Strong demonstrated experience in statistical analysis and machine learning. Evidence shows robust implementation in production-grade code. Weaknesses: Limited evidence of large-scale big data cluster management.
                                    </p>
                                    <p className="text-[10px] text-slate-500 italic">
                                        Prepared by Sieve from the evaluation record. Not an individual reviewer report. Should not be interpreted as evidence of performance outside the materials assessed.
                                    </p>
                                </div>
                                <div className="text-right space-y-1">
                                    <div className="text-xs text-slate-400">Rate Info:</div>
                                    <div className="text-xs bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-slate-300 flex items-center gap-1">
                                        <Lock className="h-3 w-3 text-primary" /> Unlocks post-purchase
                                    </div>
                                </div>
                            </div>

                            {/* Candidate 2 (Rank 2) */}
                            <div className="bg-white/5 border border-white/5 p-5 rounded-2xl flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                                <div className="space-y-2">
                                    <div className="flex items-center gap-3">
                                        <Badge className="bg-slate-700 text-slate-300 font-bold">Rank 2</Badge>
                                        <span className="font-bold text-sm text-slate-300">Candidate: [ANONYMOUS_B]</span>
                                    </div>
                                    <p className="text-xs text-slate-400 max-w-xl font-body leading-relaxed">
                                        <strong>Evidence Summary:</strong> Exceptional clarity in statistical communication and report generation. Robust theoretical knowledge of survey methodologies. Weaknesses: Lower direct programming language proficiency demonstrated in portfolio.
                                    </p>
                                    <p className="text-[10px] text-slate-500 italic">
                                        Prepared by Sieve from the evaluation record. Not an individual reviewer report. Should not be interpreted as evidence of performance outside the materials assessed.
                                    </p>
                                </div>
                                <div className="text-right space-y-1">
                                    <div className="text-xs text-slate-400">Rate Info:</div>
                                    <div className="text-xs bg-white/10 border border-white/10 px-3 py-1.5 rounded-lg text-slate-300 flex items-center gap-1">
                                        <Lock className="h-3 w-3 text-primary" /> Unlocks post-purchase
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 3 — YOUR ROLE IN THE PROCESS */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 3 — Your Role in the Process</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">Your Responsibility. Sieve’s Framework.</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto font-body leading-relaxed">
                        Your primary responsibility is to provide a clear and sufficiently detailed role description, including the scope, deliverables, required capabilities, timeline, and engagement expectations.
                    </p>
                    <div className="bg-primary/5 p-8 rounded-3xl border border-primary/20 text-left max-w-3xl mx-auto space-y-4 font-body text-base text-muted-foreground">
                        <p>
                            Sieve configures and manages the evaluation process using its core framework. You do not need to select reviewers, configure evaluation criteria, or manage the review process.
                        </p>
                        <p>
                            The more specific and detailed your role description, the better the reviewer panel can assess which candidates’ evidence best addresses your requirements.
                        </p>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 4 — THE SELECTION IS YOURS */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 4 — The Selection is Yours</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">Sieve Handles Merit. You Retain Final Choice.</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left text-muted-foreground leading-relaxed font-body text-base pt-4">
                        <div className="space-y-6">
                            <p>
                                The ranked shortlist is evidence to inform your decision — not a directive. You may select any candidate from your purchased tier based on lawful, engagement-specific considerations such as compensation, availability, timing, scope, communication requirements, and project needs.
                            </p>
                            <p>
                                The client’s selection does not change the agreement-supported role-specific ranking.
                            </p>
                        </div>
                        <div className="space-y-6">
                            <p>
                                Where a ranking is produced, it contributes to each professional’s longitudinal Reputation record, regardless of whom you ultimately select.
                            </p>
                            <p>
                                The ranking records how the professional’s evidence was assessed relative to that candidate pool. It does not record job performance.
                            </p>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 5 — IF THE EVALUATION DOES NOT PRODUCE A USABLE RESULT */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 5 — If The Evaluation Does Not Produce A Usable Result</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">When Sieve Will Discuss Next Steps</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>
                    <div className="text-left text-muted-foreground leading-relaxed font-body text-base max-w-3xl mx-auto space-y-6">
                        <p>
                            If the evaluation does not produce an agreement-supported ranking, the eligible pool is insufficient, or the available evidence does not adequately address the role’s essential requirements, Sieve will discuss the available next steps with you.
                        </p>
                        <div className="p-6 bg-muted/30 rounded-2xl border border-border space-y-2">
                            <h4 className="font-bold text-foreground">Available options may include:</h4>
                            <ul className="list-disc pl-5 space-y-1 text-sm">
                                <li>Reopening the role</li>
                                <li>Conducting targeted outreach</li>
                                <li>Revising the role description</li>
                                <li>Closing the evaluation without releasing candidate identities or rates</li>
                            </ul>
                        </div>
                        <p>
                            Where an agreement-supported ranking has been properly produced, Sieve will not alter or repeat the evaluation simply because the client prefers a different ordering.
                        </p>
                        <p>
                            Pilot cases will be handled individually under the terms agreed before the role opens. Available remedies will depend on whether the issue relates to the applicant pool, the role description, reviewer agreement, candidate availability, or another operational factor.
                        </p>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 6 — PILOT PRICING AND FIT */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-5xl">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 6 — Pilot Pricing and Fit</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">What It Costs & Who It Is For</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 font-body">
                        {/* PRICING SCHEME */}
                        <div className="bg-white rounded-3xl p-8 border border-border shadow-md space-y-6 flex flex-col justify-between">
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <DollarSign className="text-primary h-6 w-6" />
                                    <h4 className="text-2xl font-bold font-headline text-slate-950">Pilot Pricing</h4>
                                </div>
                                <div className="bg-amber-500/10 border border-amber-500/25 p-4 rounded-xl text-xs text-slate-800 space-y-1">
                                    <span className="font-bold text-amber-700 block uppercase tracking-wider">Provisional Price Notice</span>
                                    <p>Provisional: Pricing structure not yet finalised. Update before the platform opens more broadly.</p>
                                </div>
                                <p className="text-sm text-muted-foreground leading-relaxed">
                                    Pilot participants are engaged individually on pricing terms. Pilot pricing may include a role-evaluation fee, an access-tier fee, or a combined engagement fee. The applicable structure, available tiers, and all charges will be disclosed and agreed before the role opens.
                                </p>
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    Subscription options for frequent hiring and assessment services for external workflows may be introduced as Sieve develops.
                                </p>
                            </div>
                            <div className="pt-4 flex flex-col gap-3">
                                <Button asChild className="w-full rounded-full py-6 font-bold">
                                    <Link href={getClientCTALink()}>Apply for Pilot Access →</Link>
                                </Button>
                                <Button asChild variant="outline" className="w-full rounded-full py-6 font-bold">
                                    <Link href="/contact">Contact Us About Pricing →</Link>
                                </Button>
                            </div>
                        </div>

                        {/* PRODUCT FIT & TIMELINE */}
                        <div className="space-y-6 text-muted-foreground text-sm leading-relaxed">
                            <h4 className="text-2xl font-bold font-headline text-slate-950">Is Sieve a Good Fit?</h4>
                            <p>
                                Sieve is a good fit for organisations that value structured evaluation and can accommodate a defined application and peer-review period. It is designed for roles where role-relevant evidence can be assessed by qualified peers — not for roles that must be filled immediately without time for evidence assessment.
                            </p>
                            <p>
                                Timing depends on the application window, the size of the eligible candidate pool, reviewer availability, clarification questions, and whether the initial panel supports aggregation or additional review steps are required. Sieve will establish an expected timeline with you before the role opens and provide updates as the evaluation progresses.
                            </p>
                            <p className="bg-primary/5 p-4 rounded-xl border border-primary/20 text-xs text-slate-800">
                                <strong>Pilot Domain Focus:</strong> Pilot engagements currently focus on statistics, data science, statistical programming, and related quantitative fields.
                            </p>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* FREQUENTLY ASKED QUESTIONS */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl">
                    <div className="space-y-4 text-center mb-16">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">FAQ</h2>
                        <h3 className="text-3xl font-black font-headline tracking-tight">Frequently Asked Questions</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <Accordion type="single" collapsible className="w-full space-y-4 font-body">
                        {[
                            {
                                q: "What do I see before purchasing access?",
                                a: "You receive a controlled anonymous preview of the ranked pool. For each ranked professional, Sieve provides a standardised summary synthesised from the panel’s rubric scores, clarification responses, and relevant optional reviewer observations approved for inclusion. The preview highlights strengths demonstrated in the submitted evidence and areas where the evidence was less complete or less responsive to the role requirements. These summaries are prepared by Sieve from the evaluation record and should not be interpreted as evidence of performance outside the materials assessed. The preview also shows the panel-level agreement result and the available access tiers. Individual reviewer scores and aggregated numerical scores are not displayed before purchase. Candidate names, contact details, rates, and full application materials remain protected until access is purchased."
                            },
                            {
                                q: "What is revealed after purchase?",
                                a: "Purchasing access to a tier unlocks, for the candidates in that tier: their identity and approved contact information, their quoted rate and the protected minimum rate established through Sieve, and their fuller role-relevant application materials approved for client release."
                            },
                            {
                                q: "Can I select someone other than the highest-ranked professional?",
                                a: "Yes. You may select any candidate from your purchased tier based on lawful, engagement-specific considerations — compensation, availability, timeline, scope, communication requirements, and project needs. The ranking is evidence to inform your decision, not a directive. Your selection does not change the agreement-supported ranking or any candidate’s Reputation record."
                            },
                            {
                                q: "How do quoted rates and protected minimum rates work?",
                                a: "Each professional submits a quoted rate when applying. Sieve calculates and displays the protected minimum rate that applies if the professional’s information is released. The professional must accept that floor before completing the application. Neither figure is visible to you until after purchase. After purchasing access, you and the professional discuss final terms directly, subject to the protected minimum established through Sieve."
                            },
                            {
                                q: "What happens if no agreement-supported ranking is produced?",
                                a: "If reviewer agreement remains insufficient after any additional review steps, or if the eligible pool is insufficient to support evaluation, Sieve will discuss the available next steps with you. Where a ranking has been properly produced, Sieve will not alter or repeat the evaluation because the client prefers a different ordering."
                            },
                            {
                                q: "What kinds of roles can I post during the pilot?",
                                a: "The pilot currently focuses on statistics, data science, statistical programming, and related quantitative fields. Contact Sieve to discuss whether your specific role is a good fit."
                            }
                        ].map((faq, idx) => (
                            <AccordionItem value={`faq-${idx}`} key={idx} className="border border-border rounded-2xl px-6 bg-white shadow-sm overflow-hidden dark:bg-slate-900">
                                <AccordionTrigger className="text-left text-lg font-bold font-headline hover:no-underline py-6 text-foreground">{faq.q}</AccordionTrigger>
                                <AccordionContent className="text-muted-foreground pb-6 text-base leading-relaxed">
                                    {faq.a}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>

                    <div className="mt-12 text-center pt-4">
                        <Button asChild size="lg" className="rounded-full px-12 py-7 text-xl font-bold shadow-2xl shadow-primary/40 transition-all hover:scale-105 active:scale-95 duration-300">
                            <Link href="/contact">Contact Us →</Link>
                        </Button>
                    </div>
                </ScrollReveal>
            </section>

            {/* CLOSING CTA */}
            <section className="py-24 px-4 bg-slate-900 text-white relative overflow-hidden">
                <HexagonGrid />
                <ScrollReveal className="container mx-auto text-center relative z-10 space-y-10">
                    <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tight leading-tight">
                        A stronger basis for your next talent decision.
                    </h2>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto font-body">
                        Post a role during Sieve’s pilot and receive an agreement-supported ranked shortlist — backed by independent peer assessment and a panel-level measure of reviewer agreement.
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-6 pt-4 font-body">
                        <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-slate-950 rounded-full px-10 py-7 text-xl font-bold shadow-2xl shadow-primary/40 transition-all hover:scale-105 active:scale-95 duration-300">
                            <Link href={getClientCTALink()}>Apply for Pilot Access →</Link>
                        </Button>
                        <Button asChild variant="outline" size="lg" className="rounded-full px-10 py-7 text-xl font-bold border-white/20 text-white bg-transparent hover:bg-white/10 hover:border-primary/50 transition-all duration-300">
                            <Link href="/contact">Contact Us →</Link>
                        </Button>
                    </div>
                </ScrollReveal>
            </section>
        </PublicPageLayout>
    );
}