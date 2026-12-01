import { motion } from "motion/react";
import { useId } from "react";
import { UI_SPRING } from "@/components/ui/display/spring";
import { cn } from "@/lib/utils";

interface LogoMarkProps {
  className?: string;
  split?: boolean;
  entrance?: boolean;
}

const HALF_OFFSET = 24;

export function LogoMark({ className, split = false, entrance = false }: LogoMarkProps) {
  const gradientId = useId();
  const offset = split ? HALF_OFFSET : 0;

  return (
    <svg viewBox="256 256 512 512" aria-hidden className={cn("shrink-0 overflow-visible", className)}>
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--silver-from)" />
          <stop offset="1" stopColor="var(--silver-to)" />
        </linearGradient>
      </defs>
      <motion.path
        d="M271 310L451 512L271 714H383L563 512L383 310Z"
        fill={`url(#${gradientId})`}
        initial={entrance ? { x: -100, opacity: 0 } : false}
        animate={{ x: -offset, opacity: 1 }}
        transition={UI_SPRING}
      />
      <motion.path
        d="M461 310L641 512L461 714H573L753 512L573 310Z"
        fill={`url(#${gradientId})`}
        initial={entrance ? { x: 100, opacity: 0 } : false}
        animate={{ x: offset, opacity: 1 }}
        transition={UI_SPRING}
      />
    </svg>
  );
}
