
'use client';

import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

import { Variants } from "framer-motion";

export const PolygonVector = ({ className }: { className?: string }) => {
    const variants: Variants = {
        hidden: { opacity: 0, x: -100 },
        visible: { opacity: 1, x: 0, transition: { duration: 0.8, ease: "easeOut" } },
    };

  return (
    <motion.svg
      variants={variants}
      initial="hidden"
      animate="visible"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 521 821"
      fill="none"
      className={cn(className)}
    >
      <path
        d="M232.298 297.234L3.43337 421.916L232.298 546.598L461.163 421.916L232.298 297.234Z"
        stroke="hsl(var(--primary))"
        strokeOpacity="0.3"
      />
      <path
        d="M289.479 268.646L60.6143 393.328L289.479 518.01L518.344 393.328L289.479 268.646Z"
        stroke="hsl(var(--primary))"
        strokeOpacity="0.3"
      />
      <path
        d="M232.298 546.598L3.43337 671.28L232.298 795.962L461.163 671.28L232.298 546.598Z"
        stroke="hsl(var(--primary))"
        strokeOpacity="0.3"
      />
      <path
        d="M289.479 518.01L60.6143 642.692L289.479 767.374L518.344 642.692L289.479 518.01Z"
        stroke="hsl(var(--primary))"
        strokeOpacity="0.3"
      />
      <path
        d="M232.298 48.8701L3.43337 173.552L232.298 298.234L461.163 173.552L232.298 48.8701Z"
        stroke="hsl(var(--primary))"
        strokeOpacity="0.3"
      />
      <path
        d="M289.479 20.2822L60.6143 144.964L289.479 269.646L518.344 144.964L289.479 20.2822Z"
        stroke="hsl(var(--primary))"
        strokeOpacity="0.3"
      />
    </motion.svg>
  );
};
