"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/types/domain";
import { useTheme } from "./theme-provider";

const OPTIONS: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Hell", icon: Sun },
  { value: "dark", label: "Dunkel", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Schneller Umschalter: Klick wechselt Hell/Dunkel mit kreisförmiger Enthüllung. */
export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  return (
    <Button
      variant="ghost"
      size="icon"
      className={cn("overflow-hidden", className)}
      aria-label={isDark ? "Helles Design aktivieren" : "Dunkles Design aktivieren"}
      onClick={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setTheme(isDark ? "light" : "dark", { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
      }}
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={isDark ? "moon" : "sun"}
          initial={{ y: 14, rotate: -40, opacity: 0 }}
          animate={{ y: 0, rotate: 0, opacity: 1 }}
          exit={{ y: -14, rotate: 40, opacity: 0 }}
          transition={{ type: "spring", stiffness: 420, damping: 26 }}
          className="grid place-items-center"
        >
          {isDark ? <Moon className="size-[18px]" /> : <Sun className="size-[18px]" />}
        </motion.span>
      </AnimatePresence>
    </Button>
  );
}

/** Vollständige Auswahl inkl. „System“ für Einstellungen & Menüs. */
export function ThemeSelect() {
  const { theme, setTheme } = useTheme();
  return (
    <div role="radiogroup" aria-label="Erscheinungsbild" className="grid grid-cols-3 gap-2">
      {OPTIONS.map((option) => {
        const active = theme === option.value;
        return (
          <button
            key={option.value}
            role="radio"
            aria-checked={active}
            onClick={(e) => setTheme(option.value, { x: e.clientX, y: e.clientY })}
            className={cn(
              "group relative flex flex-col items-start gap-3 rounded-2xl border p-3 text-left transition-all outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
              active ? "border-brand bg-brand-soft/60 shadow-glow" : "border-border bg-card hover:border-border-strong",
            )}
          >
            <ThemePreview variant={option.value} />
            <span className="flex items-center gap-2 text-sm font-medium">
              <option.icon className="size-4 text-muted-foreground" />
              {option.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}

function ThemePreview({ variant }: { variant: ThemePreference }) {
  const pane = (dark: boolean) => (
    <div className={cn("flex h-full w-full gap-1 p-1.5", dark ? "bg-[#070b16]" : "bg-[#f8f9fc]")}>
      <div className={cn("w-3 rounded-sm", dark ? "bg-[#111829]" : "bg-white")} />
      <div className="flex flex-1 flex-col gap-1">
        <div className={cn("h-2 w-2/3 rounded-sm", dark ? "bg-[#1b2336]" : "bg-[#e3e7ef]")} />
        <div className={cn("flex-1 rounded-sm", dark ? "bg-[#0c1220]" : "bg-white")} />
        <div className="h-1.5 w-1/2 rounded-sm bg-[#496bff]" />
      </div>
    </div>
  );
  return (
    <div aria-hidden className="relative h-16 w-full overflow-hidden rounded-xl ring-1 ring-border">
      {variant === "system" ? (
        <div className="absolute inset-0 flex">
          <div className="w-1/2 overflow-hidden">{pane(false)}</div>
          <div className="w-1/2 overflow-hidden">{pane(true)}</div>
        </div>
      ) : (
        pane(variant === "dark")
      )}
    </div>
  );
}

export function ThemeMenu() {
  const { theme, setTheme } = useTheme();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" aria-label="Erscheinungsbild wählen">
          <Sun className="size-[18px] dark:hidden" />
          <Moon className="hidden size-[18px] dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel>Erscheinungsbild</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemePreference)}>
          {OPTIONS.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              <o.icon /> {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
