'use client';

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Linkedin, X } from "lucide-react";
import Link from "next/link";
import { SieveLogo } from "@/components/icons";
import { useState, useEffect } from "react";

export function Footer() {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (!mounted) return null;

    return (
        <footer className="bg-background text-foreground py-20 px-4 font-body border-t border-border">
            <div className="container mx-auto">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-16">
                    {/* Column 1: Logo and Social */}
                    <div className="space-y-6">
                        <Link href="/" className="flex items-center">
                           <SieveLogo width={140} height={32} className="opacity-90" />
                        </Link>
                        <p className="text-muted-foreground text-sm leading-relaxed max-w-xs">
                          Sieve Scientific is the world's first Merit Engine. We use expert peer review to prove skills and eliminate hiring bias.
                        </p>
                        <div className="flex items-center gap-5 pt-2">
                            <a href="https://x.com/HireWithSieve" target="_blank" rel="noopener noreferrer" aria-label="X" className="bg-muted p-2 rounded-full hover:bg-muted/80 transition-colors">
                                <X className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                            </a>
                            <a href="https://www.linkedin.com/company/sieve-science/" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn" className="bg-muted p-2 rounded-full hover:bg-muted/80 transition-colors">
                                <Linkedin className="h-5 w-5 text-muted-foreground hover:text-foreground" />
                            </a>
                        </div>
                    </div>

                    {/* Column 2: Quick Links */}
                    <div>
                        <h4 className="font-bold font-headline text-foreground mb-6 uppercase tracking-widest text-xs">For Users</h4>
                        <ul className="space-y-4 text-sm">
                            <li><Link href="/clients" className="text-muted-foreground hover:text-primary transition-colors">For Clients</Link></li>
                            <li><Link href="/professionals" className="text-muted-foreground hover:text-primary transition-colors">For Professionals</Link></li>
                            <li><Link href="/reviewers" className="text-muted-foreground hover:text-primary transition-colors">Become a Reviewer</Link></li>
                            <li><Link href="/find-jobs" className="text-muted-foreground hover:text-primary transition-colors">Browse Marketplace</Link></li>
                        </ul>
                    </div>

                    {/* Column 3: Company */}
                     <div>
                        <h4 className="font-bold font-headline text-foreground mb-6 uppercase tracking-widest text-xs">Company</h4>
                        <ul className="space-y-4 text-sm">
                            <li><Link href="/why-sieve" className="text-muted-foreground hover:text-primary transition-colors">Our Methodology</Link></li>
                            <li><Link href="/faq" className="text-muted-foreground hover:text-primary transition-colors">Help Center</Link></li>
                            <li><Link href="/contact" className="text-muted-foreground hover:text-primary transition-colors">Get in Touch</Link></li>
                            <li><Link href="/privacy-policy" className="text-muted-foreground hover:text-primary transition-colors">Privacy & Data</Link></li>
                            <li><Link href="/terms-of-service" className="text-muted-foreground hover:text-primary transition-colors">Legal Terms</Link></li>
                        </ul>
                    </div>

                    {/* Column 4: Newsletter */}
                    <div className="space-y-6">
                        <h4 className="font-bold font-headline text-foreground mb-6 uppercase tracking-widest text-xs">Join the Evolution</h4>
                        <p className="text-muted-foreground text-sm">Subscribe to our monthly briefing on the future of merit-based work.</p>
                        <form className="flex flex-col gap-3">
                            <Input type="email" placeholder="Email address" className="bg-muted border-border text-foreground placeholder:text-muted-foreground focus:border-primary/50 focus:ring-primary/20" />
                            <Button type="submit" variant="default" className="w-full shadow-lg shadow-primary/20">Subscribe</Button>
                        </form>
                    </div>
                </div>

                <div className="border-t border-border mt-16 pt-8 flex flex-col md:flex-row justify-between items-center gap-4 text-xs text-muted-foreground">
                    <p>&copy; {new Date().getFullYear()} Sieve Scientific. Built for a more meritocratic world.</p>
                    <div className="flex gap-8">
                      <Link href="/privacy-policy" className="hover:text-foreground">Privacy</Link>
                      <Link href="/terms-of-service" className="hover:text-foreground">Terms</Link>
                      <Link href="/cookies" className="hover:text-foreground">Cookies</Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
