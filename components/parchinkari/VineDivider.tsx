'use client';

interface VineDividerProps {
  variant?: 'wide' | 'card';
  className?: string;
}

const CARD_POLYLINE =
  '0,13.0 6,15.8 12,18.2 18,19.7 24,20.0 30,19.1 36,17.1 42,14.5 48,11.5 54,8.9 60,6.9 66,6.0 72,6.3 78,7.8 84,10.2 90,13.0 96,15.8 102,18.2 108,19.7 114,20.0 120,19.1 126,17.1 132,14.5 138,11.5 144,8.9 150,6.9 156,6.0 162,6.3 168,7.8 174,10.2 180,13.0 186,15.8 192,18.2 198,19.7 204,20.0 210,19.1 216,17.1 222,14.5 228,11.5 234,8.9 240,6.9 246,6.0 252,6.3 258,7.8 264,10.2 270,13.0 276,15.8 282,18.2 288,19.7';

const WIDE_POLYLINE =
  '0,17.0 6,19.8 12,22.2 18,23.7 24,24.0 30,23.1 36,21.1 42,18.5 48,15.5 54,12.9 60,10.9 66,10.0 72,10.3 78,11.8 84,14.2 90,17.0 96,19.8 102,22.2 108,23.7 114,24.0 120,23.1 126,21.1 132,18.5 138,15.5 144,12.9 150,10.9 156,10.0 162,10.3 168,11.8 174,14.2 180,17.0 186,19.8 192,22.2 198,23.7 204,24.0 210,23.1 216,21.1 222,18.5 228,15.5 234,12.9 240,10.9 246,10.0 252,10.3 258,11.8 264,14.2 270,17.0 276,19.8 282,22.2 288,23.7 294,24.0 300,23.1 306,21.1 312,18.5 318,15.5 324,12.9 330,10.9 336,10.0 342,10.3 348,11.8 354,14.2 360,17.0 366,19.8 372,22.2 378,23.7 384,24.0 390,23.1 396,21.1 402,18.5 408,15.5 414,12.9 420,10.9 426,10.0 432,10.3 438,11.8 444,14.2 450,17.0 456,19.8 462,22.2 468,23.7 474,24.0 480,23.1 486,21.1 492,18.5 498,15.5 504,12.9 510,10.9 516,10.0 522,10.3 528,11.8 534,14.2 540,17.0';

const PETAL_ANGLES = [0, 72, 144, 216, 288] as const;

export function VineDivider({ variant = 'wide', className }: VineDividerProps) {
  const isCard = variant === 'card';
  const width = isCard ? 290 : 540;
  const height = isCard ? 26 : 34;
  const leaves = isCard
    ? [
        { cx: 22, cy: 12, rotate: 35 },
        { cx: 46, cy: 29, rotate: -35 },
        { cx: 112, cy: 12, rotate: 35 },
        { cx: 136, cy: 29, rotate: -35 },
        { cx: 202, cy: 12, rotate: 35 },
        { cx: 226, cy: 29, rotate: -35 },
      ]
    : [
        { cx: 22, cy: 16, rotate: 35 },
        { cx: 46, cy: 33, rotate: -35 },
        { cx: 112, cy: 16, rotate: 35 },
        { cx: 136, cy: 33, rotate: -35 },
        { cx: 202, cy: 16, rotate: 35 },
        { cx: 226, cy: 33, rotate: -35 },
        { cx: 292, cy: 16, rotate: 35 },
        { cx: 316, cy: 33, rotate: -35 },
        { cx: 382, cy: 16, rotate: 35 },
        { cx: 406, cy: 33, rotate: -35 },
        { cx: 472, cy: 16, rotate: 35 },
        { cx: 496, cy: 33, rotate: -35 },
      ];

  const flowers = isCard
    ? [
        { cx: 67, cy: 6, color: 'var(--carnelian)' },
        { cx: 157, cy: 6, color: 'var(--lapis)' },
        { cx: 247, cy: 6, color: 'var(--carnelian)' },
      ]
    : [
        { cx: 67, cy: 10, color: 'var(--carnelian)' },
        { cx: 157, cy: 10, color: 'var(--lapis)' },
        { cx: 247, cy: 10, color: 'var(--carnelian)' },
        { cx: 337, cy: 10, color: 'var(--lapis)' },
        { cx: 427, cy: 10, color: 'var(--carnelian)' },
        { cx: 517, cy: 10, color: 'var(--lapis)' },
      ];

  return (
    <svg
      className={className ? `pk-vine ${className}` : 'pk-vine'}
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      aria-hidden="true"
    >
      <polyline
        points={isCard ? CARD_POLYLINE : WIDE_POLYLINE}
        fill="none"
        style={{ stroke: 'var(--malachite)' }}
        strokeWidth="1.6"
      />
      {leaves.map((leaf, i) => (
        <ellipse
          key={`leaf-${i}`}
          cx={leaf.cx}
          cy={leaf.cy}
          rx={4}
          ry={9}
          style={{ fill: 'var(--malachite)' }}
          transform={`rotate(${leaf.rotate} ${leaf.cx} ${leaf.cy})`}
        />
      ))}
      {flowers.map((flower, i) => (
        <g key={`flower-${i}`}>
          {PETAL_ANGLES.map((angle) => (
            <ellipse
              key={angle}
              cx={flower.cx}
              cy={flower.cy - 4.5}
              rx={2.6}
              ry={5}
              style={{ fill: flower.color }}
              transform={`rotate(${angle} ${flower.cx} ${flower.cy})`}
            />
          ))}
          <circle
            cx={flower.cx}
            cy={flower.cy}
            r={2.2}
            style={{ fill: 'var(--jasper)' }}
          />
        </g>
      ))}
    </svg>
  );
}
