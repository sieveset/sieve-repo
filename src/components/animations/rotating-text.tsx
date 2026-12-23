'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface RotatingTextProps {
  words: string[];
  interval?: number;
  className?: string;
  spanClassName?: string;
}

export const RotatingText = ({
  words,
  interval = 3000,
  className,
  spanClassName
}: RotatingTextProps) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % words.length);
    }, interval);
    return () => clearInterval(timer);
  }, [words.length, interval]);

  if (!words.length) return null;

  return (
    <span className={`inline-block relative h-[1.2em] overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="wait">
        <motion.span
          key={words[index]}
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: '0%', opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.5, ease: "circOut" }}
          className={`absolute left-0 right-0 whitespace-nowrap ${spanClassName || ''}`}
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
      {/* Invisible spacer to maintain width based on the longest word to avoid layout shifts */}
      <span className="invisible select-none" aria-hidden="true">
        {words.reduce((a, b) => (a.length > b.length ? a : b), '')}
      </span>
    </span>
  );
};
