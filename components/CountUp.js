// A number that rolls up to its real value. If animation is unavailable (reduced
// motion, background tab) the real value is shown at once.
"use client";
import { useEffect, useRef, useState } from "react";

const DURATION_MS = 600;

export default function CountUp({ value }) {
  const [shown, setShown] = useState(value);
  const previous = useRef(0);

  useEffect(() => {
    const from = previous.current;
    previous.current = value;
    const still =
      document.hidden || window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let frame;
    let start;
    function step(time) {
      start ??= time;
      const progress = still ? 1 : Math.min((time - start) / DURATION_MS, 1);
      const eased = 1 - (1 - progress) ** 3;
      setShown(Math.round(from + (value - from) * eased));
      if (progress < 1) frame = requestAnimationFrame(step);
    }
    frame = requestAnimationFrame(step);
    // Safety net: always end on the true value.
    const settle = setTimeout(() => setShown(value), DURATION_MS + 200);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(settle);
    };
  }, [value]);

  return (
    <>
      <span aria-hidden="true">{shown}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}
