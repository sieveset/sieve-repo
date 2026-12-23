'use client';

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PublicPageLayout } from "@/components/layout/public-page-layout";
import { Mail, Phone, MapPin, Info, Copy, Check } from "lucide-react";
import { useState } from "react";
import Link from "next/link";
import { useToast } from "@/hooks/use-toast";

const CONTACT_EMAIL = 'info@sievescientific.com';

export default function ContactPage() {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  // For visitors without a mail app, who can't use the mailto: link.
  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast({ title: 'Copy the address', description: `Select ${CONTACT_EMAIL} and copy it.` });
    }
  };

  return (
    <PublicPageLayout>
      <div className="py-16 md:py-24 px-4 bg-background">
        <div className="container mx-auto">
          {/* HERO */}
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h1 className="text-4xl md:text-5xl font-extrabold font-headline mb-6 tracking-tight text-foreground">
              Get in Touch.
            </h1>
            <p className="text-muted-foreground text-lg md:text-xl leading-relaxed">
              Whether you are an employer looking to post a role, a professional interested in joining the pilot, a reviewer who wants to contribute, or a researcher with a question about our methodology - we would like to hear from you.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 max-w-6xl mx-auto items-start">
            {/* SECTION 1 — EMAIL */}
            <div className="lg:col-span-7">
              <Card className="border border-border shadow-md">
                <CardContent className="p-6 md:p-10 space-y-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0">
                      <Mail className="h-6 w-6" />
                    </div>
                    <h2 className="text-2xl font-bold text-foreground">Email Us</h2>
                  </div>
                  <p className="text-muted-foreground">
                    Write to us at this address. Say who you are contacting Sieve as (an employer or client, a professional, a peer reviewer, a researcher, or a partner) and what your message is about.
                  </p>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border border-border bg-muted/40 p-4">
                    <span className="font-mono text-base md:text-lg text-foreground break-all select-all">{CONTACT_EMAIL}</span>
                    <div className="flex gap-2 sm:ml-auto shrink-0">
                      <Button type="button" variant="outline" size="sm" onClick={copyAddress}>
                        {copied ? <Check className="mr-2 h-4 w-4" /> : <Copy className="mr-2 h-4 w-4" />}
                        {copied ? 'Copied' : 'Copy address'}
                      </Button>
                      <Button size="sm" asChild>
                        <a href={`mailto:${CONTACT_EMAIL}`}>Open in mail app</a>
                      </Button>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Sieve uses the information in your email only to respond to your inquiry. See our{" "}
                    <Link href="/privacy-policy" className="text-primary hover:underline font-medium">
                      Privacy Policy
                    </Link>{" "}
                    for more information.
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* DIRECT CONTACT & WHAT TO INCLUDE COLUMN */}
            <div className="lg:col-span-5 space-y-6">
              {/* SECTION 2 — DIRECT CONTACT */}
              <Card className="border border-border shadow-sm">
                <CardContent className="p-6 md:p-8 space-y-6">
                  <h2 className="text-xl font-bold text-foreground">Other Ways to Reach Us</h2>

                  <div className="space-y-5">
                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0 mt-0.5">
                        <Phone className="h-5 w-5" />
                      </div>
                      <div className="space-y-2">
                        <h3 className="font-semibold text-sm text-foreground">Phone & WhatsApp</h3>
                        <p className="text-muted-foreground text-sm">+1 (214) 207-4682</p>
                        <Button size="sm" className="h-8 text-xs bg-[#25D366] hover:bg-[#128C7E] text-white border-none font-semibold px-3" asChild>
                          <a href="https://wa.me/12142074682" target="_blank" rel="noopener noreferrer">
                            Message on WhatsApp
                          </a>
                        </Button>
                      </div>
                    </div>

                    <div className="flex items-start gap-4">
                      <div className="p-2 bg-primary/10 rounded-lg text-primary shrink-0 mt-0.5">
                        <MapPin className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-semibold text-sm text-foreground">Mailing address</h3>
                        <p className="text-muted-foreground text-sm leading-relaxed">
                          4200 South Fwy, Suite 2455<br />
                          Fort Worth, Texas 76115, USA
                        </p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* SECTION 3 — WHAT TO INCLUDE */}
              <Card className="border border-border shadow-sm bg-muted/40">
                <CardContent className="p-6 md:p-8 space-y-4">
                  <div className="flex items-center gap-2 text-primary">
                    <Info className="h-5 w-5 shrink-0" />
                    <h2 className="text-xl font-bold text-foreground">Help Us Respond Quickly</h2>
                  </div>

                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>
                      Tell us who you are contacting Sieve as, and include any relevant context about your role, organisation, professional field, or interest in the Sieve pilot.
                    </p>
                    <p>
                      We aim to respond within two business days during the pilot. Some inquiries may require additional time.
                    </p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </PublicPageLayout>
  );
}
