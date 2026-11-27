'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { BeadMaterial, preloadBeadSounds } from '@/lib/sounds';

export interface BeadMaterialConfig {
  id: BeadMaterial;
  name: string;
  nameAr: string;
  desc: string;
  cordColor: string;
  cordShadow: string;
  tasselColor: string;
  accentColor: string;
  gradient: {
    cx: string;
    cy: string;
    r: string;
    stops: { offset: string; color: string; opacity?: number }[];
  };
  highlightColor: string;
  bounceColor: string;
  rimShadowColor: string;
  finialColor: string;
}

export const BEAD_MATERIALS: Record<BeadMaterial, BeadMaterialConfig> = {
  'olive-wood': {
    id: 'olive-wood',
    name: 'Olive Wood',
    nameAr: 'خشب الزيتون',
    desc: 'Warm Mediterranean olive grain with golden honey undertones',
    cordColor: '#A17846',
    cordShadow: '#57381A',
    tasselColor: '#B8824A',
    accentColor: '#DDB771',
    gradient: {
      cx: '30%',
      cy: '26%',
      r: '70%',
      stops: [
        { offset: '0%', color: '#FFF2DC' },
        { offset: '15%', color: '#ECC28B' },
        { offset: '42%', color: '#C48D4C' },
        { offset: '72%', color: '#885322' },
        { offset: '92%', color: '#4B2A0D' },
        { offset: '100%', color: '#2C1605' },
      ],
    },
    highlightColor: 'rgba(255, 252, 240, 0.9)',
    bounceColor: 'rgba(236, 194, 139, 0.25)',
    rimShadowColor: 'rgba(25, 12, 3, 0.75)',
    finialColor: '#A8763C',
  },
  amber: {
    id: 'amber',
    name: 'Baltic Amber',
    nameAr: 'كهرمان بلطيقي',
    desc: 'Luminous translucent honey with rich warm inner refraction',
    cordColor: '#D97706',
    cordShadow: '#78350F',
    tasselColor: '#F59E0B',
    accentColor: '#FBBF24',
    gradient: {
      cx: '28%',
      cy: '24%',
      r: '72%',
      stops: [
        { offset: '0%', color: '#FFFFEE' },
        { offset: '18%', color: '#FED766' },
        { offset: '45%', color: '#F59E0B' },
        { offset: '75%', color: '#D97706' },
        { offset: '92%', color: '#92400E' },
        { offset: '100%', color: '#451A03' },
      ],
    },
    highlightColor: 'rgba(255, 255, 250, 0.95)',
    bounceColor: 'rgba(254, 215, 102, 0.35)',
    rimShadowColor: 'rgba(69, 26, 3, 0.7)',
    finialColor: '#D97706',
  },
  onyx: {
    id: 'onyx',
    name: 'Black Onyx',
    nameAr: 'عقيق أسود',
    desc: 'Polished volcanic obsidian with sleek specular silver luster',
    cordColor: '#475569',
    cordShadow: '#0F172A',
    tasselColor: '#94A3B8',
    accentColor: '#E2E8F0',
    gradient: {
      cx: '28%',
      cy: '24%',
      r: '72%',
      stops: [
        { offset: '0%', color: '#FFFFFF' },
        { offset: '14%', color: '#94A3B8' },
        { offset: '38%', color: '#334155' },
        { offset: '68%', color: '#1E293B' },
        { offset: '90%', color: '#090D16' },
        { offset: '100%', color: '#020408' },
      ],
    },
    highlightColor: 'rgba(255, 255, 255, 0.98)',
    bounceColor: 'rgba(148, 163, 184, 0.3)',
    rimShadowColor: 'rgba(0, 0, 0, 0.92)',
    finialColor: '#334155',
  },
  turquoise: {
    id: 'turquoise',
    name: 'Persian Turquoise',
    nameAr: 'فيروز فارسي',
    desc: 'Serene Mediterranean blue-green mineral with satin sheen',
    cordColor: '#0F766E',
    cordShadow: '#134E4A',
    tasselColor: '#14B8A6',
    accentColor: '#2DD4BF',
    gradient: {
      cx: '30%',
      cy: '26%',
      r: '70%',
      stops: [
        { offset: '0%', color: '#E6FFFA' },
        { offset: '18%', color: '#5EEAD4' },
        { offset: '46%', color: '#0D9488' },
        { offset: '74%', color: '#0F766E' },
        { offset: '92%', color: '#115E59' },
        { offset: '100%', color: '#042F2E' },
      ],
    },
    highlightColor: 'rgba(240, 255, 253, 0.92)',
    bounceColor: 'rgba(94, 234, 212, 0.28)',
    rimShadowColor: 'rgba(4, 47, 46, 0.75)',
    finialColor: '#0D9488',
  },
  sandalwood: {
    id: 'sandalwood',
    name: 'Sandalwood',
    nameAr: 'خشب الصندل',
    desc: 'Natural fragrant cedar-wood with matte tactile warmth',
    cordColor: '#8C6239',
    cordShadow: '#4A3319',
    tasselColor: '#C69C6D',
    accentColor: '#E6CCB2',
    gradient: {
      cx: '32%',
      cy: '28%',
      r: '68%',
      stops: [
        { offset: '0%', color: '#FAF0E6' },
        { offset: '20%', color: '#E6CCB2' },
        { offset: '48%', color: '#D4A373' },
        { offset: '75%', color: '#9C6644' },
        { offset: '92%', color: '#583D28' },
        { offset: '100%', color: '#332114' },
      ],
    },
    highlightColor: 'rgba(255, 248, 240, 0.75)',
    bounceColor: 'rgba(230, 204, 178, 0.2)',
    rimShadowColor: 'rgba(35, 20, 10, 0.7)',
    finialColor: '#9C6644',
  },
};

