
'use client';

import { useEffect, useRef } from 'react';
import { useTheme } from 'next-themes';

export const HexagonGrid = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = canvas.offsetWidth;
    let height = canvas.offsetHeight;
    canvas.width = width;
    canvas.height = height;

    const hexSize = 30;
    const hexHeight = hexSize * Math.sqrt(3);
    const hexWidth = hexSize * 2;
    const vertDist = hexHeight;
    const horizDist = hexWidth * 3/4;

    // Use hardcoded teal brand color to ensure it shows up correctly
    // --accent: 180 100% 40%
    const h = 180;
    const s = 100;
    const l = 40;
    
    // Increased opacity for better visibility
    const lineColor = `hsla(${h}, ${s}%, ${l}%, ${resolvedTheme === 'light' ? 0.08 : 0.15})`;

    function drawHex(x: number, y: number) {
      if (!ctx) return;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle_deg = 60 * i - 30;
        const angle_rad = Math.PI / 180 * angle_deg;
        ctx.lineTo(x + hexSize * Math.cos(angle_rad), y + hexSize * Math.sin(angle_rad));
      }
      ctx.closePath();
      ctx.stroke();
    }

    function drawGrid() {
      if (!ctx) return;
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1;
      
      for (let y = -hexHeight, row = 0; y < height + hexHeight; y += vertDist / 2, row++) {
        for (let x = -horizDist, col = 0; x < width + horizDist; x += horizDist, col++) {
          const xOffset = (row % 2 === 0) ? 0 : horizDist / 2;
          drawHex(x + xOffset, y);
        }
      }
    }

    let animationFrameId: number;
    const handleResize = () => {
      cancelAnimationFrame(animationFrameId);
      width = canvas.offsetWidth;
      height = canvas.offsetHeight;
      canvas.width = width;
      canvas.height = height;
      animationFrameId = requestAnimationFrame(drawGrid);
    };

    window.addEventListener('resize', handleResize);
    
    animationFrameId = requestAnimationFrame(drawGrid);

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [resolvedTheme]);

  return <canvas ref={canvasRef} className="absolute inset-0 w-full h-full z-0" />;
};
