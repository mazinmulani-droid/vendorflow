// The Onramp logo. The mark is a side road merging into the main road, which
// ends in an arrow: a new vendor joining the approved list. It sits beside the
// wordmark. Pure SVG, so it stays sharp at any size.

// [path, classes]. The side road is drawn first so the main road covers the join.
const ROADS = [
  ["M6 27.5C6 19.5 20 20.5 20 12.5", "stroke-amethyst-edge"],
  ["M20 27.5V5.5", "stroke-indigo-ink"],
  ["M14 10.5L20 4.5L26 10.5", "logo-arrow stroke-indigo-ink"],
];

export function LogoMark({ className = "h-8 w-8" }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      strokeWidth="3.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={`logo-mark shrink-0 ${className}`}
    >
      {ROADS.map(([d, classes]) => (
        <path key={d} d={d} className={classes} />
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
      <span className={`font-wordmark tracking-[-0.03em] text-midnight-ink ${text}`}>Onramp</span>
    </span>
  );
}
