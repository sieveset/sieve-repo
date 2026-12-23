'use client';

import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { 
    ArrowRight, 
    CheckCircle2, 
    Loader2, 
    Star, 
    Mail, 
    Phone, 
    MapPin, 
    Briefcase, 
    User, 
    ShieldCheck, 
    HelpCircle, 
    Quote, 
    Award,
    BarChart3,
    TrendingUp,
    History,
    Layers
} from "lucide-react";
import { format } from "date-fns";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import React, { useEffect, useState } from "react";
import Image from 'next/image';
import { PublicPageLayout } from "@/components/layout/public-page-layout";
import Link from "next/link";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { HexagonGrid } from "@/components/animations/hexagon-grid";
import { motion, AnimatePresence } from "framer-motion";
import { db } from '@/lib/firebase';
import { collection, query, where, orderBy, limit, onSnapshot } from 'firebase/firestore';

const faqs = [
  {
    question: "What makes Sieve different from Upwork, Toptal, or Fiverr?",
    answer: "Those platforms depend on client reviews and whatever candidates say about themselves. Sieve uses anonymous peer review instead. Qualified professionals in the same field look at the actual work and score it independently. Then we run a statistical check to see whether the reviewers agree enough to trust the result. What you get is a peer-validated, ranked shortlist - not a pile of star ratings or self-reported profiles."
  },
  {
    question: "What is the concordance test?",
    answer: "It's a statistical check we run to see how much the reviewers agree with each other. If they agree enough, we combine their scores into a final ranking. If they don't agree enough, we bring in more reviewers until they do. Every ranking on Sieve is backed by real reviewer agreement - not a random average of a few opinions."
  },
  {
    question: "What is a professional's Reputation on Sieve?",
    answer: "Every job you complete on Sieve adds a peer-validated skill score to your record. Over time, these scores build into your Reputation - a long-term record of what you can do, across different jobs and different reviewers. It belongs to you and it moves with you."
  },
  {
    question: "Who are the peer reviewers?",
    answer: "They're qualified professionals working in the same field as the person they're reviewing. They review anonymously and never know who they're scoring. We track reviewer accuracy and consistency over time - reviewers who are consistently reliable earn platform rewards. Learn more at primetoken.io."
  },
  {
    question: "Is there a fee to post a job?",
    answer: "No. Posting a role on Sieve is free for clients. We take a small percentage only from completed jobs, paid by the professional from what they earn. No recruiter fees. No premium accounts. No bidding costs."
  },
  {
    question: "Can a professional stay anonymous?",
    answer: "Yes. When you submit work on Sieve, your identity, location, earnings history, and educational background are hidden from reviewers. This removes bias based on where you're from, where you studied, or how you present yourself."
  },
  {
    question: "What kinds of roles can be posted on Sieve?",
    answer: "Right now, Sieve focuses on high-skill technical roles - particularly in statistics, data science, and related quantitative fields. We're building toward any kind of professional work that can be documented, anonymised, and peer-reviewed. This includes short freelance engagements, contract work, and permanent employment placements."
  },
  {
    question: "What happens if reviewers don't agree?",
    answer: "If the statistical check shows the reviewers aren't aligned enough, we bring in more reviewers and continue until they are. The client is kept informed throughout, and receives the final ranking only once we're confident the reviewers genuinely agree."
  }
];

const reputationIndicators = [
    {
        name: "Level",
        icon: BarChart3,
        description: "Median peer-validated percentile rank across completed evaluations."
    },
    {
        name: "Trend",
        icon: TrendingUp,
        description: "Direction of change in percentile rank over time."
    },
    {
        name: "Consistency",
        icon: History,
        description: "Spread of percentile ranks, indicating reliability of performance."
    },
    {
        name: "Depth",
        icon: Layers,
        description: "Number of completed evaluations supporting the profile."
    }
];

