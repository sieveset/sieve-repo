
import { cn } from "@/lib/utils";
import React from "react";

export const HexagonCheckIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={cn("lucide lucide-hexagon-check", className)}
  >
    <path d="M21.16 7.84c.88-1.52.02-3.48-1.6-3.84l-5.32-1.01a4.002 4.002 0 0 0-3.23 0L5.7 3.99c-1.62.36-2.48 2.32-1.6 3.84l2.4 4.16c.44.76.44 1.69 0 2.46l-2.4 4.16c-.88 1.52-.02 3.48 1.6 3.84l5.32 1.01a4.002 4.002 0 0 0 3.23 0l5.32-1.01c1.62-.36 2.48-2.32 1.6-3.84l-2.4-4.16c-.44-.76-.44-1.69 0-2.46l2.4-4.16z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);
