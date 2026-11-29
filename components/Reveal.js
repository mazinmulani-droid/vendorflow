// Eases a block into place the first time it scrolls into view. Content is
// never hidden: it starts slightly faded and becomes fully visible after a
// moment even if the browser never reports it in view.
"use client";
import { useEffect, useRef, useState } from "react";

export default function Reveal({ children, className = "", delay = 0 }) {
  const box = useRef(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const element = box.current;
    const fallback = setTimeout(() => setShown(true), 1500);
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          observer.disconnect();
        }
      },
      { rootMargin: "0px 0px -10% 0px" }
    );
    observer.observe(element);
    return () => {
      clearTimeout(fallback);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      ref={box}
      className={`reveal ${shown ? "is-shown" : ""} ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
