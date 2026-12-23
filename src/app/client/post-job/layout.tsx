
'use client';

import * as React from 'react';

export default function PostJobLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col bg-white h-full">
      {children}
    </div>
  );
}
