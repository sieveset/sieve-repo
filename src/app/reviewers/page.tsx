'use client';

import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { HexagonGrid } from "@/components/animations/hexagon-grid";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import {
    ArrowRight,
    ShieldCheck,
    CheckCircle2,
    Lock,
    MessageSquare,
    Users,
    Target,
    Clock,
    Briefcase,
    AlertTriangle,
    Eye,
    HelpCircle,
    ChevronRight,
    Scale
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { User as FirebaseUser } from 'firebase/auth';
import { motion } from "framer-motion";

interface UserData {
    userType: 'client' | 'professional' | 'reviewer';
}

export default function ForReviewersPage() {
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

    const getReviewerApplyLink = (): string => {
        if (user && userData) {
            if (userData.userType === 'reviewer') return '/reviewer/dashboard';
            if (userData.userType === 'professional') return '/professional/dashboard';
            if (userData.userType === 'client') return '/client/dashboard';
        }
        return '/signup?role=reviewer';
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
                                For Reviewers
                            </Badge>
                            <h1 className="text-5xl md:text-6xl font-black font-headline tracking-tighter leading-[0.9]">
                                Your Judgment Helps <span className="text-primary animate-pulse">Set the Standard.</span>
                            </h1>
                            <p className="text-lg md:text-xl text-slate-400 leading-relaxed font-body">
                                On Sieve, peer reviewers are the foundation of a structured, anonymous, and agreement-supported evaluation process. Your independent assessment of role-relevant evidence, combined with agreement validation across the panel, supports the ranking delivered to the client.
                            </p>
                            <div className="flex flex-wrap gap-4 pt-2">
                                <Button asChild size="lg" className="rounded-full px-8 py-6 text-lg font-bold shadow-xl shadow-primary/20 transition-all hover:scale-105 active:scale-95 duration-300">
                                    <Link href={getReviewerApplyLink()}>Apply to Become a Reviewer →</Link>
                                </Button>
                                <Button asChild size="lg" variant="outline" className="rounded-full px-8 py-6 text-lg border-white/20 text-white hover:bg-white/10 hover:border-primary/50 transition-all duration-300">
                                    <Link href="#what-reviewers-do">Learn How It Works →</Link>
                                </Button>
                            </div>
                        </motion.div>
                        <div className="hidden lg:block relative h-[450px]">
                            <div className="absolute inset-0 bg-primary/20 rounded-full blur-[120px] opacity-20"></div>
                            <Image
                                src="/1.webp"
                                alt="Sieve Reviewer Interface"
                                fill
                                className="object-contain"
                            />
                        </div>
                    </div>
                </ScrollReveal>
            </div>

            {/* SECTION 1 — WHAT PEER REVIEWERS DO ON SIEVE */}
            <section id="what-reviewers-do" className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                    <div className="space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 1 — What Peer Reviewers Do on Sieve</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">The Role That Makes the System Work</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left text-muted-foreground leading-relaxed font-body text-base pt-4">
                        <div className="space-y-6">
                            <p>
                                Every ranking Sieve delivers to a client is only as credible as the reviewers who produced it. Sieve does not rely on opaque automated screening or client satisfaction scores to rank candidates. It relies on structured assessments from qualified professionals, followed by statistical evaluation of agreement across the reviewer panel.
                            </p>
                            <p>
                                When you review on Sieve, you assess the submitted evidence of candidates who have applied for a role — anonymously, independently, and within a structured evaluation framework guided by role-specific criteria.
                            </p>
                        </div>
                        <div className="space-y-6">
                            <p>
                                Your assessment is considered alongside those of the other reviewers. The Sieve Statistical Method then determines whether agreement across the panel is sufficient to support an aggregated ranking. When it is, the client receives a documented ranking supported by a quantitative measure of reviewer agreement.
                            </p>
                            <p>
                                When you evaluate a candidate's work against shared role-specific criteria, you contribute to an evaluation process designed to reduce reliance on credential prestige, client relationships, and identity signals. This is a professional contribution to a more structured approach to capability assessment in your field.
                            </p>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 2 — WHAT REACHES THE REVIEWER */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-5xl">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <div className="space-y-8">
                            <div className="space-y-2">
                                <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 2 — What Reaches the Reviewer</h2>
                                <h3 className="text-3xl md:text-4xl font-black font-headline tracking-tight text-foreground">A Focused Pool, Not an Unfiltered Applicant Queue</h3>
                            </div>
                            <p className="text-muted-foreground text-base leading-relaxed font-body">
                                Reviewers on Sieve do not evaluate every application submitted for a role. Before any submission reaches the peer-review panel, applicants pass through two preparatory filters.
                            </p>
                            <div className="space-y-6 font-body text-sm text-muted-foreground">
                                <div className="flex gap-4 items-start p-4 rounded-2xl hover:bg-primary/5 transition-all duration-300">
                                    <div className="p-2 bg-primary/10 rounded-lg text-primary mt-1">
                                        <Target className="h-5 w-5 animate-pulse" />
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-foreground text-base">First preparatory filter: Domain Knowledge Pre-screen</h4>
                                        <p>
                                            Every applicant completes a short assessment of foundational domain knowledge — questions drawn from a category-specific question bank designed to confirm baseline familiarity with the field. These are not expertise questions. They establish whether an applicant has a reasonable basis for applying to a role in this domain and filter out clearly irrelevant applications before they consume reviewer time. The domain knowledge assessment is used only to determine baseline eligibility. Its result does not enter the peer score, role-specific ranking, or Reputation framework.
                                        </p>
                                    </div>
                                </div>
                                <div className="flex gap-4 items-start p-4 rounded-2xl hover:bg-primary/5 transition-all duration-300">
                                    <div className="p-2 bg-primary/10 rounded-lg text-primary mt-1">
                                        <Lock className="h-5 w-5" />
                                    </div>
                                    <div className="space-y-2">
                                        <h4 className="font-bold text-foreground text-base">Second preparatory filter: Anonymous Eligibility Review</h4>
                                        <p>
                                            Sieve reviews the standardised, anonymised application for completeness, role relevance, and compliance with submission requirements. The staff member conducting this review does not see the applicant's identifying information — identity-bearing intake and anonymisation are handled separately from the eligibility review, so that the person making the eligibility decision evaluates only the anonymised materials using predefined criteria. This eligibility review does not produce or influence the candidate's peer score, role-specific ranking, or Reputation.
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div className="space-y-6">
                            <div className="relative aspect-square rounded-3xl overflow-hidden shadow-2xl border border-border">
                                <Image
                                    src="/shot-2.png"
                                    alt="Sieve Filtering Pipeline"
                                    fill
                                    className="object-cover"
                                />
                            </div>
                            <div className="bg-primary/5 p-6 rounded-2xl border-l-4 border-primary text-sm text-foreground/85 font-body leading-relaxed shadow-sm">
                                <strong>By the time peer review opens:</strong> the panel receives a more focused, anonymised pool of eligible applications ready for peer review. Reviewers assess evidence of capability rather than sorting through incomplete or clearly irrelevant submissions.
                            </div>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 3 — HOW THE REVIEW PROCESS WORKS */}
            <section className="py-24 px-4 bg-slate-950 text-white relative overflow-hidden border-b border-border">
                <HexagonGrid />
                <ScrollReveal className="container mx-auto max-w-6xl relative z-10">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 3 — How the Review Process Works</h2>
                        <h3 className="text-4xl md:text-5xl font-black font-headline tracking-tight">What to Expect as a Reviewer</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <div className="space-y-12 max-w-4xl mx-auto">
                        {[
                            {
                                step: "Step 1",
                                title: "Advance notification",
                                desc: "When a role in your field approaches its closing date and a sufficient number of eligible applications ready for peer review have been received, you will receive an email notification that the role will soon be open for review. This advance notice gives you time to assess your availability before the assignment is confirmed."
                            },
                            {
                                step: "Step 2",
                                title: "Reviewer assignment",
                                desc: "Reviewers are assigned to each role based on domain relevance, confirmed availability, and conflict-of-interest screening. Three reviewers form the initial panel. Each assignment has a defined completion window based on the number of candidates and the scope of the review. During the pilot, Sieve expects many assignments to use a target window of approximately 48 hours, subject to operational testing."
                            },
                            {
                                step: "Step 3",
                                title: "Anonymous evaluation",
                                desc: "Once assigned, you are presented with the submissions of candidates in the review pool. Submissions are processed to remove identifying references — including names, locations, institution names, employer names, and other information that could reveal identity. You see only the work and the role-relevant experience and qualifications of each candidate.",
                                extra: "You evaluate each submission using the same role-specific criteria and scoring guidance provided to every reviewer on the panel. You assign scores independently, without seeing the assessments of the other reviewers.\n\nIf you need clarification from a candidate, you may pose a question through Sieve's structured text interface. Clarification questions are screened through Sieve before delivery. Once the candidate responds, the approved question and response become part of the common evaluation record available to every reviewer on the panel. Reviewers added during an expanded panel receive the same complete evidence package, including all prior questions and responses. This ensures that all reviewers assess each candidate using the same information. The applicable response and completion timelines will be shown within the platform."
                            },
                            {
                                step: "Step 4",
                                title: "Agreement validation",
                                desc: "Once all panel members have submitted their scores, the Sieve Statistical Method evaluates the level of agreement across the panel against a predefined concordance threshold. If agreement meets the threshold, scores are aggregated into a final ranking and delivered to the client. If agreement is insufficient, the panel expands from three to five reviewers and Sieve applies its predefined expansion protocol before determining whether an agreement-supported ranking can be produced."
                            },
                            {
                                step: "Step 5",
                                title: "Completion",
                                desc: "Once you have submitted the required scores and completed any permitted clarifications, your review assignment is complete. Any information made available about the evaluation round will be shown through the platform."
                            }
                        ].map((step, i) => (
                            <motion.div
                                key={i}
                                className="flex gap-6 items-start group relative p-4 rounded-2xl hover:bg-white/5 transition-all duration-300 border border-transparent hover:border-white/5"
                                whileHover={{ x: 10 }}
                                transition={{ type: "spring", stiffness: 300, damping: 25 }}
                            >
                                <div className="absolute left-[36px] top-[56px] bottom-0 w-[2px] bg-white/10 group-last:hidden" />
                                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-primary font-bold text-sm relative z-10 transition-colors group-hover:bg-primary group-hover:text-slate-950">
                                    {i + 1}
                                </div>
                                <div className="space-y-2 pt-1 font-body relative z-10">
                                    <div className="text-xs font-black text-primary uppercase tracking-widest">{step.step}</div>
                                    <h4 className="text-xl font-bold font-headline text-white">{step.title}</h4>
                                    <p className="text-slate-400 text-sm leading-relaxed">{step.desc}</p>
                                    {step.extra && (
                                        <p className="text-slate-400 text-sm leading-relaxed whitespace-pre-line mt-2 italic bg-white/5 p-4 rounded-xl border border-white/5">
                                            {step.extra}
                                        </p>
                                    )}
                                </div>
                            </motion.div>
                        ))}
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 4 — WHY REVIEW ON SIEVE */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-5xl">
                    <div className="text-center mb-16 space-y-4">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 4 — Why Review on Sieve</h2>
                        <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">What You Get From Reviewing</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                        <div className="p-8 rounded-3xl bg-muted/30 border border-border space-y-4 font-body hover:shadow-xl hover:border-primary/20 transition-all duration-300">
                            <div className="p-3 bg-primary/10 rounded-2xl w-fit">
                                <Users className="h-6 w-6 text-primary" />
                            </div>
                            <h4 className="text-xl font-bold font-headline">You contribute to a more structured approach to professional evaluation</h4>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                When you evaluate a candidate's work against shared role-specific criteria, you contribute to an evaluation process designed to reduce reliance on credential prestige, client relationships, and identity signals. By applying shared professional criteria to real work, you support the development of a more consistent approach to capability assessment in your field.
                            </p>
                        </div>

                        <div className="p-8 rounded-3xl bg-muted/30 border border-border space-y-4 font-body hover:shadow-xl hover:border-primary/20 transition-all duration-300">
                            <div className="p-3 bg-primary/10 rounded-2xl w-fit">
                                <Briefcase className="h-6 w-6 text-primary" />
                            </div>
                            <h4 className="text-xl font-bold font-headline">You engage substantively with your field</h4>
                            <p className="text-muted-foreground text-sm leading-relaxed">
                                Reviewing exposes you to different approaches to problems within your field and provides another form of substantive professional engagement. It gives you repeated experience applying shared professional criteria to real work.
                            </p>
                        </div>

                        <div className="p-8 rounded-3xl bg-muted/30 border border-border space-y-4 font-body hover:shadow-xl hover:border-primary/20 transition-all duration-300">
                            <div className="p-3 bg-primary/10 rounded-2xl w-fit">
                                <ShieldCheck className="h-6 w-6 text-primary" />
                            </div>
                            <h4 className="text-xl font-bold font-headline">You earn platform rewards</h4>
                            <div className="space-y-3 text-sm">
                                <div className="bg-amber-500/10 border border-amber-500/20 text-amber-600 dark:text-amber-400 p-3 rounded-lg text-xs leading-relaxed">
                                    <strong>Provisional:</strong> Prime token reward system remains subject to final technical, operational, and legal review. Update this section before the reward system becomes operational.
                                </div>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Reviewers may earn platform rewards for eligible assignments completed in accordance with Sieve's standards. Reward eligibility may consider completion within the assigned window, completeness, adherence to evaluation procedures, and compliance with reviewer requirements. Final criteria will be disclosed before the reward system becomes operational.
                                </p>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    Separately, Sieve studies reviewer agreement and scoring consistency internally to improve reviewer selection, calibration, and panel design. These measures do not determine whether an individual reviewer was objectively correct and are not used as a direct reward formula.
                                </p>
                                <p className="text-muted-foreground text-xs leading-relaxed">
                                    The planned reward system is associated with the Prime token and remains subject to final technical, operational, and legal review. Current information will be published at <a href="https://primetoken.io" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline font-bold">primetoken.io</a>.
                                </p>
                            </div>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 5 — REVIEWER STANDARDS AND INTEGRITY */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl">
                    <div className="space-y-4 text-center mb-16">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 5 — Reviewer Standards and Integrity</h2>
                        <h3 className="text-3xl md:text-4xl font-black font-headline tracking-tight text-foreground">What Sieve Expects From Reviewers</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <div className="space-y-8 max-w-3xl mx-auto font-body">
                        <p className="text-base text-muted-foreground leading-relaxed">
                            The credibility of Sieve's ranking system depends on the integrity of its reviewers. The following principles govern reviewer conduct on the platform. These principles will be formalised in the Reviewer Code of Conduct and applicable reviewer terms before pilot evaluations begin.
                        </p>

                        {/* COMPLETED/OPERATIONAL DUAL LINK BLOCK COMPLYING WITH REQUIREMENT */}
                        <div className="bg-emerald-500/10 border border-emerald-500/25 rounded-2xl p-6 flex flex-col sm:flex-row items-center justify-between gap-6 shadow-sm">
                            <div className="flex items-start gap-4 text-sm text-foreground/80">
                                <ShieldCheck className="h-6 w-6 text-emerald-500 flex-shrink-0 mt-0.5" />
                                <div>
                                    <p className="font-bold text-emerald-600 dark:text-emerald-400 text-base">Reviewer Code of Conduct Operational</p>
                                    <p className="text-muted-foreground text-xs">The confidentiality agreement, conflict disclosure procedure, recusal procedure, data-use notice, and consequences for misconduct have been fully prepared and published for pilot review.</p>
                                </div>
                            </div>
                            <Button asChild size="sm" variant="default" className="bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold px-6 rounded-full transition-all duration-300 shadow-lg shadow-emerald-500/20 shrink-0">
                                <Link href="/reviewer-code-of-conduct">Read Code of Conduct →</Link>
                            </Button>
                        </div>

                        {/* SINGLE COLUMN FORMAT AS PER DEVELOPER NOTES */}
                        <div className="space-y-6 pt-4">
                            {[
                                {
                                    title: "Independence",
                                    desc: "You evaluate independently. You do not discuss scores, rankings, or evaluations with other reviewers during the review process. You do not share information about the candidates you are reviewing with anyone outside the review process."
                                },
                                {
                                    title: "Anonymity",
                                    desc: "You do not attempt to identify the candidates whose work you are evaluating. If you believe you have inadvertently identified a candidate — through a distinctive writing style, an unusual technique, or any other signal — you should disclose this to Sieve and recuse yourself from that evaluation."
                                },
                                {
                                    title: "Conflicts of interest",
                                    desc: "You must disclose any current, recent, or material professional, academic, financial, supervisory, or personal relationship that could reasonably affect your independence or create the appearance of bias. Sieve will determine whether reassignment or recusal is required. Because reviewers do not ordinarily know candidate identities, Sieve performs internal conflict screening using candidate information that remains hidden from the reviewer — reviewers receive only a notice that reassignment is required, without being told the candidate's identity."
                                },
                                {
                                    title: "Good faith",
                                    desc: "You assess candidates' submitted evidence on its merits. You do not deliberately score candidates high or low for reasons unrelated to the quality of their submitted work. You do not collude with other reviewers, clients, or candidates to influence rankings."
                                },
                                {
                                    title: "Confidentiality",
                                    desc: "You do not disclose the contents of submissions, the identities of candidates, or the results of evaluations to anyone outside the Sieve platform."
                                }
                            ].map((item, idx) => (
                                <motion.div
                                    key={idx}
                                    className="border-l-2 border-primary/30 hover:border-primary pl-4 py-2 space-y-2 transition-all duration-300 hover:bg-primary/5 rounded-r-xl"
                                    whileHover={{ x: 5 }}
                                >
                                    <h4 className="text-lg font-bold font-headline text-foreground">{item.title}</h4>
                                    <p className="text-muted-foreground text-sm leading-relaxed">
                                        {item.desc}
                                    </p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 6 — REVIEWER CRITERIA */}
            <section className="py-24 px-4 bg-background border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl">
                    <div className="space-y-4 text-center mb-16">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 6 — Reviewer Criteria</h2>
                        <h3 className="text-3xl md:text-4xl font-black font-headline tracking-tight text-foreground">Who Sieve Is Looking For</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <div className="space-y-8 max-w-3xl mx-auto font-body">
                        <p className="text-base text-muted-foreground leading-relaxed">
                            Sieve does not require one specific degree, certification, or job title. Reviewer applications are assessed for relevant professional or research experience, domain knowledge, independence, and fit with the roles the reviewer may evaluate. Additional requirements may apply to particular role categories.
                        </p>

                        <p className="text-base text-muted-foreground leading-relaxed">
                            More specifically, Sieve is looking for reviewers who meet the following criteria.
                        </p>

                        {/* SINGLE COLUMN FORMAT AS PER DEVELOPER NOTES */}
                        <div className="space-y-6 pt-4">
                            {[
                                {
                                    title: "Domain experience",
                                    desc: "You work, or have recently worked, in the field relevant to the roles you will review. During the pilot phase, Sieve focuses on statistics, data science, statistical programming, and related quantitative fields."
                                },
                                {
                                    title: "Independence",
                                    desc: "You are able to disclose and manage any current, recent, or material relationships that could affect your independence, and you are willing to recuse yourself when required."
                                },
                                {
                                    title: "Availability",
                                    desc: "You are able to complete evaluations within the assigned review window when notified. Reviewer availability is tracked over time. Reviewers who consistently fail to complete evaluations within the assigned window may be removed from the pre-vetted pool."
                                },
                                {
                                    title: "Commitment to the standard",
                                    desc: "You understand that your assessments contribute to a ranking that a client will use to make a hiring decision and that a professional will carry in their longitudinal Reputation record. You take that responsibility seriously."
                                }
                            ].map((item, idx) => (
                                <motion.div
                                    key={idx}
                                    className="border-l-2 border-primary/30 hover:border-primary pl-4 py-2 space-y-2 transition-all duration-300 hover:bg-primary/5 rounded-r-xl"
                                    whileHover={{ x: 5 }}
                                >
                                    <h4 className="text-lg font-bold font-headline text-foreground">{item.title}</h4>
                                    <p className="text-muted-foreground text-sm leading-relaxed">
                                        {item.desc}
                                    </p>
                                </motion.div>
                            ))}
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 7 — JOIN THE PILOT REVIEWER POOL */}
            <section className="py-24 px-4 bg-slate-950 text-white relative overflow-hidden border-b border-border">
                <HexagonGrid />
                <ScrollReveal className="container mx-auto max-w-4xl relative z-10">
                    <div className="space-y-8 text-center">
                        <div className="space-y-2">
                            <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">Section 7 — Join the Pilot Reviewer Pool</h2>
                            <h3 className="text-3xl md:text-5xl font-black font-headline tracking-tight">Reviewers Shape What Sieve Becomes</h3>
                            <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                        </div>
                        <p className="text-lg text-slate-400 font-body leading-relaxed max-w-2xl mx-auto">
                            Sieve is currently recruiting reviewers for its pilot phase — both from direct professional networks and from professionals who discover Sieve independently and wish to contribute. The pilot focuses on a narrow set of high-skill technical roles in statistics, data science, and related fields, allowing Sieve to test and refine the evaluation system in a well-defined domain before expanding.
                        </p>
                        <p className="text-base text-slate-400 font-body leading-relaxed max-w-2xl mx-auto">
                            Pilot reviewers will be among the first to evaluate candidates through Sieve's peer-review and agreement-validation system. Pilot reviewers may be eligible to participate in the platform reward system once it launches, subject to the final programme terms.
                        </p>
                        <p className="text-base text-slate-400 font-body leading-relaxed max-w-2xl mx-auto">
                            If you have relevant professional or research experience in statistics, data science, or a related quantitative field and are interested in contributing to a more structured approach to professional evaluation, we would like to hear from you.
                        </p>
                        <div className="pt-4">
                            <Button asChild size="lg" className="rounded-full px-12 py-7 text-xl font-bold shadow-2xl shadow-primary/40 transition-all hover:scale-105 active:scale-95 duration-300">
                                <Link href={getReviewerApplyLink()}>Apply to Become a Reviewer →</Link>
                            </Button>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* FREQUENTLY ASKED QUESTIONS */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl">
                    <div className="space-y-4 text-center mb-16">
                        <h2 className="text-sm font-bold tracking-widest text-primary uppercase font-headline">FAQ</h2>
                        <h3 className="text-3xl font-black font-headline tracking-tight">Frequently Asked Questions</h3>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <Accordion type="single" collapsible className="w-full space-y-4 font-body">
                        {[
                            {
                                q: "Do I need formal credentials to become a reviewer?",
                                a: "Sieve does not require one specific degree, certification, or job title. Reviewer applications are assessed for relevant professional or research experience, domain knowledge, independence, and fit with the roles the reviewer may evaluate. Additional requirements may apply to particular role categories."
                            },
                            {
                                q: "How much time does a review require?",
                                a: "Each assignment has a defined completion window based on the number of candidates and the scope of the review. During the pilot, Sieve expects many assignments to use a target window of approximately 48 hours, subject to operational testing. If clarification questions are submitted during the review, the applicable response and completion timelines will be shown within the platform. If you cannot complete a review within the assigned window, notify Sieve promptly."
                            },
                            {
                                q: "What will I be evaluating?",
                                a: "You will evaluate the anonymised submissions of candidates who have passed a domain knowledge pre-screen and a Sieve eligibility review. The pool you receive contains candidates whose submissions are ready for substantive assessment of role-relevant evidence. You will not be sorting through the full applicant volume. The domain knowledge assessment result does not enter the peer score, role-specific ranking, or Reputation framework."
                            },
                            {
                                q: "Will I know the identities of the candidates I review?",
                                a: "No. Submissions are processed to remove identifying references — including names, locations, institution names, employer names, and other information that could reveal identity. You evaluate only the work and the role-relevant experience and qualifications presented. If you believe you have inadvertently identified a candidate, stop your evaluation, notify Sieve, and recuse yourself."
                            },
                            {
                                q: "Can I ask candidates questions during the review?",
                                a: "Yes. Sieve includes a structured text interface through which you can pose clarifying questions if you need more information to complete your assessment. Questions are screened through Sieve before delivery. Once the candidate responds, the approved question and response become part of the common evaluation record available to every reviewer on the panel — ensuring that all reviewers assess each candidate using the same information. The applicable response and completion timelines will be shown within the platform."
                            },
                            {
                                q: "What happens if reviewers do not agree sufficiently?",
                                a: "If the agreement check determines that the initial panel did not agree sufficiently, the panel expands from three to five reviewers and Sieve applies its predefined expansion protocol before determining whether an agreement-supported ranking can be produced."
                            },
                            {
                                q: "What if I have a conflict of interest?",
                                a: "You must disclose any current, recent, or material professional, academic, financial, supervisory, or personal relationship that could reasonably affect your independence or create the appearance of bias. Sieve performs internal conflict screening using candidate information that remains hidden from you — you will receive a reassignment notice without being told the candidate's identity. If a conflict arises during your review, stop your evaluation immediately and notify Sieve."
                            },
                            {
                                q: "How are reviewer rewards determined?",
                                a: "Reviewers may earn platform rewards for eligible assignments completed in accordance with Sieve's standards. Reward eligibility may consider completion within the assigned window, completeness, adherence to evaluation procedures, and compliance with reviewer requirements. Final criteria will be disclosed before the reward system becomes operational. Learn more at primetoken.io."
                            },
                            {
                                q: "What is the Prime token?",
                                a: "Prime is associated with Sieve's planned contributor reward system. The system remains under development and subject to final technical, operational, and legal review. Current information will be published at primetoken.io."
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
                        <Button asChild variant="outline" className="rounded-full font-bold transition-all duration-300 hover:scale-105 active:scale-95">
                            <Link href="/faq">
                                See More FAQs <ArrowRight className="ml-2 h-4 w-4" />
                            </Link>
                        </Button>
                    </div>
                </ScrollReveal>
            </section>

            {/* CLOSING CTA */}
            <section className="py-24 px-4 bg-slate-900 text-white relative overflow-hidden">
                <HexagonGrid />
                <ScrollReveal className="container mx-auto text-center relative z-10 space-y-10">
                    <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tight leading-tight">
                        Help build a more structured standard for professional evaluation.
                    </h2>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto font-body">
                        If you have the expertise and the independence to assess work in your field, Sieve wants to hear from you.
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-6 pt-4 font-body">
                        <Button asChild size="lg" className="bg-primary hover:bg-primary/90 text-slate-950 rounded-full px-10 py-7 text-xl font-bold shadow-2xl shadow-primary/40 transition-all hover:scale-105 active:scale-95 duration-300">
                            <Link href={getReviewerApplyLink()}>Apply to Become a Reviewer →</Link>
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
