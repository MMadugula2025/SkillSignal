"use client";

import { useEffect, useRef } from "react";

// Fades and lifts its contents into place the first time they scroll into view.
export default function Reveal({ children, delay = 0, className = "" }: {
  children: React.ReactNode; delay?: number; className?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const watcher = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        node.classList.add("in");
        watcher.disconnect();
      }
    }, { threshold: 0.15 });
    watcher.observe(node);
    return () => watcher.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${className}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}