interface PhysicalBeadStrandProps {
  count: number;
  target: number;
  material: BeadMaterial;
  dark: boolean;
  onPullOne: () => void;
  onTakeBack?: () => void;
  onReset?: () => void;
}

// ── Slender Vertical Loop Geometry (Height to Width ratio ~3.5:1, NOT a circle) ──
const BEAD_COUNT = 6;
const TRACK_L = 160;  // Long straight vertical travel on left and right sides
const TRACK_R = 30;   // Narrow radius: distance between strands is 2 * 30 = 60px (slender vertical loop!)
const TRACK_PERIMETER = 2 * TRACK_L + 2 * Math.PI * TRACK_R;
const BEAD_SPACING = TRACK_PERIMETER / BEAD_COUNT;
const CX = 130;
const CY = 155;
const BEAD_DIAMETER = 44; // 44px 3D spherical beads

/** Computes x, y, and cord tangent angle along the slender vertical loop */
function getSlenderLoopPoint(s: number) {
  const normS = ((s % TRACK_PERIMETER) + TRACK_PERIMETER) % TRACK_PERIMETER;
  const topArcHalf = (Math.PI * TRACK_R) / 2;

  let x: number;
  let y: number;
  let tangentAngle: number;

  if (normS < topArcHalf) {
    // Top apex curving right (from top center -PI/2 to right side 0)
    const angle = -Math.PI / 2 + (normS / (Math.PI * TRACK_R)) * Math.PI;
    x = CX + TRACK_R * Math.cos(angle);
    y = CY - TRACK_L / 2 + TRACK_R * Math.sin(angle);
    tangentAngle = angle + Math.PI / 2;
  } else if (normS < topArcHalf + TRACK_L) {
    // Right straight vertical strand: thumb pulls straight down
    const d = normS - topArcHalf;
    x = CX + TRACK_R;
    y = CY - TRACK_L / 2 + d;
    tangentAngle = Math.PI / 2; // straight down
  } else if (normS < topArcHalf + TRACK_L + Math.PI * TRACK_R) {
    // Bottom apex curving left (from right side 0 to left side PI)
    const arcDist = normS - (topArcHalf + TRACK_L);
    const angle = (arcDist / (Math.PI * TRACK_R)) * Math.PI;
    x = CX + TRACK_R * Math.cos(angle);
    y = CY + TRACK_L / 2 + TRACK_R * Math.sin(angle);
    tangentAngle = angle + Math.PI / 2;
  } else if (normS < topArcHalf + TRACK_L + Math.PI * TRACK_R + TRACK_L) {
    // Left straight vertical strand: beads return straight up
    const d = normS - (topArcHalf + TRACK_L + Math.PI * TRACK_R);
    x = CX - TRACK_R;
    y = CY + TRACK_L / 2 - d;
    tangentAngle = -Math.PI / 2; // straight up
  } else {
    // Top apex curving from left back to top center (PI to 3PI/2)
    const arcDist = normS - (topArcHalf + TRACK_L + Math.PI * TRACK_R + TRACK_L);
    const angle = Math.PI + (arcDist / (Math.PI * TRACK_R)) * Math.PI;
    x = CX + TRACK_R * Math.cos(angle);
    y = CY - TRACK_L / 2 + TRACK_R * Math.sin(angle);
    tangentAngle = angle + Math.PI / 2;
  }

  return { x, y, tangentAngle };
}

