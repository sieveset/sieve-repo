
'use client';

import React from 'react';
import { Header } from './header';
import { Footer } from './footer';
import { PolygonVector } from '../icons/polygon-vector';
import { PilotBanner } from './pilot-banner';

export const PublicPageLayout = ({ children }: { children: React.ReactNode }) => {
  return (
    <div className="flex flex-col min-h-screen">
      <PilotBanner />
      <Header />
      <div className="flex-grow relative">
        <PolygonVector className="absolute left-0 top-0 w-1/2 h-auto opacity-5 pointer-events-none -z-10" />
        <main>{children}</main>
      </div>
      <Footer />
    </div>
  );
};
