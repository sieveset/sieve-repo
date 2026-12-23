'use client';

import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { ScrollReveal } from "@/components/animations/scroll-reveal";
import { HexagonGrid } from "@/components/animations/hexagon-grid";
import { History, Star, Users, Target, BarChart3, TrendingUp, Layers, Briefcase, UserCheck, ShieldCheck, ArrowRight } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { motion } from "framer-motion";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";

export default function WhySievePage() {
  return (
    <PublicPageLayout>
        {/* HERO SECTION */}
        <div className="bg-slate-950 dark border-b border-border relative overflow-hidden min-h-[700px] flex items-center justify-center text-white">
            <HexagonGrid />
            <ScrollReveal className="relative z-10 w-full">
                <div className="container mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center py-20 md:py-32">
                    <motion.div
                        initial={{ opacity: 0, y: 30 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="text-left max-w-2xl"
                    >
                        <h1 className="text-5xl md:text-7xl font-black font-headline mb-8 tracking-tighter leading-[0.9]">
                            A More Credible Way to <span className="text-primary">Evaluate Talent.</span>
                        </h1>
                        <p className="text-xl md:text-2xl text-slate-400 leading-relaxed mb-10">
                            Most hiring tools tell you who presented best. Sieve tells you who shows the strongest evidence of capability - assessed by peers, not driven by client opinion, and grounded in a statistical method that only produces a ranking when reviewers genuinely agree.
                        </p>
                        <div className="flex flex-wrap gap-4">
                            <Button asChild size="lg" variant="outline" className="rounded-full px-8 py-6 text-lg border-white/20 text-white hover:bg-white/10 transition-all">
                                <Link href="#methodology">See How It Works</Link>
                            </Button>
                            <Button asChild size="lg" className="rounded-full px-8 py-6 text-lg shadow-xl shadow-primary/20 transition-transform hover:scale-105">
                                <Link href="/signup?role=client">Start Hiring →</Link>
                            </Button>
                        </div>
                    </motion.div>
                    <div className="hidden lg:block relative h-[500px]">
                        <div className="absolute inset-0 bg-primary/20 rounded-full blur-[120px] opacity-20"></div>
                        <Image 
                            src="/shot-3.png" 
                            alt="Sieve Vetting Visualization" 
                            fill 
                            className="object-contain"
                        />
                    </div>
                </div>
            </ScrollReveal>
        </div>

        {/* SECTION 1 - WHY EXISTING SIGNALS FAIL */}
        <section className="bg-background py-24 px-4 border-b border-border">
            <ScrollReveal className="container mx-auto">
                <div className="max-w-4xl mx-auto text-center mb-20 space-y-4">
                    <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tight text-foreground">
                        The Tools Most Organisations Use Were Not Designed to Measure Skill
                    </h2>
                    <div className="h-1.5 w-24 bg-primary mx-auto rounded-full"></div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <div className="p-8 rounded-2xl bg-muted/30 border border-border space-y-4">
                        <History className="h-10 w-10 text-primary mb-2" />
                        <h3 className="text-xl font-bold font-headline">Résumés are Proxies</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            Résumés signal educational prestige and employment history - not demonstrated capability. Two candidates with identical résumés can perform at entirely different levels. Two candidates with very different résumés can perform identically. Résumé screening systematically disadvantages professionals from non-prestigious institutions and geographies, not because their skills are weaker, but because their credentials carry less social weight.
                        </p>
                    </div>
                    <div className="p-8 rounded-2xl bg-muted/30 border border-border space-y-4">
                        <Star className="h-10 w-10 text-primary mb-2" />
                        <h3 className="text-xl font-bold font-headline">Satisfaction isn't Skill</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            Client reviews measure how a client felt. A client can be satisfied with mediocre work that confirmed expectations, or dissatisfied with technically excellent work that challenged them. Satisfaction is not skill.
                        </p>
                    </div>
                    <div className="p-8 rounded-2xl bg-muted/30 border border-border space-y-4">
                        <Users className="h-10 w-10 text-primary mb-2" />
                        <h3 className="text-xl font-bold font-headline">Encoded Bias</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            Interviews measure performance under interview conditions. Algorithm-based screening replaces human bias with encoded bias, reproducing the patterns of whoever made the historical decisions the algorithm was trained on.
                        </p>
                    </div>
                </div>

                <div className="mt-16 p-8 bg-primary/5 border border-primary/20 rounded-3xl text-center max-w-3xl mx-auto">
                    <p className="text-xl font-medium text-foreground">
                        None of these tools asks the most important question: <span className="text-primary font-bold">can this person actually do the work?</span> Sieve is designed to answer that question more directly.
                    </p>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 2 - HOW SIEVE WORKS (SSM) */}
        <section id="methodology" className="py-24 px-4 bg-slate-950 text-white relative overflow-hidden">
            <div className="absolute inset-0 z-0">
                <HexagonGrid />
            </div>
            <ScrollReveal className="container mx-auto relative z-10">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-start">
                    <div className="space-y-8">
                        <h2 className="text-4xl md:text-6xl font-black font-headline tracking-tighter leading-tight">
                            The Sieve Statistical Method
                        </h2>
                        <p className="text-xl text-slate-400 leading-relaxed font-body">
                            Sieve evaluates candidates through a structured, anonymous, double-blind peer review process governed by the Sieve Statistical Method (SSM) - a proprietary implementation for measuring and validating agreement among expert reviewers.
                        </p>
                        
                        <div className="space-y-12 mt-12">
                            {[
                                { 
                                    step: "Step 1", 
                                    title: "Anonymous Submission", 
                                    text: "Professionals submit their work for evaluation. All identifying information is removed - name, location, educational background, employment history, and prior earnings are hidden from every reviewer."
                                },
                                { 
                                    step: "Step 2", 
                                    title: "Double-Blind Peer Review", 
                                    text: "A standard panel of three qualified peer reviewers independently scores each submission from 0 to 100. Reviewers are selected for domain relevance and evaluate independently to prevent groupthink."
                                },
                                { 
                                    step: "Step 3", 
                                    title: "Agreement Validation", 
                                    text: "The SSM measures reviewer agreement against a concordance threshold. If agreement is low, the panel expands to five reviewers, and the best-aligned subset is used for the final ranking."
                                },
                                { 
                                    step: "Step 4", 
                                    title: "Ranked Shortlist Delivery", 
                                    text: "The client receives a ranked shortlist accompanied by peer-assessed scores and the SSM agreement measure, showing not just who ranked highest, but how much the reviewers agreed."
                                }
                            ].map((item, i) => (
                                <div key={i} className="flex gap-6 items-start group">
                                    <div className="text-xs font-black text-primary border border-primary/30 rounded px-2 py-1 uppercase tracking-widest">{item.step}</div>
                                    <div className="space-y-2">
                                        <h3 className="text-xl font-bold font-headline">{item.title}</h3>
                                        <p className="text-slate-400 text-sm leading-relaxed">{item.text}</p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="lg:sticky lg:top-32 space-y-8">
                        <div className="bg-slate-900/50 p-8 rounded-3xl border border-white/10 shadow-2xl backdrop-blur-sm">
                            <h3 className="text-2xl font-bold font-headline mb-4 flex items-center gap-2">
                                <Target className="text-primary h-6 w-6" /> For the technically curious
                            </h3>
                            <p className="text-slate-300 text-xs leading-relaxed italic mb-6">
                                The SSM builds on published research in multi-rater agreement statistics. Methodological foundations include:
                            </p>
                            <ul className="text-[10px] text-slate-500 space-y-4 font-mono">
                                <li className="border-l-2 border-primary/30 pl-3">Barnhart, H.X., Haber, M., and Song, J. (2002). Overall concordance correlation coefficient for evaluating agreement among multiple observers. Biometrics, 58, 1020-1027.</li>
                                <li className="border-l-2 border-primary/30 pl-3">Lin, L.I-K. (1989). A concordance correlation coefficient to evaluate reproducibility. Biometrics, 45, 255-268.</li>
                                <li className="border-l-2 border-primary/30 pl-3">Crawford, S.B. et al. (2007). Computer programs for the concordance correlation coefficient. Computer Methods and Programs in Biomedicine, 88, 62-74.</li>
                            </ul>
                        </div>

                        <div className="relative aspect-square rounded-3xl overflow-hidden shadow-2xl border border-white/10">
                            <Image 
                                src="/shot-1.png"
                                alt="Sieve Methodology Interface"
                                fill
                                className="object-cover opacity-80"
                            />
                        </div>
                    </div>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 3 - CREDIBILITY CONDITIONS */}
        <section className="py-24 px-4 bg-background border-b border-border">
            <ScrollReveal className="container mx-auto max-w-5xl">
                <div className="text-center mb-16 space-y-4">
                    <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tight">Three Conditions That Make the SSM Work</h2>
                    <p className="text-xl text-muted-foreground">Statistical validation is meaningful only when three prior conditions are satisfied.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
                    <div className="space-y-4">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                            <Users className="h-6 w-6" />
                        </div>
                        <h4 className="text-xl font-bold font-headline">Peer Relevance</h4>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            Reviewers are professionals in the same field as the candidates. They assess whether output meets the standards of the field. A peer statistician can distinguish a rigorous analysis from a superficially plausible one.
                        </p>
                    </div>
                    <div className="space-y-4">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                            <Target className="h-6 w-6" />
                        </div>
                        <h4 className="text-xl font-bold font-headline">Blinding</h4>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            Anonymous submission removes predictable sources of bias: geographic, credential, and relationship bias. A reviewer cannot be influenced by institutional prestige if they do not know the background.
                        </p>
                    </div>
                    <div className="space-y-4">
                        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary border border-primary/20">
                            <ShieldCheck className="h-6 w-6" />
                        </div>
                        <h4 className="text-xl font-bold font-headline">Independence</h4>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                            Reviewers score without seeing each other's assessments. This removes anchoring effects and ensures the SSM measures genuine independent expert judgment rather than groupthink.
                        </p>
                    </div>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 4 - REPUTATION */}
        <section className="py-24 px-4 bg-muted/10">
            <ScrollReveal className="container mx-auto">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
                    <div className="space-y-10">
                        <div className="space-y-4">
                            <h2 className="text-4xl md:text-5xl font-black font-headline tracking-tighter leading-tight">From Single-Event Evaluation to Longitudinal Reputation</h2>
                            <p className="text-lg text-muted-foreground leading-relaxed">
                                A single evaluation answers: how strong was the evidence of this professional's capability for this role? A Reputation answers: how consistently has this professional ranked across roles and over time?
                            </p>
                        </div>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {[
                                { icon: BarChart3, label: "Level", text: "Median peer-validated percentile rank across completed evaluations." },
                                { icon: TrendingUp, label: "Trend", text: "Direction of change in percentile rank over time." },
                                { icon: History, label: "Consistency", text: "Spread of percentile ranks, indicating reliability of performance." },
                                { icon: Layers, label: "Depth", text: "Number of completed evaluations supporting the profile." }
                            ].map((item, i) => (
                                <div key={i} className="p-6 rounded-2xl bg-white border border-border shadow-sm hover:shadow-md transition-shadow">
                                    <item.icon className="h-5 w-5 text-primary mb-3" />
                                    <h4 className="font-bold text-foreground mb-1">{item.label}</h4>
                                    <p className="text-xs text-muted-foreground leading-relaxed">{item.text}</p>
                                </div>
                            ))}
                        </div>

                        <div className="p-6 bg-slate-900 text-white rounded-2xl text-sm border-l-4 border-primary">
                             A résumé tells a story about your career. A Reputation proves one.
                        </div>
                    </div>

                    <div className="relative aspect-square max-w-[500px] mx-auto w-full rounded-3xl overflow-hidden shadow-2xl border border-border">
                        <Image 
                            src="/candidate.webp"
                            alt="Professional Reputation Visualization"
                            fill
                            className="object-cover"
                        />
                    </div>
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 5 - WHAT THIS MEANS FOR YOU */}
        <section className="py-24 px-4 bg-background">
            <ScrollReveal className="container mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    {[
                        { 
                            label: "For Employers", 
                            text: "A ranked shortlist in which every candidate has been peer-assessed on evidence of capability - not self-presentation. The ranking is statistically validated and fully documented, making it defensible to internal stakeholders.",
                            link: "/signup?role=client",
                            cta: "Start Hiring →",
                            icon: Briefcase
                        },
                        { 
                            label: "For Professionals", 
                            text: "Anonymous submission means geographic and institutional identity cannot influence evaluation. Consistent performance builds a provable, portable record for every new engagement.",
                            link: "/professional/find-jobs",
                            cta: "Find Work →",
                            icon: UserCheck
                        },
                        { 
                            label: "For Peer Reviewers", 
                            text: "Reviewing on Sieve keeps you current in your field and earns you platform rewards calibrated to the quality and consistency of your evaluations. Reviewer agreement and scoring consistency are monitored internally as the evaluation system develops.",
                            link: "/signup?role=reviewer",
                            cta: "Join as a Reviewer →",
                            icon: ShieldCheck
                        }
                    ].map((item, i) => (
                        <Card key={i} className="flex flex-col h-full border border-border rounded-3xl overflow-hidden hover:shadow-xl transition-all duration-300">
                            <CardHeader className="bg-muted/30 p-8 pb-4">
                                <item.icon className="h-10 w-10 text-primary mb-4" />
                                <CardTitle className="text-2xl font-bold font-headline">{item.label}</CardTitle>
                            </CardHeader>
                            <CardContent className="p-8 flex-grow flex flex-col justify-between space-y-6">
                                <p className="text-muted-foreground text-sm leading-relaxed">{item.text}</p>
                                <Button asChild variant="default" className="w-full rounded-full py-6 font-bold shadow-lg shadow-primary/10">
                                    <Link href={item.link}>{item.cta}</Link>
                                </Button>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </ScrollReveal>
        </section>

        {/* SECTION 6 - CONTEXT */}
        <section className="py-24 px-4 bg-muted/20">
            <ScrollReveal className="container mx-auto max-w-4xl text-center space-y-8">
                <h2 className="text-3xl md:text-5xl font-black font-headline tracking-tight">What Sieve Is and Is Not</h2>
                <div className="text-lg md:text-xl text-muted-foreground leading-relaxed space-y-6 font-body">
                    <p>
                        Sieve replaces the weakest part of the hiring process - initial capability evaluation - with a structured, peer-assessed alternative. Sieve does not replace interviews for cultural fit, final negotiation, or any other part of the process the client chooses to retain.
                    </p>
                    <p>
                        Sieve currently focuses on high-skill technical roles, particularly in statistics, data science, and related quantitative fields. The methodology is designed to extend to any professional domain where work can be documented, anonymised, and peer-reviewed.
                    </p>
                </div>
            </ScrollReveal>
        </section>

        {/* CLOSING CTA */}
        <section className="py-24 px-4 bg-slate-900 text-white relative overflow-hidden">
            <HexagonGrid />
            <ScrollReveal className="container mx-auto text-center relative z-10 space-y-10">
                <h2 className="text-4xl md:text-6xl font-black font-headline tracking-tight leading-tight">Ready to hire on proof?</h2>
                <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                    Join Sieve's pilot and experience evidence-based talent evaluation.
                </p>
                <div className="flex flex-wrap justify-center items-center gap-6 pt-4 font-body">
                     <Button asChild size="lg" className="bg-primary hover:bg-primary/90 rounded-full px-10 py-7 text-xl font-bold shadow-2xl shadow-primary/40 transition-all hover:scale-105">
                        <Link href="/signup?role=client">Apply for Pilot Access →</Link>
                     </Button>
                     <Button asChild variant="outline" size="lg" className="rounded-full px-10 py-7 text-xl font-bold border-white/20 text-white bg-transparent hover:bg-white/10 transition-all">
                        <Link href="/contact">Contact Us →</Link>
                     </Button>
                </div>
            </ScrollReveal>
        </section>
    </PublicPageLayout>
  );
}
