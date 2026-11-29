import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Official Silk Road logo (supplied artwork, untouched proportions & colours).
 *  - "navy":  original artwork on its own navy background
 *  - "dark":  transparent version for dark/navy surfaces
 *  - "light": transparent version for white surfaces (wordmark set in brand navy for contrast)
 *  - "mark":  the fan symbol only — favicon / collapsed sidebar
 */
const SRC = {
  navy: { src: "/brand/logo-navy.png", w: 1158, h: 855 },
  dark: { src: "/brand/logo-on-dark.png", w: 1158, h: 855 },
  light: { src: "/brand/logo-on-light.png", w: 1158, h: 855 },
  mark: { src: "/brand/mark.png", w: 777, h: 777 },
} as const;

export function Logo({
  variant = "dark", height = 48, className, priority,
}: {
  variant?: keyof typeof SRC;
  height?: number;
  className?: string;
  priority?: boolean;
}) {
  const s = SRC[variant];
  const width = Math.round((s.w / s.h) * height);
  return (
    <Image
      src={s.src}
      width={width}
      height={height}
      alt="Silk Road — للحج والعمرة"
      priority={priority}
      className={cn("select-none object-contain", className)}
      style={{ height, width: "auto" }}
      draggable={false}
    />
  );
}
