'use client';

import React from 'react';
import { motion } from 'framer-motion';

const Orb = ({
  radius,
  duration,
  size,
  color,
  delay = 0,
  reverse = false
}: {
  radius: number,
  duration: number,
  size: number,
  color: string,
  delay?: number,
  reverse?: boolean
}) => {
  return (
    <motion.div
      className="absolute rounded-full blur-xl opacity-20"
      style={{
        width: size,
        height: size,
        backgroundColor: color,
        left: '50%',
        top: '50%',
      }}
      animate={{
        rotate: reverse ? -360 : 360,
      }}
      transition={{
        duration,
        repeat: Infinity,
        ease: "linear",
        delay,
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          width: size / 2,
          height: size / 2,
          backgroundColor: color,
          top: 0,
          left: radius,
          filter: 'blur(10px)',
          opacity: 0.6,
        }}
      />
    </motion.div>
  );
};

export const OrbitalElements = () => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden">
      <Orb radius={200} duration={20} size={100} color="hsl(var(--primary))" />
      <Orb radius={350} duration={25} size={150} color="hsl(var(--accent))" delay={2} reverse={true} />
      <Orb radius={150} duration={15} size={80} color="hsl(var(--primary))" delay={1} />
      <Orb radius={450} duration={35} size={200} color="hsl(var(--accent))" delay={5} />

      {/* Small floating "particles" */}
      <Orb radius={280} duration={18} size={40} color="hsl(var(--foreground))" delay={3} reverse={true} />
      <Orb radius={400} duration={22} size={30} color="hsl(var(--foreground))" delay={7} />
    </div>
  );
};
