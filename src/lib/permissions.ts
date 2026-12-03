import { PLANS, USAGE_WARNING_THRESHOLD } from "@/config/plans";
import { isActiveStatus } from "@/config/case-meta";
import type { AppState, Role, UserProfile } from "@/types/domain";

/* ------------------------------------------------------------------ */
/* Rollen & Rechte                                                     */
/* ------------------------------------------------------------------ */

export type Permission =
  | "case:create"
  | "case:delete"
  | "document:upload"
  | "subscription:manage"
  | "family:manage"
  | "data:export"
  | "account:delete";

const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  owner: [
    "case:create",
    "case:delete",
    "document:upload",
    "subscription:manage",
    "family:manage",
    "data:export",
    "account:delete",
  ],
  // Familienmitglieder im Pro-Tarif: eigene Fälle ja, Abrechnung nein.
  member: ["case:create", "case:delete", "document:upload", "data:export", "account:delete"],
};

export function can(profile: Pick<UserProfile, "role" | "plan">, permission: Permission): boolean {
  if (!ROLE_PERMISSIONS[profile.role].includes(permission)) return false;
  if (permission === "family:manage") return PLANS[profile.plan].limits.familySeats > 0;
  return true;
}

/* ------------------------------------------------------------------ */
/* Tarif-Limits                                                        */
/* ------------------------------------------------------------------ */

export type LimitKey = "activeCases" | "analyses" | "letters" | "storage";

export interface UsageLine {
  key: LimitKey;
  label: string;
  used: number;
  limit: number | null;
  ratio: number;
  unit?: "bytes";
}

export function countActiveCases(state: AppState) {
  return state.cases.filter((c) => isActiveStatus(c.status)).length;
}

export function getUsage(state: AppState): UsageLine[] {
  const limits = PLANS[state.profile.plan].limits;
  const activeCases = countActiveCases(state);
  const line = (key: LimitKey, label: string, used: number, limit: number | null, unit?: "bytes"): UsageLine => ({
    key,
    label,
    used,
    limit,
    unit,
    ratio: limit === null ? 0 : Math.min(1, used / Math.max(1, limit)),
  });
  return [
    line("activeCases", "Aktive Fälle", activeCases, limits.activeCases),
    line("analyses", "Dokumentenanalysen", state.usage.analysesUsed, limits.analysesPerMonth),
    line("letters", "KI-Schreiben", state.usage.lettersUsed, limits.lettersPerMonth),
    line("storage", "Speicher", state.usage.storageBytes, limits.storageBytes, "bytes"),
  ];
}

export type LimitCheck = { ok: true } | { ok: false; key: LimitKey; reason: string };

const LIMIT_MESSAGES: Record<LimitKey, string> = {
  activeCases:
    "Du hast die maximale Anzahl aktiver Fälle in deinem Tarif erreicht. Schließe einen erledigten Fall ab oder wechsle den Tarif.",
  analyses: "Dein Kontingent für Dokumentenanalysen ist für diesen Monat aufgebraucht. Es setzt sich am Monatsanfang zurück.",
  letters: "Dein Kontingent für KI-Schreiben ist für diesen Monat aufgebraucht. Es setzt sich am Monatsanfang zurück.",
  storage: "Dein Speicherplatz reicht für diese Datei nicht aus. Lösche nicht mehr benötigte Dokumente oder wechsle den Tarif.",
};

export function checkLimit(state: AppState, key: LimitKey, amount = 1): LimitCheck {
  const usage = getUsage(state).find((u) => u.key === key)!;
  if (usage.limit === null) return { ok: true };
  if (usage.used + amount > usage.limit) return { ok: false, key, reason: LIMIT_MESSAGES[key] };
  return { ok: true };
}

export function isNearLimit(line: UsageLine) {
  return line.limit !== null && line.ratio >= USAGE_WARNING_THRESHOLD;
}
