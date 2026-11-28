import { useEffect, useRef } from "react";
import type { MotionTier } from "../lib/motionTier";

interface GoldDustCanvasProps {
  motionTier: MotionTier;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
}

/**
 * Lightweight ambient gold-dust particle canvas; active ONLY in full motion tier
 * and automatically pauses when the browser tab is hidden.
 */
export function GoldDustCanvas({ motionTier }: GoldDustCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (motionTier !== "full" || typeof window === "undefined") {
      return;
    }

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const count = width < 640 ? 14 : 22;
    const motes: Mote[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.16,
      vy: -0.14 - Math.random() * 0.22,
      alpha: 0.18 + Math.random() * 0.35,
    }));

    const draw = () => {
      if (document.hidden) {
        rafId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);
      for (const m of motes) {
        m.x += m.vx;
        m.y += m.vy;
        if (m.y < -8) {
          m.y = height + 8;
          m.x = Math.random() * width;
        }
        if (m.x < -8) m.x = width + 8;
        if (m.x > width + 8) m.x = -8;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(192, 154, 74, ${m.alpha})`;
        ctx.fill();
      }
      rafId = window.requestAnimationFrame(draw);
    };

    const start = () => {
      if (!rafId && !document.hidden) {
        rafId = window.requestAnimationFrame(draw);
      }
    };

    const handleVisibility = () => {
      if (document.hidden && rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      } else {
        start();
      }
    };

    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", handleVisibility);
    start();

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [motionTier]);

  if (motionTier !== "full") {
    return null;
  }

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 opacity-70"
    />
  );
}