export default function Home() {
    const [testimonials, setTestimonials] = useState<any[]>([]);
    const [testimonialsLoading, setTestimonialsLoading] = useState(true);
    const [blogs, setBlogs] = useState<any[]>([]);
    const [blogsLoading, setBlogsLoading] = useState(true);

    useEffect(() => {
        const q = query(collection(db, 'testimonials'), orderBy('createdAt', 'desc'), limit(6));
        const unsubscribe = onSnapshot(q, (snapshot) => {
            const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            setTestimonials(data);
            setTestimonialsLoading(false);
        }, (error) => {
            console.error('Error fetching testimonials:', error);
            setTestimonialsLoading(false);
        });
        return () => unsubscribe();
    }, []);

    useEffect(() => {
        const postsQuery = query(
            collection(db, 'posts'),
            where('status', '==', 'published'),
            orderBy('createdAt', 'desc'),
            limit(4)
        );
        const unsubscribe = onSnapshot(postsQuery, (snapshot) => {
            const blogData = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setBlogs(blogData);
            setBlogsLoading(false);
        }, (err) => {
            console.error("Error fetching market insights preview:", err);
            setBlogsLoading(false);
        });
        return () => unsubscribe();
    }, []);

  return (
    <PublicPageLayout>
        {/* SECTION 1 - HERO */}
        <section className="relative bg-slate-950 min-h-[1000px] flex items-center py-20 px-4 overflow-hidden border-b border-white/5">
            <div className="absolute inset-0 z-0">
                <HexagonGrid />
            </div>
            <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent"></div>
            
            <div className="container mx-auto relative z-10 text-center">
                <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8 }}
                    className="max-w-5xl mx-auto space-y-8"
                >
                    <h1 className="text-3xl md:text-6xl font-black font-headline text-white leading-normal">
                        Client Reviews Measure Satisfaction. <br className="hidden md:block" />
                        <span className="text-primary">Peer Review Measures Skill.</span>
                    </h1>
                    <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto leading-relaxed font-body">
                        No résumé prestige. No bidding wars. No star ratings. Just real skill, peer-validated by people who know the work.
                    </p>
                    <div className="flex flex-wrap justify-center gap-6 pt-4">
                        <Button asChild size="lg" className="rounded-full px-10 py-7 text-lg font-bold shadow-2xl shadow-primary/20 bg-primary hover:bg-primary/90 transition-all hover:scale-105">
                            <Link href="/signup?role=client">Start Hiring Smarter</Link>
                        </Button>
                        <Button asChild variant="outline" size="lg" className="rounded-full px-10 py-7 text-lg font-bold border-white/40 text-white bg-transparent hover:bg-white/10 transition-all hover:scale-105">
                            <Link href="/why-sieve">See How It Works</Link>
                        </Button>
                    </div>
                </motion.div>
            </div>
        </section>

        {/* SECTION 2 - ONE PLATFORM. THREE REASONS TO JOIN. */}
        <section className="bg-background py-24 px-4 border-b border-border">
            <ScrollReveal className="container mx-auto">
                <Tabs defaultValue="clients" className="w-full max-w-5xl mx-auto">
                    <div className="text-center mb-12">
                        <h2 className="text-2xl font-bold font-headline mb-4 uppercase tracking-tight">ONE PLATFORM. THREE REASONS TO JOIN.</h2>
                        <p className="text-muted-foreground">Sieve serves three kinds of people. Each one gets something they can't find anywhere else.</p>
                    </div>
                    <TabsList className="flex flex-col md:grid md:grid-cols-3 h-auto md:h-16 bg-muted/30 p-2 md:p-1.5 rounded-2xl border border-border/50 gap-2 md:gap-0">
                        <TabsTrigger value="clients" className="rounded-xl font-bold py-3 md:py-0 data-[state=active]:bg-background data-[state=active]:shadow-lg">FOR CLIENTS</TabsTrigger>
                        <TabsTrigger value="professionals" className="rounded-xl font-bold py-3 md:py-0 data-[state=active]:bg-background data-[state=active]:shadow-lg">FOR PROFESSIONALS</TabsTrigger>
                        <TabsTrigger value="reviewers" className="rounded-xl font-bold py-3 md:py-0 data-[state=active]:bg-background data-[state=active]:shadow-lg">FOR REVIEWERS</TabsTrigger>
                    </TabsList>
                    
                    <div className="mt-12 overflow-hidden">
                        <AnimatePresence mode="wait">
                            <TabsContent value="clients" className="outline-none m-0" key="clients">
                                <motion.div 
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.3 }}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
                                >
                                    <div className="space-y-6">
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest text-center">
                                            Hire on Proof
                                        </div>
                                        <h3 className="text-3xl font-black font-headline tracking-tight leading-tight">Hire on Proof, Not Guesswork</h3>
                                        <p className="text-lg text-muted-foreground leading-relaxed font-body">
                                            Post a role. Qualified peers review every submission anonymously. You get a ranked shortlist - not a stack of résumés, not star ratings, not recruiter opinion. 
                                        </p>
                                        <p className="text-lg text-muted-foreground leading-relaxed font-body">
                                            Every candidate has been peer-validated by people who work in the same field, under a double-blind process, with proof that the reviewers agreed.
                                        </p>
                                        <div className="bg-primary/5 p-4 rounded-xl border border-primary/20 font-medium text-primary">
                                            "You hire the best person for the job. Not just the best reviewed."
                                        </div>
                                        <Button asChild size="lg" className="rounded-full shadow-xl shadow-primary/10">
                                            <Link href="/signup?role=client">Start Hiring →</Link>
                                        </Button>
                                    </div>
                                    <div className="relative aspect-square rounded-3xl overflow-hidden border border-border shadow-2xl">
                                        <Image 
                                            src="/business.webp"
                                            alt="Business professional illustration"
                                            fill
                                            className="object-cover object-top"
                                            data-ai-hint="business office"
                                        />
                                    </div>
                                </motion.div>
                            </TabsContent>

                            <TabsContent value="professionals" className="outline-none m-0" key="professionals">
                                <motion.div 
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.3 }}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
                                >
                                    <div className="space-y-6">
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-accent/10 border border-accent/20 text-accent text-xs font-bold uppercase tracking-widest text-center">
                                            Earn on Merit
                                        </div>
                                        <h3 className="text-3xl font-black font-headline tracking-tight leading-tight">Let Your Work Speak</h3>
                                        <p className="text-lg text-muted-foreground leading-relaxed font-body">
                                            Where you live, how you sound, or where you went to school doesn't affect your score. Your submission stays anonymous. You're judged only on what you built or delivered.
                                        </p>
                                        <p className="text-lg text-muted-foreground leading-relaxed font-body">
                                            Every job you complete adds to your Reputation - a growing record of peer-validated skill that belongs to you and travels with you. You're not competing on price. You're competing on ability.
                                        </p>
                                        <div className="bg-accent/5 p-4 rounded-xl border border-accent/20 font-medium text-accent">
                                            "You're not competing on price. You're competing on ability."
                                        </div>
                                        <Button asChild size="lg" className="rounded-full shadow-xl shadow-accent/10 bg-accent hover:bg-accent/90">
                                            <Link href="/professional/find-jobs">Find Work →</Link>
                                        </Button>
                                    </div>
                                    <div className="relative aspect-square rounded-3xl overflow-hidden border border-border shadow-2xl">
                                        <Image 
                                            src="/candidate.webp"
                                            alt="Professional candidate illustration"
                                            fill
                                            className="object-cover object-top"
                                            data-ai-hint="professional candidate"
                                        />
                                    </div>
                                </motion.div>
                            </TabsContent>

                            <TabsContent value="reviewers" className="outline-none m-0" key="reviewers">
                                <motion.div 
                                    initial={{ opacity: 0, x: 20 }}
                                    animate={{ opacity: 1, x: 0 }}
                                    exit={{ opacity: 0, x: -20 }}
                                    transition={{ duration: 0.3 }}
                                    className="grid grid-cols-1 md:grid-cols-2 gap-12 items-center"
                                >
                                    <div className="space-y-6">
                                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-bold uppercase tracking-widest text-center">
                                            Validate Quality
                                        </div>
                                        <h3 className="text-3xl font-black font-headline tracking-tight leading-tight">Your Expertise Has Value</h3>
                                        <p className="text-lg text-muted-foreground leading-relaxed font-body">
                                            Reviewers are the heart of Sieve. When you review someone's work, you do it anonymously and independently, without knowing who they are.
                                        </p>
                                        <p className="text-lg text-muted-foreground leading-relaxed font-body">
                                            Reviewer agreement and scoring consistency are monitored internally as the evaluation system develops. The more consistent you are, the more you earn.
                                        </p>
                                        <div className="bg-primary/5 p-4 rounded-xl border border-primary/20 font-medium text-primary">
                                            "Reviewing keeps your own skills sharp. And it pays."
                                        </div>
                                        <Button asChild size="lg" className="rounded-full shadow-xl shadow-primary/10">
                                            <Link href="/signup?role=reviewer">Join as a Reviewer →</Link>
                                        </Button>
                                    </div>
                                    <div className="relative aspect-square rounded-3xl overflow-hidden border border-border shadow-2xl">
                                        <Image 
                                            src="/reviewer.webp"
                                            alt="Expert reviewer illustration"
                                            fill
                                            className="object-cover object-top"
                                            data-ai-hint="expert reviewer"
                                        />
                                    </div>
                                </motion.div>
                            </TabsContent>
                        </AnimatePresence>
                    </div>
                </Tabs>
            </ScrollReveal>
        </section>

        {/* SECTION 3 - THE PROBLEM */}
        <section className="py-24 px-4 bg-muted/10 border-y border-border text-center">
            <ScrollReveal className="container mx-auto max-w-5xl">
                <div className="space-y-8">
                    <h2 className="text-4xl md:text-5xl font-black font-headline leading-normal tracking-tight">Résumés and Reviews Don't Show Real Skill</h2>
                    <div className="h-1.5 w-24 bg-primary rounded-full mx-auto"></div>
                    <div className="space-y-6 text-lg md:text-xl text-muted-foreground font-body leading-relaxed max-w-3xl mx-auto">
                        <p>A résumé tells you what someone says they can do. A client review tells you how a client felt about the job. Neither one tells you how good the work actually was.</p>
                        <p>A client can be happy with average work. A client can be unhappy with work that was actually excellent. Client reviews measure feelings, not skill. And yet almost every freelance platform runs on exactly that.</p>
                        <p>Sieve works differently. We believe the fairest way to judge someone's skill is simple: have other skilled people in the same field look at the actual work and score it.</p>
                    </div>
                    <div className="bg-white p-10 rounded-3xl shadow-xl border border-border relative max-w-2xl mx-auto mt-12">
                        <Quote className="absolute top-6 left-6 h-12 w-12 text-primary/10 -z-0" />
                        <p className="text-xl font-medium text-foreground leading-relaxed relative z-10">
                            "Peers can't be charmed. They can't be pressured. They only see what was produced. That's the difference between an opinion and a real result."
                        </p>
                    </div>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 4 - HOW IT WORKS (DARK MODE) */}
        <section className="py-24 md:py-32 px-4 bg-slate-950 text-white relative overflow-hidden">
            <div className="absolute inset-0 z-0">
                <HexagonGrid />
            </div>
            <ScrollReveal className="container mx-auto relative z-10">
                <div className="text-center mb-20 space-y-4">
                    <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tight">Three Steps. No Résumé Prestige. No Bidding. No Star Ratings.</h2>
                    <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 max-w-6xl mx-auto">
                    {[
                        { 
                            step: "Step 1", 
                            title: "Post a Role", 
                            text: "A client posts a role on Sieve. Interested professionals submit their work without revealing who they are. Reviewers never see a name, a location, or how much someone charges. No public bidding. No underpricing. No bias based on where you live or where you went to school.",
                            icon: Briefcase
                        },
                        { 
                            step: "Step 2", 
                            title: "Peer Review", 
                            text: "A panel of qualified peer reviewers looks at each submission and scores it from 0 to 100, independently of each other. Sieve then runs a statistical check to see how much the reviewers actually agree. If they don't agree enough, we bring in more reviewers until they do. Every score you see is backed by real agreement - not one person's opinion.",
                            icon: ShieldCheck
                        },
                        { 
                            step: "Step 3", 
                            title: "Hire With Proof", 
                            text: "Receive a ranked shortlist. Every name on it comes with a score and proof that reviewers agreed on it. Pick whoever fits best and agree on pay directly. No recruiter. No middleman. No guesswork. Sieve gives you the evidence. The decision is always yours.",
                            icon: CheckCircle2
                        }
                    ].map((item, i) => (
                        <div key={i} className="group p-8 rounded-3xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-primary/30 transition-all duration-300 space-y-6">
                            <div className="flex justify-between items-center">
                                <div className="text-2xl font-black text-primary/40 font-headline group-hover:text-primary transition-colors uppercase tracking-widest">{item.step}</div>
                                <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20">
                                    <item.icon className="h-6 w-6 text-primary" />
                                </div>
                            </div>
                            <h3 className="text-2xl font-bold font-headline">{item.title}</h3>
                            <p className="text-slate-400 text-sm leading-relaxed font-body">{item.text}</p>
                        </div>
                    ))}
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 5 - SKILL AND MERIT */}
        <section className="py-24 px-4 bg-background overflow-hidden relative border-t border-border">
            <ScrollReveal className="container mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                    <div className="space-y-10">
                        <div className="space-y-4">
                            <Badge variant="outline" className="text-primary border-primary/30 px-4 py-1 rounded-full uppercase tracking-widest text-xs font-bold bg-primary/5">
                                Definitions Matter
                            </Badge>
                            <h2 className="text-4xl md:text-6xl font-black font-headline tracking-tighter leading-tight">Two Things No Other Platform Actually Measures</h2>
                        </div>
                        
                        <div className="space-y-12">
                            <div className="flex gap-6 items-start group">
                                <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0 border border-primary/20 group-hover:bg-primary group-hover:text-white transition-all duration-500">
                                    <Star className="h-6 w-6" />
                                </div>
                                <div>
                                    <h4 className="text-2xl font-bold font-headline mb-2">Skill</h4>
                                    <p className="text-muted-foreground leading-relaxed">What you can do right now, for this job, compared to everyone else who applied. Every time Sieve runs a peer review, it produces a real, peer-validated score for that one job. That's what the client sees on their shortlist.</p>
                                </div>
                            </div>
                            <div className="flex gap-6 items-start group">
                                <div className="h-12 w-12 rounded-2xl bg-accent/10 flex items-center justify-center shrink-0 border border-accent/20 group-hover:bg-accent group-hover:text-white transition-all duration-500">
                                    <Award className="h-6 w-6" />
                                </div>
                                <div>
                                    <h4 className="text-2xl font-bold font-headline mb-2">Merit</h4>
                                    <p className="text-muted-foreground leading-relaxed">What builds up over time - every job you complete on Sieve adds to it. We call this your Reputation: a record that's yours, that grows stronger with every job, and that travels with you no matter where you go next.</p>
                                </div>
                            </div>
                        </div>

                        <div className="p-8 rounded-3xl bg-slate-900 text-white shadow-2xl relative overflow-hidden">
                             <div className="absolute -right-12 -bottom-12 w-48 h-48 bg-primary/10 rounded-full blur-3xl"></div>
                             <p className="text-lg font-medium leading-relaxed relative z-10">
                                A résumé tells a story about your career. A Reputation proves one.
                             </p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {reputationIndicators.map((indicator, i) => (
                                <Card key={i} className="border border-border shadow-sm">
                                    <CardContent className="p-6 space-y-2">
                                        <indicator.icon className="h-5 w-5 text-primary mb-2" />
                                        <p className="font-bold font-headline">{indicator.name}</p>
                                        <p className="text-xs text-muted-foreground leading-relaxed">{indicator.description}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>

                    <div className="relative">
                        <div className="relative aspect-square rounded-3xl overflow-hidden shadow-2xl border border-border">
                             <Image 
                                src="/shot-3.png"
                                alt="Data and skill visualization"
                                fill
                                className="object-cover"
                                data-ai-hint="analytics dashboard"
                            />
                        </div>
                    </div>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 6 - WHO SIEVE IS FOR */}
        <section className="py-24 px-4 bg-muted/20">
            <ScrollReveal className="container mx-auto text-center max-w-4xl">
                <h2 className="text-4xl md:text-5xl font-black font-headline mb-8 leading-tight">Built for People Whose Work Doesn't Fit in a Box. And the Clients Who Need Them.</h2>
                <div className="space-y-6 text-xl text-muted-foreground leading-relaxed font-body">
                    <p>Sieve is for people whose work doesn't sit neatly inside a normal job title - freelancers, contractors, consultants, independent data scientists and statisticians, and anyone juggling several clients and projects at once.</p>
                    <p>Sieve gives every one of these people the same thing: a fair, anonymous, peer-validated evaluation of what they can actually do - regardless of where they studied, where they live, or what their résumé looks like.</p>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 7 - DIFFERENTIATORS */}
        <section className="py-24 px-4 bg-background">
            <ScrollReveal className="container mx-auto">
                <h2 className="text-center text-3xl md:text-4xl font-black font-headline mb-16 uppercase tracking-tighter">Five Problems We Built Sieve to Solve</h2>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                    {[
                        { title: "Talent quality isn't checked", text: "Most platforms let anyone join. On Sieve, every professional is peer-validated before a client ever sees their name." },
                        { title: "Profiles are self-reported", text: "Résumés and portfolios show what someone says about themselves. Peer review shows what they can actually do. On Sieve, your score comes from your output - not your pitch, not your credentials, not where you went to school." },
                        { title: "Price becomes the deciding factor", text: "Bidding platforms push prices down, and quality with them. On Sieve, there's no public bidding. Professionals are ranked by skill first. Pay is agreed directly between client and professional afterward." },
                        { title: "Everything starts to look the same", text: "When candidates are spread thin across many platforms, quality gets hard to find. Sieve is curated - not a marketplace anyone can join, but a peer-controlled system that continuously evaluates and ranks its professionals." },
                        { title: "It costs too much", text: "Some platforms charge fees that can exceed the cost of the work itself. Sieve takes a small percentage only from completed jobs - paid by the professional from what they earn, not upfront by the client." }
                    ].map((item, index) => (
                        <div key={index} className="p-8 border border-border rounded-3xl hover:border-primary/50 hover:bg-primary/5 transition-all duration-300">
                           <div className="text-primary font-black text-3xl mb-4 font-headline opacity-30">0{index+1}</div>
                           <h3 className="text-xl font-bold font-headline mb-4 leading-tight">{item.title}</h3>
                           <p className="text-muted-foreground text-sm leading-relaxed">{item.text}</p>
                        </div>
                    ))}
                </div>
            </ScrollReveal>
        </section>

        {/* MARKET INSIGHTS PREVIEW SECTION */}
        <section className="py-24 px-4 bg-background border-t border-border">
            <ScrollReveal className="container mx-auto">
                <div className="text-center mb-16 space-y-4">
                    <Badge variant="outline" className="text-primary border-primary/30 px-4 py-1 rounded-full uppercase tracking-widest text-xs font-bold bg-primary/5">
                        Latest News & Research
                    </Badge>
                    <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tight">Market Insights</h2>
                    <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
                        Discover peer-reviewed findings, industry analytics, and talent vetting insights from the Sieve team.
                    </p>
                </div>

                {blogsLoading ? (
                    <div className="flex justify-center items-center h-48">
                        <Loader2 className="h-10 w-10 animate-spin text-primary" />
                    </div>
                ) : blogs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {blogs.map((post) => {
                            const formattedDate = post.createdAt?.toDate
                                ? format(post.createdAt.toDate(), 'MMM d, yyyy')
                                : (post.createdAt ? format(new Date(post.createdAt), 'MMM d, yyyy') : '');

                            return (
                                <Link key={post.id} href={`/blog/${post.id}`} className="group flex">
                                    <Card className="overflow-hidden h-full flex flex-col border-border/80 hover:border-primary/50 transition-all duration-300 hover:shadow-xl w-full">
                                        {post.imageUrl ? (
                                            <div className="aspect-video relative overflow-hidden bg-muted">
                                                <Image
                                                    src={post.imageUrl}
                                                    alt={post.title}
                                                    fill
                                                    className="object-cover group-hover:scale-105 transition-transform duration-300"
                                                />
                                            </div>
                                        ) : (
                                            <div className="aspect-video relative overflow-hidden bg-muted flex items-center justify-center text-muted-foreground">
                                                <BarChart3 className="h-10 w-10 opacity-30" />
                                            </div>
                                        )}
                                        <CardHeader className="p-5 pb-2 flex-grow">
                                            <CardTitle className="text-lg font-bold font-headline group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                                                {post.title}
                                            </CardTitle>
                                            <CardDescription className="text-xs pt-2">{formattedDate}</CardDescription>
                                        </CardHeader>
                                        <CardContent className="p-5 pt-0">
                                            <p className="text-muted-foreground text-xs line-clamp-3 leading-relaxed">
                                                {post.content?.replace(/[#*`_]/g, '').substring(0, 110) || 'No content preview available.'}...
                                            </p>
                                        </CardContent>
                                    </Card>
                                </Link>
                            );
                        })}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-muted/20 rounded-2xl border border-dashed border-border">
                        <p className="text-muted-foreground">No insights published yet. Check back soon!</p>
                    </div>
                )}

                <div className="text-center mt-12">
                    <Button asChild size="lg" variant="outline" className="rounded-full px-8 border-border hover:bg-primary hover:text-white transition-all">
                        <Link href="/blog">View All Market Insights →</Link>
                    </Button>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 8 - FAQ */}
        <section className="py-24 px-4 bg-muted/10">
          <ScrollReveal className="container mx-auto max-w-4xl">
            <h2 className="text-center text-3xl md:text-4xl font-black font-headline mb-16 uppercase tracking-tighter">Frequently Asked Questions</h2>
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
            <div className="text-center mt-12">
                <Button asChild variant="outline" size="lg" className="rounded-full px-8 border-border">
                    <Link href="/faq">See More FAQs →</Link>
                </Button>
            </div>
          </ScrollReveal>
        </section>

        {/* SECTION 9 - CONTACT */}
        <section className="py-24 px-4 bg-background relative overflow-hidden">
            <div className="absolute inset-0 z-0 pointer-events-none opacity-50">
                 <HexagonGrid />
            </div>
            <ScrollReveal className="container mx-auto max-w-5xl text-center relative z-10">
                <h2 className="text-4xl md:text-5xl font-black font-headline mb-4 tracking-tight">Have Questions? We're Here.</h2>
                <p className="text-muted-foreground text-lg max-w-2xl mx-auto mb-16">Get in touch with our team of specialists.</p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-12 text-left">
                    <div className="flex flex-col items-center text-center gap-4 group">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center transition-all group-hover:scale-110">
                            <Mail className="w-8 h-8 text-primary" />
                        </div>
                        <h3 className="font-bold font-headline text-xl">Email Us</h3>
                        <a href="mailto:info@sievescientific.com" className="text-muted-foreground hover:text-primary transition-colors font-medium">info@sievescientific.com</a>
                    </div>
                    <div className="flex flex-col items-center text-center gap-4 group">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center transition-all group-hover:scale-110">
                            <Phone className="w-8 h-8 text-primary" />
                        </div>
                        <h3 className="font-bold font-headline text-xl">Call Us</h3>
                        <p className="text-muted-foreground font-medium">+1 (214) 207-4682</p>
                    </div>
                    <div className="flex flex-col items-center text-center gap-4 group">
                        <div className="w-16 h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center transition-all group-hover:scale-110">
                            <MapPin className="w-8 h-8 text-primary" />
                        </div>
                        <h3 className="font-bold font-headline text-xl">Office</h3>
                        <p className="text-muted-foreground text-sm font-medium leading-relaxed">4200 South Fwy, Suite 2455,<br/>Fort Worth, Texas 76115, USA</p>
                    </div>
                </div>
                <div className="mt-16">
                    <Button asChild size="lg" className="rounded-full px-12 py-7 text-lg font-bold shadow-xl shadow-primary/20">
                        <Link href="/contact">Send Us a Message →</Link>
                    </Button>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 10 - FOOTER (CTA) */}
        <section className="py-24 px-4 bg-slate-900 text-white">
            <ScrollReveal className="container mx-auto text-center space-y-10">
                <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tight leading-tight">Sieve Scientific. <br/> Skill Verified. Merit Built. Opportunity Earned.</h2>
                <div className="flex flex-wrap justify-center items-center gap-6 pt-4 font-body">
                     <Button asChild size="lg" className="bg-primary hover:bg-primary/90 rounded-full px-10 py-7 text-xl font-bold shadow-2xl shadow-primary/40 transition-all hover:scale-105">
                        <Link href="/signup?role=client">Start Hiring Smarter</Link>
                     </Button>
                </div>
            </ScrollReveal>
        </section>
    </PublicPageLayout>
  );
}
