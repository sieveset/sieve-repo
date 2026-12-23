
'use client';

import { useState, useEffect, useRef } from 'react';

const useCountUp = (endValue: number, decimals: number = 0) => {
    const [count, setCount] = useState(0);
    const ref = useRef<HTMLDivElement>(null);
    const animationFrameId = useRef<number | null>(null);

    useEffect(() => {
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    const startValue = 0;
                    const duration = 2000; // 2 seconds
                    let startTime: number | null = null;

                    const animate = (timestamp: number) => {
                        if (!startTime) startTime = timestamp;
                        const progress = timestamp - startTime;
                        const percentage = Math.min(progress / duration, 1);
                        
                        const current = startValue + (endValue - startValue) * percentage;
                        setCount(current);

                        if (progress < duration) {
                            animationFrameId.current = requestAnimationFrame(animate);
                        } else {
                            setCount(endValue);
                        }
                    };
                    
                    animationFrameId.current = requestAnimationFrame(animate);
                    observer.disconnect();
                }
            },
            {
                root: null,
                rootMargin: '0px',
                threshold: 0.1
            }
        );

        if (ref.current) {
            observer.observe(ref.current);
        }

        return () => {
            if (ref.current) {
                observer.unobserve(ref.current);
            }
            if (animationFrameId.current) {
                cancelAnimationFrame(animationFrameId.current);
            }
        };
    }, [endValue, decimals]);
    
    return { count, ref };
};

export default useCountUp;
