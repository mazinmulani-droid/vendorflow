// The VendorFlow logo. The mark is three chevrons, light to deep indigo:
// layers of review narrowing to one decision. It sits beside the wordmark,
// sized so the chevrons' stroke matches the weight of the letters.
// Pure SVG, so it stays sharp at any size.

// [path, colour class] from top (lightest) to bottom (the decision).
const CHEVRONS = [
  ["M6 7L16 13.5L26 7", "stroke-lavender-border"],
  ["M6 13L16 19.5L26 13", "stroke-amethyst-edge"],
  ["M6 19L16 25.5L26 19", "stroke-indigo-ink"],
];

export function LogoMark({ className = "h-8 w-8" }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      strokeWidth="3.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`logo-mark shrink-0 ${className}`}
    >
      {CHEVRONS.map(([d, colour]) => (
        <path key={d} d={d} className={`logo-chevron ${colour}`} />
      ))}
    </svg>
  );
}

const SIZES = {
  // Slightly smaller on very narrow phones so the header stays on two rows.
  md: {
    gap: "gap-1.5 min-[380px]:gap-2",
    mark: "h-6 w-6 min-[380px]:h-7 min-[380px]:w-7 sm:h-8 sm:w-8",
    text: "text-body-lg min-[380px]:text-subheading sm:text-heading-sm",
  },
  sm: { gap: "gap-2", mark: "h-6 w-6", text: "text-body-lg" },
};

export default function Logo({ size = "md" }) {
  const { gap, mark, text } = SIZES[size];
  return (
    <span className={`logo inline-flex items-center ${gap}`}>
      <LogoMark className={mark} />
      <span className={`font-wordmark tracking-[-0.03em] text-midnight-ink ${text}`}>VendorFlow</span>
    </span>
  );
}
