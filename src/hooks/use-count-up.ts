'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * A hook to animate a numerical value from 0 to a target value.
 * Optimized to handle SSR and prevent unnecessary re-renders.
 */
export default function useCountUp(endValue: number, decimals: number = 0, duration: number = 2000) {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const hasAnimated = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const startTime = performance.now();

          const animate = (currentTime: number) => {
            const elapsedTime = currentTime - startTime;
            
            if (elapsedTime < duration) {
              const progress = elapsedTime / duration;
              // Ease-out quadratic
              const easedProgress = progress * (2 - progress);
              const current = endValue * easedProgress;
              setCount(current);
              requestAnimationFrame(animate);
            } else {
              setCount(endValue);
            }
          };
          requestAnimationFrame(animate);
          observer.disconnect();
        }
      },
      { threshold: 0.1 }
    );

    const currentRef = ref.current;
    if (currentRef) {
      observer.observe(currentRef);
    }

    return () => {
      if (currentRef) {
        observer.unobserve(currentRef);
      }
    };
  }, [endValue, duration]);

  return { count, ref };
}