export default function PhysicalBeadStrand({
  count,
  target,
  material,
  dark,
  onPullOne,
  onTakeBack,
  onReset,
}: PhysicalBeadStrandProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rotationOffset, setRotationOffset] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [hasInteracted, setHasInteracted] = useState<boolean>(false);

  const startYRef = useRef<number>(0);
  const currentDragOffsetRef = useRef<number>(0);
  const baseRotationRef = useRef<number>(0);
  const handledInPointerUp = useRef<boolean>(false);

  const mat = BEAD_MATERIALS[material] || BEAD_MATERIALS['olive-wood'];
  const PULL_THRESHOLD = 42;

  useEffect(() => {
    preloadBeadSounds(material).catch(() => {});
  }, [material]);

  // Synchronize rotation with count changes (e.g. keyboard triggers)
  useEffect(() => {
    if (!isDragging) {
      baseRotationRef.current = count * BEAD_SPACING;
      setRotationOffset(baseRotationRef.current);
    }
  }, [count, isDragging]);

  const handlePointerDown = useCallback((e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    startYRef.current = e.clientY;
    currentDragOffsetRef.current = 0;
    handledInPointerUp.current = false;
    setIsDragging(true);
    setHasInteracted(true);
  }, []);

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      const deltaY = e.clientY - startYRef.current;

      // Downward drag with spring resistance past threshold
      let offset = deltaY;
      if (deltaY > PULL_THRESHOLD) {
        offset = PULL_THRESHOLD + (deltaY - PULL_THRESHOLD) * 0.35;
      } else if (deltaY < -24) {
        offset = -24 + (deltaY + 24) * 0.35;
      }

      currentDragOffsetRef.current = offset;
      // Convert drag pixels into perimeter movement along the vertical loop
      setRotationOffset(baseRotationRef.current + offset * 1.4);
    },
    [isDragging, PULL_THRESHOLD]
  );

  const handlePointerUp = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDragging) return;
      setIsDragging(false);

      try {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {}

      const offset = currentDragOffsetRef.current;

      if (offset >= PULL_THRESHOLD) {
        // Advanced 1 bead down the vertical loop
        handledInPointerUp.current = true;
        setIsAnimating(true);
        baseRotationRef.current += BEAD_SPACING;
        setRotationOffset(baseRotationRef.current);
        onPullOne();
        setTimeout(() => setIsAnimating(false), 240);
      } else if (offset <= -20 && onTakeBack && count > 0) {
        // Reversed 1 bead back up the loop
        handledInPointerUp.current = true;
        setIsAnimating(true);
        baseRotationRef.current = Math.max(0, baseRotationRef.current - BEAD_SPACING);
        setRotationOffset(baseRotationRef.current);
        onTakeBack();
        setTimeout(() => setIsAnimating(false), 240);
      } else {
        // Snap back
        setIsAnimating(true);
        setRotationOffset(baseRotationRef.current);
        setTimeout(() => setIsAnimating(false), 200);
      }
    },
    [isDragging, PULL_THRESHOLD, onPullOne, onTakeBack, count]
  );

  const handleLoopClick = useCallback(() => {
    if (handledInPointerUp.current) {
      handledInPointerUp.current = false;
      return;
    }
    setHasInteracted(true);
    setIsAnimating(true);
    baseRotationRef.current += BEAD_SPACING;
    setRotationOffset(baseRotationRef.current);
    onPullOne();
    setTimeout(() => setIsAnimating(false), 240);
  }, [onPullOne]);

  // Compute 6 bead positions along the slender vertical loop
  const beads = Array.from({ length: BEAD_COUNT }).map((_, index) => {
    const s = rotationOffset + index * BEAD_SPACING;
    const pt = getSlenderLoopPoint(s);
    const isImam = index === 0;
    return {
      index,
      x: pt.x,
      y: pt.y,
      tangentAngle: pt.tangentAngle,
      isImam,
    };
  });

  const r = BEAD_DIAMETER / 2;

  return (
    <div className="relative flex flex-col items-center justify-center select-none touch-none w-full max-w-[250px] sm:max-w-[270px] mx-auto">
      {/* Ambient sanctuary glow behind vertical loop */}
      <div
        className="absolute inset-4 rounded-full blur-3xl pointer-events-none opacity-20 dark:opacity-35 transition-all duration-700"
        style={{ background: mat.accentColor }}
      />

      {/* Interactive Slender Vertical Loop Stage (STRICTLY CONTAINED: no overflow) */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          setIsDragging(false);
          setRotationOffset(baseRotationRef.current);
        }}
        onClick={handleLoopClick}
        className={`relative w-full h-[350px] sm:h-[370px] rounded-3xl overflow-hidden cursor-grab active:cursor-grabbing flex items-center justify-center p-2 transition-colors ${
          dark ? 'bg-black/40 hover:bg-black/50' : 'bg-stone-500/[0.05] hover:bg-stone-500/[0.08]'
        } border border-border/50 backdrop-blur-xs`}
        style={{
          boxShadow: dark
            ? 'inset 0 1px 1px rgba(255,255,255,0.08), 0 16px 36px -8px rgba(0,0,0,0.65)'
            : 'inset 0 1px 2px rgba(255,255,255,0.9), 0 16px 32px -8px rgba(7,59,58,0.08)',
        }}
        aria-label="Interactive slender 6-bead vertical tasbeeh loop. Pull right strand bead downward to count."
      >
        <svg
          viewBox="0 0 260 330"
          className="w-full h-full overflow-visible select-none pointer-events-none"
        >
          <defs>
            {/* 3D Braided Silk Cord Gradient */}
            <linearGradient id="vloop-cord-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={mat.cordShadow} />
              <stop offset="35%" stopColor={mat.cordColor} />
              <stop offset="70%" stopColor="#FFFFFF" stopOpacity="0.6" />
              <stop offset="100%" stopColor={mat.cordShadow} />
            </linearGradient>

            {/* 3D Spherical Radial Gradient for the 6 beads */}
            <radialGradient
              id={`vloop-bead-grad-${material}`}
              cx={mat.gradient.cx}
              cy={mat.gradient.cy}
              r={mat.gradient.r}
            >
              {mat.gradient.stops.map((s, idx) => (
                <stop
                  key={idx}
                  offset={s.offset}
                  stopColor={s.color}
                  stopOpacity={s.opacity ?? 1}
                />
              ))}
            </radialGradient>

            {/* Specular Hotspot Highlight */}
            <radialGradient id={`vloop-specular-${material}`} cx="26%" cy="22%" r="24%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
            </radialGradient>

            {/* Diffuse Sheen */}
            <radialGradient id={`vloop-diffuse-${material}`} cx="34%" cy="30%" r="42%">
              <stop offset="0%" stopColor={mat.highlightColor} stopOpacity="0.5" />
              <stop offset="60%" stopColor={mat.highlightColor} stopOpacity="0.1" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>

            {/* Volumetric Bottom Bounce Light */}
            <radialGradient id={`vloop-bounce-${material}`} cx="72%" cy="76%" r="35%">
              <stop offset="0%" stopColor={mat.bounceColor} />
              <stop offset="60%" stopColor={mat.bounceColor} stopOpacity="0.3" />
              <stop offset="100%" stopColor="transparent" stopOpacity="0" />
            </radialGradient>

            {/* 3D Contact Drop Shadow Filter */}
            <filter id="vloop-bead-shadow" x="-35%" y="-25%" width="170%" height="170%">
              <feDropShadow dx="0" dy="5" stdDeviation="4" floodColor="#000000" floodOpacity="0.45" />
              <feDropShadow dx="0" dy="1.5" stdDeviation="1.5" floodColor="#000000" floodOpacity="0.25" />
            </filter>
          </defs>

          {/* 1. Continuous Slender Vertical Racetrack Cord Path */}
          <path
            d={`M ${CX + TRACK_R} ${CY - TRACK_L / 2} v ${TRACK_L} A ${TRACK_R} ${TRACK_R} 0 0 1 ${CX - TRACK_R} ${CY + TRACK_L / 2} v ${-TRACK_L} A ${TRACK_R} ${TRACK_R} 0 0 1 ${CX + TRACK_R} ${CY - TRACK_L / 2} Z`}
            fill="none"
            stroke="url(#vloop-cord-gradient)"
            strokeWidth="3.4"
            strokeLinecap="round"
          />

          {/* Cord shadow */}
          <path
            d={`M ${CX + TRACK_R} ${CY - TRACK_L / 2} v ${TRACK_L} A ${TRACK_R} ${TRACK_R} 0 0 1 ${CX - TRACK_R} ${CY + TRACK_L / 2} v ${-TRACK_L} A ${TRACK_R} ${TRACK_R} 0 0 1 ${CX + TRACK_R} ${CY - TRACK_L / 2} Z`}
            fill="none"
            stroke="rgba(0,0,0,0.25)"
            strokeWidth="1.2"
            transform="translate(1, 2)"
          />

          {/* 2. Central Vertical Pull Guide */}
          <g transform={`translate(${CX}, ${CY})`}>
            {/* Slender vertical pill guideline */}
            <rect
              x="-10"
              y="-40"
              width="20"
              height="80"
              rx="10"
              fill={dark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.015)'}
              stroke="currentColor"
              className="text-border/30"
              strokeWidth="0.8"
              strokeDasharray="2 2"
            />
            <text
              textAnchor="middle"
              dy="3"
              className="text-[8px] font-extrabold uppercase tracking-widest fill-muted select-none"
            >
              {isDragging ? 'Drop' : 'Pull'}
            </text>
          </g>

          {/* 3. The 6 Physical 3D Beads on the Vertical Loop */}
          {beads.map((bead) => {
            const deg = (bead.tangentAngle * 180) / Math.PI;

            return (
              <g
                key={bead.index}
                transform={`translate(${bead.x}, ${bead.y})`}
                style={{
                  transition: isAnimating
                    ? 'transform 0.22s cubic-bezier(0.16, 1, 0.3, 1)'
                    : 'none',
                }}
              >
                {/* 3D Sphere Base with Shadow */}
                <g filter="url(#vloop-bead-shadow)">
                  <circle
                    cx="0"
                    cy="0"
                    r={r - 0.5}
                    fill={`url(#vloop-bead-grad-${material})`}
                  />
                </g>

                {/* Ambient Occlusion Rim Shadow */}
                <circle
                  cx="0"
                  cy="0"
                  r={r - 1}
                  fill="none"
                  stroke={mat.rimShadowColor}
                  strokeWidth="1.5"
                />

                {/* Bottom Volumetric Ground Bounce */}
                <circle
                  cx="0"
                  cy="0"
                  r={r - 1}
                  fill={`url(#vloop-bounce-${material})`}
                />

                {/* Material Texture Character */}
                {material === 'olive-wood' && (
                  <g opacity="0.18" stroke="#3A200A" fill="none">
                    <ellipse cx="-1" cy="0" rx={r * 0.7} ry={r * 0.88} strokeWidth="0.8" />
                    <ellipse cx="1" cy="1" rx={r * 0.42} ry={r * 0.65} strokeWidth="0.6" />
                  </g>
                )}

                {material === 'amber' && (
                  <circle cx="2" cy="2" r={r * 0.55} fill="#FEF08A" opacity="0.25" />
                )}

                {material === 'onyx' && (
                  <path
                    d={`M ${-r * 0.5} ${r * 0.3} A ${r * 0.75} ${r * 0.75} 0 0 0 ${r * 0.5} ${r * 0.6}`}
                    stroke="rgba(255,255,255,0.4)"
                    strokeWidth="0.8"
                    fill="none"
                    opacity="0.6"
                  />
                )}

                {material === 'turquoise' && (
                  <path
                    d={`M ${-r * 0.4} ${-r * 0.3} Q 0 ${r * 0.2} ${r * 0.4} ${r * 0.5}`}
                    stroke="#92400E"
                    strokeWidth="0.6"
                    fill="none"
                    opacity="0.25"
                  />
                )}

                {/* Drill Cord Holes aligned with the vertical cord tangent */}
                <g transform={`rotate(${deg})`}>
                  {/* Cord Entrance Hole */}
                  <ellipse
                    cx="0"
                    cy={-r + 3}
                    rx="2.6"
                    ry="1.4"
                    fill="#0A0806"
                    opacity="0.85"
                  />
                  <ellipse
                    cx="0"
                    cy={-r + 2.4}
                    rx="2.2"
                    ry="0.8"
                    fill="none"
                    stroke={mat.highlightColor}
                    strokeWidth="0.5"
                    opacity="0.6"
                  />

                  {/* Cord Exit Hole */}
                  <ellipse
                    cx="0"
                    cy={r - 3}
                    rx="2.6"
                    ry="1.4"
                    fill="#000000"
                    opacity="0.75"
                  />
                </g>

                {/* Diffuse Sheen */}
                <circle
                  cx="0"
                  cy="0"
                  r={r - 1}
                  fill={`url(#vloop-diffuse-${material})`}
                />

                {/* Sharp Specular Hotspot Highlight */}
                <circle
                  cx="0"
                  cy="0"
                  r={r - 1}
                  fill={`url(#vloop-specular-${material})`}
                />

                {/* Imām Marker Decoration on Bead 0 */}
                {bead.isImam && (
                  <g transform={`rotate(${deg})`}>
                    <circle
                      cx="0"
                      cy="0"
                      r={r + 2.5}
                      fill="none"
                      stroke="#D4AF37"
                      strokeWidth="1.5"
                      strokeDasharray="3 2"
                      opacity="0.85"
                    />
                  </g>
                )}
              </g>
            );
          })}

          {/* 4. Bottom Silk Tassel hanging from lowest apex */}
          <g transform={`translate(${CX}, ${CY + TRACK_L / 2 + TRACK_R + r - 4})`}>
            {/* Tassel Cap Knot */}
            <circle
              cx="0"
              cy="4"
              r="3.5"
              fill={mat.cordColor}
              stroke="rgba(0,0,0,0.3)"
              strokeWidth="0.5"
            />
            {/* Gold Thread Band */}
            <rect x="-3" y="7" width="6" height="2" rx="0.5" fill="#D4AF37" />
            {/* Silk Strands */}
            <line x1="-2" y1="9" x2="-3" y2="22" stroke={mat.tasselColor} strokeWidth="1" strokeLinecap="round" />
            <line x1="-0.8" y1="9" x2="-1" y2="24" stroke={mat.tasselColor} strokeWidth="1" strokeLinecap="round" />
            <line x1="0.8" y1="9" x2="1" y2="24" stroke={mat.tasselColor} strokeWidth="1" strokeLinecap="round" />
            <line x1="2" y1="9" x2="3" y2="22" stroke={mat.tasselColor} strokeWidth="1" strokeLinecap="round" />
          </g>
        </svg>

        {/* Pulse hint on right vertical pull track */}
        {!hasInteracted && count === 0 && (
          <div className="absolute right-5 top-1/2 -translate-y-1/2 flex flex-col items-center gap-1 pointer-events-none animate-pulse">
            <span className="text-[8px] font-extrabold uppercase tracking-widest text-muted">Pull</span>
            <div className="w-1 h-6 rounded-full bg-primary/40 relative overflow-hidden">
              <div className="w-full h-1/2 bg-primary rounded-full animate-bounce" />
            </div>
          </div>
        )}
      </div>

      {/* Action Buttons: Take Back (Undo) & Reset strictly beneath vertical loop */}
      <div className="w-full flex items-center justify-between gap-2 mt-2.5 px-0.5">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onTakeBack && count > 0) onTakeBack();
          }}
          disabled={count === 0}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-border bg-surface text-ink hover:bg-surface-hover disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
          title="Take one bead back (Undo)"
        >
          <Undo2 className="h-3.5 w-3.5" />
          <span>Take Back</span>
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (onReset) onReset();
          }}
          disabled={count === 0}
          className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border border-border bg-surface text-red-600 dark:text-red-400 hover:bg-red-500/10 disabled:opacity-35 disabled:cursor-not-allowed text-xs font-bold transition-all shadow-2xs active:scale-95 cursor-pointer"
          title="Reset counter"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
