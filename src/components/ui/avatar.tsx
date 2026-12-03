import { cn, initials } from "@/lib/utils";

/** Avatar ohne Fremd-Bild-Requests (datenschutzfreundlich): Initialen + Markenverlauf. */
function Avatar({ name, hue = 228, className }: { name: string; hue?: number; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative inline-grid size-9 shrink-0 place-items-center overflow-hidden rounded-full text-[13px] font-semibold text-white ring-2 ring-card",
        className,
      )}
      style={{
        backgroundImage: `linear-gradient(140deg, hsl(${hue - 30} 95% 62%), hsl(${hue} 90% 58%) 55%, hsl(${hue + 22} 85% 52%))`,
      }}
    >
      {initials(name) || "?"}
    </span>
  );
}

export { Avatar };
