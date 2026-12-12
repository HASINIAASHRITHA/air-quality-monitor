"use client";

import { useEffect, useRef, useState, type ReactElement } from "react";
import { ResponsiveContainer } from "recharts";

export function ChartContainer({ children }: { children: ReactElement }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ width: number; height: number } | null>(
    null
  );

  useEffect(() => {
    const el = hostRef.current;
    if (!el) return;

    const measure = () => {
      const rect = el.getBoundingClientRect();
      const width = Math.floor(el.clientWidth || rect.width);
      const height = Math.floor(el.clientHeight || rect.height);
      if (width > 0 && height > 0) {
        setSize((prev) =>
          prev && prev.width === width && prev.height === height
            ? prev
            : { width, height }
        );
      }
    };

    measure();
    const rafId = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={hostRef} className="h-full w-full">
      {size ? (
        <ResponsiveContainer
          width="100%"
          height="100%"
          initialDimension={size}
        >
          {children}
        </ResponsiveContainer>
      ) : null}
    </div>
  );
}
