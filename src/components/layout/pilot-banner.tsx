'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';

export function PilotBanner() {
  return (
    <div className="bg-primary text-primary-foreground py-4 px-4 text-center text-sm font-medium border-b border-white/10">
      <div className="container mx-auto flex items-center justify-center gap-2 flex-wrap leading-relaxed">
        <span>Now accepting a limited number of employers into Sieve's evidence based talent evaluation pilot</span>
        <Link
          href="/contact"
          className="inline-flex items-center gap-1 underline underline-offset-4 hover:opacity-80 transition-opacity font-bold"
        >
          Apply for pilot access
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
