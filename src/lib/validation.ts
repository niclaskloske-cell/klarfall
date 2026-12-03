import { z } from "zod";

/** Deutsche Betragsangaben („1.249,90“, „649“, „12,5 €“) → Cent */
export function parseEuroToCents(input: string): number | undefined {
  const cleaned = input.replace(/[€\s]/g, "").replace(/\.(?=\d{3}(\D|$))/g, "").replace(",", ".");
  if (!cleaned) return undefined;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value < 0) return undefined;
  return Math.round(value * 100);
}

export const caseFormSchema = z.object({
  title: z.string().trim().min(4, "Bitte gib einen kurzen Titel an (mind. 4 Zeichen).").max(120, "Maximal 120 Zeichen."),
  company: z.string().trim().min(2, "Bitte nenne das Unternehmen oder den Händler.").max(100, "Maximal 100 Zeichen."),
  description: z.string().trim().max(2000, "Maximal 2000 Zeichen.").optional().default(""),
  purchaseDate: z
    .string()
    .optional()
    .refine((v) => !v || !Number.isNaN(Date.parse(v)), "Ungültiges Datum.")
    .refine((v) => !v || new Date(v) <= new Date(), "Das Datum liegt in der Zukunft."),
  amount: z
    .string()
    .optional()
    .refine((v) => !v || parseEuroToCents(v) !== undefined, "Bitte gib einen gültigen Betrag an, z. B. 49,90."),
});

export const contractFormSchema = z.object({
  provider: z.string().trim().min(2, "Bitte nenne den Anbieter.").max(80, "Maximal 80 Zeichen."),
  name: z.string().trim().min(2, "Bitte gib eine Bezeichnung an, z. B. den Tarifnamen.").max(80, "Maximal 80 Zeichen."),
  monthlyCost: z
    .string()
    .trim()
    .refine((v) => !v || parseEuroToCents(v) !== undefined, "Bitte gib einen gültigen Betrag an, z. B. 29,99."),
  startDate: z
    .string()
    .min(1, "Bitte gib den Vertragsbeginn an.")
    .refine((v) => !Number.isNaN(Date.parse(v)), "Ungültiges Datum.")
    .refine((v) => new Date(v).getFullYear() >= 1990, "Bitte prüfe das Jahr."),
  customerNumber: z.string().trim().max(40, "Maximal 40 Zeichen.").optional(),
});

export const emailSchema = z.string().trim().min(1, "Bitte gib deine E-Mail-Adresse ein.").email("Bitte gib eine gültige E-Mail-Adresse ein.");

export const passwordSchema = z
  .string()
  .min(10, "Mindestens 10 Zeichen.")
  .regex(/[A-ZÄÖÜ]/, "Mindestens ein Großbuchstabe.")
  .regex(/[a-zäöüß]/, "Mindestens ein Kleinbuchstabe.")
  .regex(/[0-9]/, "Mindestens eine Ziffer.");

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Bitte gib dein Passwort ein."),
});

export const registerSchema = z.object({
  firstName: z.string().trim().max(60, "Maximal 60 Zeichen.").optional(),
  email: emailSchema,
  password: passwordSchema,
  terms: z.literal(true, { error: "Bitte bestätige die Nutzungsbedingungen und die Datenschutzerklärung." }),
});

/** 0–4: Grobe, transparente Passwortstärke (nur clientseitige Orientierung). */
export function passwordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 10) score++;
  if (pw.length >= 14) score++;
  if (/[A-ZÄÖÜ]/.test(pw) && /[a-zäöüß]/.test(pw)) score++;
  if (/[0-9]/.test(pw) && /[^A-Za-z0-9ÄÖÜäöüß]/.test(pw)) score++;
  return Math.min(4, score);
}

export function fieldErrors<T>(result: z.ZodSafeParseResult<T>): Record<string, string> {
  if (result.success) return {};
  const out: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0] ?? "form");
    out[key] ??= issue.message;
  }
  return out;
}

/** Entfernt die Fehlermeldung eines Feldes, sobald es bearbeitet wird. */
export function withoutKey(errors: Record<string, string>, key: string) {
  const next = { ...errors };
  delete next[key];
  return next;
}
