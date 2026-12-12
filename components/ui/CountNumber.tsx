"use client";

import { animate, motion, useMotionValue } from "framer-motion";
import { useEffect, useState } from "react";

export function formatMetricValue(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : String(Math.round(value * 10) / 10);
}

export function CountNumber({ value }: { value: number | null | undefined }) {
  const motionVal = useMotionValue(typeof value === "number" ? value : 0);
  const [display, setDisplay] = useState<string>(
    typeof value === "number" ? formatMetricValue(value) : "—"
  );

  useEffect(() => {
    if (typeof value !== "number" || !Number.isFinite(value)) {
      setDisplay("—");
      return;
    }

    const decimals = Number.isInteger(value) ? 0 : 1;
    const controls = animate(motionVal, value, {
      duration: 0.45,
      ease: "easeOut",
      onUpdate(latest) {
        const factor = 10 ** decimals;
        const rounded = Math.round(latest * factor) / factor;
        setDisplay(decimals === 0 ? String(Math.round(rounded)) : String(rounded));
      },
    });
    return () => controls.stop();
  }, [value, motionVal]);

  return <motion.span>{display}</motion.span>;
}
