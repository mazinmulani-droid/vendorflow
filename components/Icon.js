// Small line icons (design.md: 1.5px stroke, geometric). They are decoration:
// a text label always sits beside them.
const PATHS = {
  check: "M3.5 8.5l3 3 6-7",
  cross: "M4 4l8 8M12 4l-8 8",
  alert: "M8 3.5v6M8 12.2v.3",
  clock: "M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0z",
  dash: "M4 8h8",
  info: "M8 7.5v5M8 4v.3",
  circle: "M13 8A5 5 0 1 1 3 8a5 5 0 0 1 10 0z",
  spinner: "M13.5 8A5.5 5.5 0 1 1 8 2.5",
  chevron: "M6 3.5L10.5 8 6 12.5",
  back: "M10 3.5L5.5 8l4.5 4.5",
  search: "M10.5 10.5L14 14M12 7A5 5 0 1 1 2 7a5 5 0 0 1 10 0z",
  file: "M4 2h5l3 3v9H4zM9 2v3h3",
};

export default function Icon({ name, className = "" }) {
  return (
    <svg
      viewBox="0 0 16 16"
      width="16"
      height="16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      aria-hidden="true"
      className={`shrink-0 ${name === "spinner" ? "animate-spin" : ""} ${className}`}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
