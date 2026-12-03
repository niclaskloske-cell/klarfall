"use client";

import { Check, Monitor, Moon, Sparkles, Sun, Turtle } from "lucide-react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { PageSkeleton } from "@/components/states/states";
import { useTheme } from "@/components/theme/theme-provider";
import { updatePreferences } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { useMediaQuery } from "@/lib/use-media-query";
import { cn } from "@/lib/utils";
import type { MotionPreference, ThemePreference } from "@/types/domain";
import { SettingsPage, SettingsSection } from "./settings-shell";

const THEMES: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Hell", icon: Sun },
  { value: "dark", label: "Dunkel", icon: Moon },
  { value: "system", label: "System", icon: Monitor },
];

/** Mini-Vorschau der Oberfläche in festen Farben – unabhängig vom aktiven Theme. */
function Preview({ mode }: { mode: "light" | "dark" }) {
  const c =
    mode === "light"
      ? { bg: "#F8F9FC", card: "#FFFFFF", line: "#E3E7F0", ink: "#14213D", soft: "#C9D1E3" }
      : { bg: "#070B14", card: "#111829", line: "#1E2A42", ink: "#E8ECF6", soft: "#33415E" };
  return (
    <span className="flex h-full w-full gap-1.5 p-2" style={{ background: c.bg }}>
      <span className="flex w-1/4 flex-col gap-1 rounded-md p-1" style={{ background: c.card, boxShadow: `inset 0 0 0 1px ${c.line}` }}>
        <span className="h-1.5 w-3/4 rounded-full" style={{ background: "#496BFF" }} />
        <span className="h-1 w-full rounded-full" style={{ background: c.soft }} />
        <span className="h-1 w-2/3 rounded-full" style={{ background: c.soft }} />
      </span>
      <span className="flex flex-1 flex-col gap-1.5">
        <span className="h-2 w-1/2 rounded-full" style={{ background: c.ink }} />
        <span className="flex-1 rounded-md p-1.5" style={{ background: c.card, boxShadow: `inset 0 0 0 1px ${c.line}` }}>
          <span className="block h-1 w-full rounded-full" style={{ background: c.soft }} />
          <span className="mt-1 block h-1 w-4/5 rounded-full" style={{ background: c.soft }} />
          <span className="mt-1.5 block h-2 w-1/3 rounded" style={{ background: "#496BFF" }} />
        </span>
      </span>
    </span>
  );
}

export function AppearanceSettings() {
  const state = useAppState();
  const { theme, setTheme } = useTheme();
  const systemReduces = useMediaQuery("(prefers-reduced-motion: reduce)");
  if (!state) return <PageSkeleton rows={2} />;
  const motionPref = state.profile.preferences.motion;

  return (
    <SettingsPage title="Darstellung" description="Gilt auf diesem Gerät und wird sofort übernommen.">
      <SettingsSection title="Farbschema" bare>
        <RadioGroupPrimitive.Root
          value={theme}
          onValueChange={(v) => {
            const el = document.querySelector<HTMLElement>(`[data-theme-option="${v}"]`);
            const r = el?.getBoundingClientRect();
            setTheme(v as ThemePreference, r ? { x: r.left + r.width / 2, y: r.top + r.height / 2 } : undefined);
          }}
          aria-label="Farbschema"
          className="grid grid-cols-3 gap-2.5 sm:gap-4"
        >
          {THEMES.map((t) => {
            const active = theme === t.value;
            return (
              <RadioGroupPrimitive.Item
                key={t.value}
                value={t.value}
                data-theme-option={t.value}
                className={cn(
                  "group flex flex-col overflow-hidden rounded-2xl border bg-card text-left outline-none transition-all focus-visible:ring-[3px] focus-visible:ring-ring/40 sm:rounded-3xl",
                  active ? "border-brand shadow-glow" : "border-border hover:border-border-strong",
                )}
              >
                <span className="relative block aspect-[4/3] w-full overflow-hidden border-b border-border">
                  {t.value === "system" ? (
                    <span className="absolute inset-0 flex">
                      <span className="w-1/2 overflow-hidden">
                        <span className="block h-full w-[200%]">
                          <Preview mode="light" />
                        </span>
                      </span>
                      <span className="w-1/2 overflow-hidden">
                        <span className="-ml-[100%] block h-full w-[200%]">
                          <Preview mode="dark" />
                        </span>
                      </span>
                    </span>
                  ) : (
                    <Preview mode={t.value} />
                  )}
                </span>
                <span className="flex items-center gap-2 px-2.5 py-2.5 text-[13px] font-medium sm:px-4 sm:py-3 sm:text-sm">
                  <t.icon className="hidden size-4 text-muted-foreground sm:block" />
                  <span className="min-w-0 flex-1 leading-tight">{t.label}</span>
                  <span
                    className={cn(
                      "grid size-5 shrink-0 place-items-center rounded-full border",
                      active ? "border-brand-solid bg-brand-solid text-white" : "border-border-strong",
                    )}
                  >
                    {active && <Check className="size-3" strokeWidth={3} />}
                  </span>
                </span>
              </RadioGroupPrimitive.Item>
            );
          })}
        </RadioGroupPrimitive.Root>
      </SettingsSection>

      <SettingsSection
        title="Bewegung"
        description="Animationen helfen beim Verstehen von Übergängen – sie sollen aber nie stören."
        bare
      >
        <RadioGroupPrimitive.Root
          value={motionPref}
          onValueChange={(v) => updatePreferences({ motion: v as MotionPreference })}
          aria-label="Bewegung"
          className="surface divide-y divide-border overflow-hidden rounded-3xl"
        >
          {[
            {
              value: "system" as const,
              icon: Sparkles,
              title: "Wie im System",
              text: `Folgt deiner Geräteeinstellung – dort ist Bewegung aktuell ${systemReduces ? "reduziert" : "nicht reduziert"}.`,
            },
            {
              value: "reduce" as const,
              icon: Turtle,
              title: "Reduziert",
              text: "Keine Übergänge, kein Konfetti, keine Zählanimationen. Alle Inhalte bleiben gleich.",
            },
          ].map((o) => {
            const active = motionPref === o.value;
            return (
              <RadioGroupPrimitive.Item
                key={o.value}
                value={o.value}
                className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left outline-none transition-colors hover:bg-surface-2/60 focus-visible:bg-surface-2/60 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset sm:px-5"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 ring-1 ring-border ring-inset">
                  <o.icon className="size-[18px] text-foreground/75" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{o.title}</span>
                  <span className="block text-[13px] text-muted-foreground">{o.text}</span>
                </span>
                <span
                  className={cn(
                    "grid size-5 shrink-0 place-items-center rounded-full border",
                    active ? "border-brand-solid bg-brand-solid text-white" : "border-border-strong",
                  )}
                >
                  {active && <Check className="size-3" strokeWidth={3} />}
                </span>
              </RadioGroupPrimitive.Item>
            );
          })}
        </RadioGroupPrimitive.Root>
      </SettingsSection>
    </SettingsPage>
  );
}
