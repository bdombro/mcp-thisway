import { useState } from "react";
import { MonogramTile } from "@/components/ui/display/monogram-tile";
import { cn } from "@/lib/utils";
import { FULL_BLEED_ICONS } from "@/modules/catalog/constants/catalog.constants";

interface ConnectorIconProps {
  /** Connector name used for the fallback monogram. */
  name: string;
  /** Local asset path or Simple Icons slug. */
  icon: string | null;
  /** Tile size. */
  size?: "sm" | "md" | "lg";
}

const SIZES = {
  sm: { tile: "size-5 rounded-[5px]", image: "size-3", monogram: "size-5 rounded-[5px] text-[10px]" },
  md: { tile: "size-9 rounded-lg", image: "size-[18px]", monogram: "size-9" },
  lg: { tile: "size-12 rounded-xl", image: "size-7", monogram: "size-12 rounded-xl text-[16px]" },
};

export function ConnectorIcon({ name, icon, size = "md" }: ConnectorIconProps) {
  const [failed, setFailed] = useState(false);
  const sizes = SIZES[size];

  if (!icon || failed) return <MonogramTile label={name} className={sizes.monogram} />;

  if (FULL_BLEED_ICONS.has(icon))
    return (
      <img
        src={icon}
        alt=""
        aria-hidden
        loading="lazy"
        onError={() => setFailed(true)}
        className={cn("shrink-0 object-cover", sizes.tile)}
      />
    );

  const src = icon.startsWith("/") ? icon : `/logos/simple-icons/${icon}.svg`;

  return (
    <span aria-hidden className={cn("flex shrink-0 items-center justify-center bg-muted", sizes.tile)}>
      <img src={src} alt="" onError={() => setFailed(true)} className="sr-only" />
      <span
        className={cn("bg-foreground", sizes.image)}
        style={{
          mask: `url(${src}) center / contain no-repeat`,
          WebkitMask: `url(${src}) center / contain no-repeat`,
        }}
      />
    </span>
  );
}
