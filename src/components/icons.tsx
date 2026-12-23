'use client';

import * as React from "react"
import Image from "next/image"
import { cn } from "@/lib/utils"

export const SieveLogo = ({ className, width = 112, height = 26 }: { className?: string, width?: number, height?: number }) => {
    return (
        <Image 
            src="/sieve-logo.png"
            alt="Sieve Logo" 
            width={width} 
            height={height} 
            priority 
            className={cn(className)} 
        />
    );
};

export const SieveLogoWhite = ({ className }: { className?: string }) => (
    <Image src="/sieve-white-color.png" alt="Sieve Logo" width={112} height={26} priority className={cn(className)} />
);
