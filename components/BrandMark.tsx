/**
 * The Dhikrly mark alone: the gold glyph from the logo, flat, at any size.
 * Pair it with the wordmark as text ("Dhikrly") rather than the image lockup.
 */
export default function BrandMark({ size = 20 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="20 4 64 84"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M36 37Q70 49 70 75L70 81L30 81"
        fill="none"
        stroke="#DDB771"
        strokeWidth="14"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        fill="#DDB771"
        fillRule="evenodd"
        d="M40 11.5a8.5 8.5 0 1 0 0 17a8.5 8.5 0 1 0 0-17zM40 17.6a2.4 2.4 0 1 1 0 4.8a2.4 2.4 0 1 1 0-4.8z"
      />
    </svg>
  );
}
