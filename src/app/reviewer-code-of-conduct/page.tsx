'use client';

import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { HexagonGrid } from "@/components/animations/hexagon-grid";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import {
    ShieldAlert,
    Lock,
    EyeOff,
    FileText,
    Scale,
    ArrowLeft,
    AlertOctagon,
    UserCheck,
    CheckCircle
} from "lucide-react";
import Link from "next/link";
import { motion } from "framer-motion";

export default function ReviewerCodeOfConductPage() {
    return (
        <PublicPageLayout>
            {/* HERO SECTION */}
            <div className="bg-slate-950 dark border-b border-border relative overflow-hidden py-20 flex items-center justify-center text-white">
                <HexagonGrid />
                <ScrollReveal className="relative z-10 w-full container mx-auto px-4 text-center max-w-3xl space-y-6">
                    <Button asChild variant="ghost" className="text-primary hover:text-primary-foreground hover:bg-primary/10 gap-2 mb-4 rounded-full transition-all">
                        <Link href="/reviewers">
                            <ArrowLeft className="h-4 w-4" /> Back to For Reviewers
                        </Link>
                    </Button>
                    <h1 className="text-4xl md:text-5xl font-black font-headline tracking-tighter leading-none">
                        Reviewer Code of Conduct <span className="text-primary">& Standards</span>
                    </h1>
                    <p className="text-lg text-slate-400 font-body leading-relaxed">
                        This document establishes the binding professional standards, confidentiality agreements, and conflict procedures required of all Sieve Scientific peer reviewers.
                    </p>
                    <div className="text-xs text-primary/70 font-semibold tracking-wider uppercase bg-primary/5 border border-primary/20 rounded-full px-4 py-1.5 w-fit mx-auto font-body">
                        Effective July 2026 — Version 1.0 (Pilot Ready)
                    </div>
                </ScrollReveal>
            </div>

            {/* MAIN CONTENT CONTAINER */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <div className="container mx-auto max-w-4xl space-y-16">

                    {/* EXECUTIVE SUMMARY CARD */}
                    <ScrollReveal>
                        <div className="bg-muted/30 border border-border rounded-3xl p-8 md:p-10 space-y-6">
                            <h2 className="text-2xl font-bold font-headline flex items-center gap-3 text-foreground">
                                <Scale className="h-6 w-6 text-primary" /> Core Purpose & Scope
                            </h2>
                            <p className="text-muted-foreground font-body leading-relaxed">
                                Sieve Scientific operates on a tri-modal marketplace ecosystem where candidate selection is governed by peer review and statistical agreement analysis (the Sieve Statistical Method). To ensure that evaluations remain completely insulated from credential prestige, client influence, and personal identities, every reviewer must adhere strictly to these five operational pillars.
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 font-body text-sm">
                                <div className="flex items-center gap-2 text-foreground/90">
                                    <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                                    <span>Double-blind professional merit evaluation</span>
                                </div>
                                <div className="flex items-center gap-2 text-foreground/90">
                                    <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                                    <span>Strict isolation of candidate identities</span>
                                </div>
                                <div className="flex items-center gap-2 text-foreground/90">
                                    <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                                    <span>No direct communication with peer panel</span>
                                </div>
                                <div className="flex items-center gap-2 text-foreground/90">
                                    <CheckCircle className="h-4 w-4 text-primary flex-shrink-0" />
                                    <span>Independent judgment driven by rubrics</span>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>

                    {/* FIVE PILOT CONDUCT COMPONENTS */}
                    <div className="space-y-12">
                        <ScrollReveal>
                            <div className="space-y-4">
                                <h3 className="text-3xl font-black font-headline text-foreground tracking-tight flex items-center gap-3">
                                    <span className="text-primary text-2xl font-mono">01.</span> Confidentiality Agreement
                                </h3>
                                <div className="h-1 w-20 bg-primary rounded-full"></div>
                                <div className="font-body text-muted-foreground space-y-4 leading-relaxed text-base pl-8">
                                    <p>
                                        As a registered peer reviewer, you are granted privileged, confidential access to candidate submissions, work samples, technical portfolios, and platform-generated assessment metrics.
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/80">
                                        <li><strong>Non-Disclosure:</strong> You must not disclose, download, publish, screenshot, or share any portion of a candidate's submission or code with any third party outside the Sieve platform.</li>
                                        <li><strong>Secure Access:</strong> You are strictly prohibited from using shared accounts or performing reviews in public environments where unauthorized persons could view sensitive materials.</li>
                                        <li><strong>Intellectual Property:</strong> Candidates retain all proprietary rights to their work samples. Reviewers may not use, replicate, or modify submitted code or designs for personal or commercial gain.</li>
                                    </ul>
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal>
                            <div className="space-y-4">
                                <h3 className="text-3xl font-black font-headline text-foreground tracking-tight flex items-center gap-3">
                                    <span className="text-primary text-2xl font-mono">02.</span> Conflict Disclosure Procedure
                                </h3>
                                <div className="h-1 w-20 bg-primary rounded-full"></div>
                                <div className="font-body text-muted-foreground space-y-4 leading-relaxed text-base pl-8">
                                    <p>
                                        To maintain complete assessment integrity, reviews must be free from any real, potential, or perceived bias.
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/80">
                                        <li><strong>Continuous Disclosure:</strong> Upon onboarding and before any assignment confirmation, reviewers must list all current/recent academic, financial, personal, or corporate affiliations.</li>
                                        <li><strong>Institutional Conflicts:</strong> Reviewers cannot evaluate candidates who have graduated from or are currently employed by institutions where the reviewer maintains active ties.</li>
                                        <li><strong>Financial & Personal Interests:</strong> You must disclose any investment, partnership, or advisory role in competitor entities relevant to the role's domain.</li>
                                    </ul>
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal>
                            <div className="space-y-4">
                                <h3 className="text-3xl font-black font-headline text-foreground tracking-tight flex items-center gap-3">
                                    <span className="text-primary text-2xl font-mono">03.</span> Recusal Procedure
                                </h3>
                                <div className="h-1 w-20 bg-primary rounded-full"></div>
                                <div className="font-body text-muted-foreground space-y-4 leading-relaxed text-base pl-8">
                                    <p>
                                        Because candidate materials are anonymized, a reviewer may inadvertently recognize an applicant's identity (e.g., via unique writing styles, github profiles, or specific project structures).
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/80">
                                        <li><strong>Immediate Halt:</strong> If you believe you have successfully identified a candidate, you must immediately stop your evaluation.</li>
                                        <li><strong>Self-Reporting Recusal:</strong> Use the "Report Conflict & Recuse" button in Sieve's evaluation panel or email <a href="mailto:admin@sievescientific.com" className="text-primary hover:underline font-semibold">admin@sievescientific.com</a>.</li>
                                        <li><strong>Automated Reassignment:</strong> The system will reassign the candidate's portfolio to an alternative reviewer in the pre-vetted queue. This action has zero impact on your reviewer rating, availability score, or reward eligibility.</li>
                                    </ul>
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal>
                            <div className="space-y-4">
                                <h3 className="text-3xl font-black font-headline text-foreground tracking-tight flex items-center gap-3">
                                    <span className="text-primary text-2xl font-mono">04.</span> Data-Use Notice
                                </h3>
                                <div className="h-1 w-20 bg-primary rounded-full"></div>
                                <div className="font-body text-muted-foreground space-y-4 leading-relaxed text-base pl-8">
                                    <p>
                                        How Sieve utilizes and monitors platform evaluation telemetry:
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/80">
                                        <li><strong>Agreement Telemetry:</strong> Sieve records statistical scoring ranges and rater agreement metrics internally using the Sieve Statistical Method (SSM) to optimize panel calibration, group sizes, and criteria.</li>
                                        <li><strong>No Direct Direct-Reward Linking:</strong> Individual agreement scores do not directly dictate compensation formulas to avoid rewarding conformity over independent professional judgment.</li>
                                        <li><strong>Data Deletion & Retention:</strong> Reviewer interaction logs, scoring history, and clarification questions are stored on secure cloud databases in accordance with our Privacy Policy and GDPR/CCPA standards.</li>
                                    </ul>
                                </div>
                            </div>
                        </ScrollReveal>

                        <ScrollReveal>
                            <div className="space-y-4">
                                <h3 className="text-3xl font-black font-headline text-foreground tracking-tight flex items-center gap-3">
                                    <span className="text-primary text-2xl font-mono">05.</span> Consequences for Misconduct
                                </h3>
                                <div className="h-1 w-20 bg-primary rounded-full"></div>
                                <div className="font-body text-muted-foreground space-y-4 leading-relaxed text-base pl-8">
                                    <p>
                                        We maintain a zero-tolerance policy for behaviors that compromise the objective standards of the platform.
                                    </p>
                                    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground/80 text-red-600 dark:text-red-400 font-semibold">
                                        <li><strong>Intentional Collusion:</strong> Any attempt to contact other panel members, coordinate scoring, or manipulate candidate rankings will result in immediate termination of the reviewer profile.</li>
                                        <li><strong>Breach of Anonymity:</strong> Actively researching candidate identities or sharing candidate materials externally triggers permanent ban and forfeiture of accumulated Prime tokens.</li>
                                        <li><strong>Negligence:</strong> Reviewers who consistently fail to read rubrics, submit highly inconsistent/random scores, or miss review deadlines will be removed from the pre-vetted queue.</li>
                                    </ul>
                                </div>
                            </div>
                        </ScrollReveal>
                    </div>

                    {/* CALL TO ACTION */}
                    <ScrollReveal>
                        <div className="text-center pt-8">
                            <div className="bg-slate-900 text-white rounded-3xl p-10 space-y-6 relative overflow-hidden">
                                <HexagonGrid />
                                <div className="relative z-10 space-y-4">
                                    <h4 className="text-2xl md:text-3xl font-bold font-headline">Ready to Join the Standard?</h4>
                                    <p className="text-slate-400 max-w-lg mx-auto font-body text-sm leading-relaxed">
                                        If you accept these terms and are interested in participating in our high-skill statistics & data science pilot program, apply today.
                                    </p>
                                    <div className="flex flex-wrap justify-center gap-4 pt-4">
                                        <Button asChild className="rounded-full font-bold px-6 py-5 bg-primary hover:bg-primary/90 text-slate-950 transition-all">
                                            <Link href="/signup?role=reviewer">Agree & Apply to Become a Reviewer</Link>
                                        </Button>
                                        <Button asChild variant="outline" className="rounded-full font-bold px-6 py-5 border-white/20 text-white hover:bg-white/10 transition-all">
                                            <Link href="/reviewers">Return to Reviewers Page</Link>
                                        </Button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </ScrollReveal>

                </div>
            </section>
        </PublicPageLayout>
    );
}
