"use client";

import { useEffect, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";

/** Woven sine-wave mesh — the "wave tethers" motif from the Figma/Stitch design, used both as
 * the ambient hero background and as the texture inside the orb. Each strand's own phase
 * advances continuously over real time (a true traveling wave, driven by rAF mutating the `d`
 * attribute directly — no React re-render), at a slightly different speed per strand, so the
 * mesh ripples like water rather than reading as one rigid pattern sliding sideways. */

interface WaveMeshProps {
  className?: string;
  strandCount?: number;
  width?: number;
  height?: number;
  strokeWidth?: number;
  colorStart?: string;
  colorEnd?: string;
  amplitude?: number;
  baseFrequency?: number;
  /** "slow" for the ambient page background, "fast" for the compact orb texture. */
  speed?: "slow" | "fast";
}

interface Strand {
  frequency: number;
  phase: number;
  amp: number;
  centerOffset: number;
  speedRadPerSec: number;
  // Secondary, smaller ripple riding the primary wave, traveling the opposite direction at a
  // different speed — two pure sines in lockstep still read as "one rigid shape sliding"; a
  // second, independently-moving frequency is what breaks that and reads as water.
  frequency2: number;
  phase2: number;
  amp2: number;
  speed2RadPerSec: number;
}

const STEPS = 40;

function smoothPath(points: [number, number][]) {
  const fmt = (n: number) => n.toFixed(1);
  let d = `M${fmt(points[0][0])} ${fmt(points[0][1])}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(i - 1, 0)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(i + 2, points.length - 1)];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${fmt(c1x)} ${fmt(c1y)} ${fmt(c2x)} ${fmt(c2y)} ${fmt(p2[0])} ${fmt(p2[1])}`;
  }
  return d;
}

function samplePath(strand: Strand, width: number, height: number, t: number) {
  const points: [number, number][] = [];
  for (let s = 0; s <= STEPS; s++) {
    const x = (s / STEPS) * width;
    const xNorm = (x / width) * Math.PI * 2;
    const y =
      height / 2 +
      strand.centerOffset +
      Math.sin(xNorm * strand.frequency + strand.phase + strand.speedRadPerSec * t) * strand.amp +
      Math.sin(xNorm * strand.frequency2 + strand.phase2 - strand.speed2RadPerSec * t) * strand.amp2;
    points.push([x, y]);
  }
  return smoothPath(points);
}

function buildStrand(
  index: number,
  strandCount: number,
  amplitude: number,
  baseFrequency: number,
  baseSpeed: number,
  height: number
): Strand {
  const mid = index - (strandCount - 1) / 2;
  const spread = strandCount / 2;
  const frequency = baseFrequency + Math.abs(mid) * 0.12;
  const phase = mid * 0.3;
  const amp = amplitude * (0.35 + 0.65 * (1 - Math.abs(mid) / spread));
  const centerOffset = mid * (height * 0.01);
  // Per-strand speed jitter, spread wide — strands drift in and out of phase with each other
  // over time instead of breathing in lockstep, which is what reads as independent water motion
  // rather than one rigid sheet.
  const speedRadPerSec = baseSpeed * (0.5 + 1.1 * (index / strandCount));
  // Secondary ripple: higher frequency, smaller amplitude, opposite travel direction — the
  // interference between the two is what gives the surface its organic, non-mechanical texture.
  const frequency2 = frequency * 1.8 + 0.3;
  const phase2 = mid * 0.47 + 1.3;
  const amp2 = amp * 0.35;
  const speed2RadPerSec = baseSpeed * (1.3 + 0.6 * (index / strandCount));
  return { frequency, phase, amp, centerOffset, speedRadPerSec, frequency2, phase2, amp2, speed2RadPerSec };
}

export function WaveMesh({
  className,
  strandCount = 32,
  width = 900,
  height = 260,
  strokeWidth = 1,
  colorStart = "#2dd4bf",
  colorEnd = "#8b5cf6",
  amplitude = 34,
  baseFrequency = 2,
  speed = "slow",
}: WaveMeshProps) {
  const baseSpeed = speed === "slow" ? 0.26 : 0.65;
  const strands = useMemo(
    () =>
      Array.from({ length: strandCount }, (_, i) =>
        buildStrand(i, strandCount, amplitude, baseFrequency, baseSpeed, height)
      ),
    [strandCount, amplitude, baseFrequency, baseSpeed, height]
  );
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const gradientId = `wave-mesh-${width}x${height}x${strandCount}`;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = performance.now();
    const tick = () => {
      const t = (performance.now() - start) / 1000;
      strands.forEach((strand, i) => {
        pathRefs.current[i]?.setAttribute("d", samplePath(strand, width, height, t));
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [strands, width, height]);

  return (
    <div className={cn(className, speed === "slow" ? "wave-mesh-sway-slow" : "wave-mesh-sway-fast")} aria-hidden>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="none" fill="none">
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor={colorStart} stopOpacity="0" />
            <stop offset="18%" stopColor={colorStart} stopOpacity="0.9" />
            <stop offset="50%" stopColor={colorStart} stopOpacity="0.5" />
            <stop offset="82%" stopColor={colorEnd} stopOpacity="0.9" />
            <stop offset="100%" stopColor={colorEnd} stopOpacity="0" />
          </linearGradient>
        </defs>
        {strands.map((strand, i) => (
          <path
            key={i}
            ref={(el) => {
              pathRefs.current[i] = el;
            }}
            d={samplePath(strand, width, height, 0)}
            stroke={`url(#${gradientId})`}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            opacity={0.3 + 0.55 * (1 - Math.abs(i - (strandCount - 1) / 2) / (strandCount / 2))}
          />
        ))}
      </svg>
    </div>
  );
}
