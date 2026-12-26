import { cn } from "@/lib/utils";

/**
 * Bespoke RefillMap geometric emblem: a civic location pin enclosing a crisp
 * water droplet cut-out. Simple, memorable, works cleanly at 20px-40px.
 */
export function BrandMark({
  className,
  tone = "dark",
}: {
  className?: string;
  tone?: "dark" | "light";
}) {
  const fill = tone === "dark" ? "#1B4332" : "#FFFFFF";
  const inner = tone === "dark" ? "#F6F4EE" : "#1B4332";

  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={cn("h-7 w-7 shrink-0", className)}
    >
      <path
        d="M16 2.5C9.925 2.5 5 7.425 5 13.5C5 21.1 14.3 28.65 15.32 29.45C15.72 29.76 16.28 29.76 16.68 29.45C17.7 28.65 27 21.1 27 13.5C27 7.425 22.075 2.5 16 2.5Z"
        fill={fill}
      />
      <path
        d="M16 8.3C16 8.3 11.4 13.3 11.4 16.4C11.4 18.94 13.46 21 16 21C18.54 21 20.6 18.94 20.6 16.4C20.6 13.3 16 8.3 16 8.3Z"
        fill={inner}
      />
    </svg>
  );
}
