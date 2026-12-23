'use client';

import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { 
    ArrowRight, 
    ShieldCheck, 
    Star, 
    TrendingUp, 
    Layers, 
    History, 
    MessageSquare, 
    DollarSign, 
    UserCheck, 
    Lock,
    Briefcase,
    GraduationCap,
    Clock,
    Award,
    FileText,
    CheckCircle2
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { HexagonGrid } from "@/components/animations/hexagon-grid";

const reputationIndicators = [
    {
        name: "Level",
        icon: Star,
        description: "Where you typically rank among candidates in your field, expressed as a median peer-assessed percentile across completed evaluations."
    },
    {
        name: "Trend",
        icon: TrendingUp,
        description: "Whether your percentile ranking is stable, improving, or changing over time."
    },
    {
        name: "Consistency",
        icon: History,
        description: "How tightly your percentile rankings cluster across completed evaluations."
    },
    {
        name: "Depth",
        icon: Layers,
        description: "How many completed evaluations with agreement-supported rankings support your profile, indicating how much weight can be placed on the other three indicators."
    }
];

const whoItsFor = [
    {
        label: "The professional who keeps losing contracts on price",
        text: "You are capable, but conventional platforms push you to undercut competitors to win work. Sieve removes price from the evaluation entirely.",
        icon: DollarSign
    },
    {
        label: "The professional whose institutional background is not recognised abroad",
        text: "Your degree, your institution, or your country of origin carries less signal weight with foreign clients than your actual capability. Sieve's anonymisation removes those signals.",
        icon: GraduationCap
    },
    {
        label: "The professional building a career across multiple clients and projects",
        text: "Your career does not fit neatly into a permanent track. Sieve gives you a portable, peer-assessed record that travels with you across engagements.",
        icon: Briefcase
    },
    {
        label: "The skilled graduate entering the market",
        text: "Demonstrate evidence of capability directly, without needing an established client history or recognized credentials to signal them first.",
        icon: Award
    },
    {
        label: "The experienced professional seeking additional income",
        text: "Pursue additional work while being evaluated anonymously during the initial assessment process, letting your expertise be the sole factor.",
        icon: Clock
    }
];

const faqs = [
    {
        question: "Do I need to create new documents to apply on Sieve?",
        answer: "No. You submit what you already have - your résumé, work samples, portfolio, or cover letter. Sieve standardises and anonymises your materials before they reach reviewers."
    },
    {
        question: "What if a reviewer asks me a question during evaluation?",
        answer: "Reviewers can send you clarifying questions through Sieve's text interface if they need more information. You respond directly, and both are screened to preserve anonymity."
    },
    {
        question: "Will I know who reviewed my work?",
        answer: "No. The evaluation is double-blind. You do not know who reviewed your submission, and reviewers do not know whose work they evaluated."
    },
    {
        question: "What if the reviewers do not agree?",
        answer: "If the SSM determines agreement is insufficient, the panel expands from three to five reviewers and Sieve applies its predefined expansion protocol."
    },
    {
        question: "What happens if I am not selected?",
        answer: "Your agreement-supported role-specific ranking still contributes to your Reputation. The client's final choice does not replace or alter that ranking."
    },
    {
        question: "Can I remain anonymous to the client?",
        answer: "Your identity is hidden from peer reviewers during evaluation. Once a client selects you from the ranked shortlist, they will know who you are to engage you for the work."
    }
];

export default function ForProfessionalsPage() {
    return (
        <PublicPageLayout>
            {/* HERO SECTION */}
            <section className="relative bg-background py-20 md:py-32 overflow-hidden border-b border-border">
                <div className="absolute top-0 right-0 w-1/2 h-full bg-primary/5 -skew-x-12 transform translate-x-1/4 pointer-events-none" />
                <div className="container mx-auto px-4 relative z-10">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <motion.div
                            initial={{ opacity: 0, x: -30 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ duration: 0.8 }}
                            className="space-y-8"
                        >
                            <h1 className="text-5xl md:text-7xl font-black font-headline tracking-tighter leading-[0.9] text-foreground">
                                Let The <br />
                                <span className="text-primary">Work Speak.</span>
                            </h1>
                            <p className="text-xl md:text-2xl text-muted-foreground leading-relaxed font-body max-w-xl">
                                On Sieve, you are not ranked by price, name recognition, or where you are from. You are evaluated anonymously by peers who know the field.
                            </p>
                            <div className="flex flex-wrap gap-4 pt-4">
                                <Button asChild size="lg" className="rounded-full px-8 py-7 text-lg font-bold shadow-xl shadow-primary/20 transition-transform hover:scale-105">
                                    <Link href="/signup?role=candidate">Sign Up as a Professional →</Link>
                                </Button>
                                <Button asChild variant="outline" size="lg" className="rounded-full px-8 py-7 text-lg font-bold border-border bg-background hover:bg-muted transition-all">
                                    <Link href="#how-it-works">See How Evaluation Works →</Link>
                                </Button>
                            </div>
                        </motion.div>
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            transition={{ duration: 1, delay: 0.2 }}
                            className="relative aspect-square w-full max-w-[500px] mx-auto lg:ml-auto"
                        >
                            <div className="absolute inset-0 bg-primary/10 rounded-3xl blur-[80px] opacity-40 animate-pulse" />
                            <Image 
                                src="/candidate.jpg"
                                alt="Professional looking empowered at work"
                                fill
                                className="object-cover rounded-3xl shadow-2xl border border-border relative z-10 object-top"
                                data-ai-hint="professional empowered"
                            />
                        </motion.div>
                    </div>
                </div>
            </section>

            {/* SECTION 1 - THE PROBLEM */}
            <section className="py-24 px-4 bg-muted/20 border-b border-border">
                <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                    <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tight">You Have the Skills. The System Doesn't See Them.</h2>
                    <div className="h-1.5 w-24 bg-primary mx-auto rounded-full" />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-12 text-left mt-12">
                        <div className="space-y-6 text-lg text-muted-foreground leading-relaxed font-body">
                            <p>If you have ever lost a contract to someone who bid lower, been passed over because your institution was unfamiliar to a foreign client, or watched a platform's star rating system reward relationships over results - you already understand the problem Sieve was built to solve.</p>
                            <p>On conventional freelance and talent platforms, professionals are frequently judged by client reviews, price, and the perceived prestige of their credentials. None of these, on its own, reliably establishes role-specific capability.</p>
                        </div>
                        <div className="space-y-6 text-lg text-muted-foreground leading-relaxed font-body">
                            <p>A client who commissions a statistical analysis may not be able to distinguish a rigorous analysis from a superficially plausible one. A peer statistician can.</p>
                            <p className="font-bold text-foreground bg-primary/5 p-6 rounded-2xl border-l-4 border-primary">
                                Sieve puts the evaluation in the hands of the people best qualified to make it - professionals working in the same field as you.
                            </p>
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 2 - DIFFERENTIATORS */}
            <section id="how-it-works" className="py-24 px-4 bg-background">
                <ScrollReveal className="container mx-auto">
                    <h2 className="text-center text-3xl md:text-4xl font-black font-headline mb-16 uppercase tracking-tight">Four Things That Make Sieve Different</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-6xl mx-auto">
                        {[
                            {
                                title: "Your identity is removed",
                                text: "Your résumé is converted into a Sieve-standardised format. Your name, location, institution, and employer names are removed. Your work and relevant experience compete on their own terms.",
                                icon: Lock
                            },
                            {
                                title: "Evaluated by qualified peers",
                                text: "A panel of qualified peer reviewers independently scores your work. Every ranking is backed by the Sieve Statistical Method, ensuring consensus-driven proof of capability.",
                                icon: UserCheck
                            },
                            {
                                title: "Go deeper than a submission",
                                text: "Reviewers can pose clarifying questions through a structured text interface. This allows you to demonstrate capability beyond what was captured in your initial documents.",
                                icon: MessageSquare
                            },
                            {
                                title: "Not competing on price",
                                text: "There is no public bidding. You are ranked by the quality of your work. Negotiation happens directly with the client only after you make the shortlist.",
                                icon: DollarSign
                            }
                        ].map((item, i) => (
                            <div key={i} className="p-8 rounded-3xl border border-border bg-white hover:border-primary/50 hover:shadow-xl transition-all duration-300 flex flex-col gap-4">
                                <div className="p-3 w-fit rounded-2xl bg-primary/10 border border-primary/20">
                                    <item.icon className="h-6 w-6 text-primary" />
                                </div>
                                <h3 className="text-2xl font-bold font-headline">{item.title}</h3>
                                <p className="text-muted-foreground leading-relaxed">{item.text}</p>
                            </div>
                        ))}
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 3 - STEPS */}
            <section className="py-24 px-4 bg-slate-950 text-white relative overflow-hidden">
                <HexagonGrid />
                <ScrollReveal className="container mx-auto relative z-10">
                    <div className="text-center mb-20 space-y-4">
                        <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tight">How It Works For You</h2>
                        <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                        {[
                            { step: "01", title: "Create Profile", text: "Standard onboarding: your field, experience level, and availability." },
                            { step: "02", title: "Apply for Roles", text: "Submit existing materials. We standardise and anonymise them for you." },
                            { step: "03", title: "Get Evaluated", text: "Independent peer assessment. Respond to questions to prove capability." },
                            { step: "04", title: "Build Reputation", text: "Accumulate role-specific rankings that prove your capability over time." }
                        ].map((item, i) => (
                            <div key={i} className="space-y-4 p-6 rounded-2xl bg-white/5 border border-white/10">
                                <div className="text-4xl font-black text-primary/40 font-headline">{item.step}</div>
                                <h3 className="text-xl font-bold font-headline">{item.title}</h3>
                                <p className="text-slate-400 text-sm leading-relaxed">{item.text}</p>
                            </div>
                        ))}
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 4 - REPUTATION */}
            <section className="py-24 px-4 bg-background border-y border-border">
                <ScrollReveal className="container mx-auto max-w-6xl">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                        <div className="space-y-8">
                            <Badge variant="outline" className="text-primary border-primary/30 px-4 py-1 rounded-full uppercase tracking-widest text-xs font-bold bg-primary/5">
                                Your Reputation
                            </Badge>
                            <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tight">What Builds Over Time</h2>
                            <p className="text-lg text-muted-foreground leading-relaxed">
                                Your Reputation is built from agreement-supported, role-specific rankings across completed Sieve evaluations. It is a portable, peer-validated record that belongs to you.
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {reputationIndicators.map((indicator, i) => (
                                    <Card key={i} className="border border-border shadow-sm bg-muted/5">
                                        <CardContent className="p-6 space-y-2">
                                            <indicator.icon className="h-5 w-5 text-primary mb-2" />
                                            <p className="font-bold font-headline">{indicator.name}</p>
                                            <p className="text-xs text-muted-foreground leading-relaxed">{indicator.description}</p>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        </div>
                        <div className="relative aspect-square rounded-3xl overflow-hidden shadow-2xl border border-border bg-muted/30 p-8">
                             <div className="absolute inset-0 flex items-center justify-center opacity-10">
                                <HexagonGrid />
                             </div>
                             <Image 
                                src="/candidate.webp"
                                alt="Professional Reputation Concept"
                                fill
                                className="object-cover"
                                data-ai-hint="reputation visualization"
                            />
                        </div>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 5 - WHO THIS IS FOR */}
            <section className="py-24 px-4 bg-muted/10 border-b border-border">
                <ScrollReveal className="container mx-auto">
                    <h2 className="text-center text-3xl md:text-4xl font-black font-headline mb-16 uppercase tracking-tight">Sieve Was Built for Professionals Like These</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
                        {whoItsFor.map((profile, i) => (
                            <div key={i} className="p-8 rounded-3xl bg-white border border-border space-y-4">
                                <div className="p-2 w-fit rounded-lg bg-primary/5">
                                    <profile.icon className="h-5 w-5 text-primary" />
                                </div>
                                <h3 className="text-lg font-bold font-headline leading-tight">{profile.label}</h3>
                                <p className="text-muted-foreground text-sm leading-relaxed">{profile.text}</p>
                            </div>
                        ))}
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 6 - FEES */}
            <section className="py-24 px-4 bg-background">
                <ScrollReveal className="container mx-auto max-w-3xl text-center space-y-8">
                    <h2 className="text-3xl md:text-4xl font-black font-headline tracking-tight">The Fee Structure</h2>
                    <p className="text-lg text-muted-foreground leading-relaxed">
                        Signing up and applying for pilot roles is <strong>free</strong>. Any platform fee associated with a paid engagement will be disclosed clearly before you accept the role. 
                    </p>
                    <div className="p-8 bg-primary/5 border border-primary/20 rounded-3xl">
                        <p className="text-muted-foreground italic text-sm">
                            You will not be charged simply for applying or participating in an evaluation. Sieve earns only when you do.
                        </p>
                    </div>
                </ScrollReveal>
            </section>

            {/* SECTION 7 - PILOT ACCESS */}
            <section className="py-24 px-4 bg-slate-900 text-white relative overflow-hidden">
                <HexagonGrid />
                <ScrollReveal className="container mx-auto text-center relative z-10 space-y-10">
                    <h2 className="text-4xl md:text-6xl font-black font-headline tracking-tight leading-tight">Sieve is New. Be Among The First.</h2>
                    <p className="text-xl text-slate-400 max-w-2xl mx-auto font-body">
                        Join the pilot phase in statistics and data science. Build your Reputation before the platform opens more broadly.
                    </p>
                    <Button asChild size="lg" className="bg-primary hover:bg-primary/90 rounded-full px-12 py-8 text-xl font-bold shadow-2xl shadow-primary/40 transition-transform hover:scale-105">
                        <Link href="/signup?role=candidate">Sign Up for Pilot Access →</Link>
                    </Button>
                </ScrollReveal>
            </section>

            {/* FAQ SECTION */}
            <section className="py-24 px-4 bg-muted/10">
                <ScrollReveal className="container mx-auto max-w-4xl">
                    <h2 className="text-center text-3xl font-black font-headline mb-16 uppercase tracking-tight">Frequently Asked Questions</h2>
                    <Accordion type="single" collapsible className="w-full space-y-4">
                        {faqs.map((faq, index) => (
                            <AccordionItem value={`item-${index}`} key={index} className="border border-border rounded-2xl px-6 bg-white shadow-sm overflow-hidden">
                                <AccordionTrigger className="text-left text-lg font-bold font-headline hover:no-underline py-6">{faq.question}</AccordionTrigger>
                                <AccordionContent className="text-muted-foreground pb-6 text-base leading-relaxed font-body">
                                    {faq.answer}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </ScrollReveal>
            </section>

            {/* CLOSING CTA */}
            <section className="py-24 px-4 bg-background border-t border-border">
                <ScrollReveal className="container mx-auto text-center space-y-8">
                    <h2 className="text-4xl font-black font-headline tracking-tight">Your work is your proof. Let it speak.</h2>
                    <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
                        Join Sieve's pilot and be assessed on what you can do - not where you are from, not where you studied, and not what clients have said about you before.
                    </p>
                    <div className="flex flex-wrap justify-center items-center gap-6 pt-4 font-body">
                        <Button asChild size="lg" className="rounded-full px-10 py-7 text-lg font-bold shadow-xl shadow-primary/10">
                            <Link href="/signup?role=candidate">Sign Up as a Professional →</Link>
                        </Button>
                        <Button asChild variant="outline" size="lg" className="rounded-full px-10 py-7 text-lg font-bold border-border">
                            <Link href="/why-sieve">Learn How Evaluation Works →</Link>
                        </Button>
                    </div>
                </ScrollReveal>
            </section>
        </PublicPageLayout>
    );
}