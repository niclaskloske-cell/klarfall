"use client";

import { endDemoSession, startDemoSession } from "./session";
import { prepareDemoSignIn, startFreshAccount } from "./store/actions";
import { getState, hasPersistedState } from "./store/store";

/**
 * Authentifizierungs-Schnittstelle. Im Demo-Modus klar gekennzeichnete
 * No-Ops mit kurzer Verzögerung; produktiv 1:1 auf Supabase Auth abbildbar:
 *
 *  signIn                → supabase.auth.signInWithPassword
 *  signUp                → supabase.auth.signUp (Double-Opt-in per E-Mail)
 *  requestPasswordReset  → supabase.auth.resetPasswordForEmail
 *  updatePassword        → supabase.auth.updateUser({ password })
 *  updateEmail           → supabase.auth.updateUser({ email }) – Bestätigungslink an neue Adresse
 *  signOut               → supabase.auth.signOut
 */
export interface AuthResult {
  ok: boolean;
  demo: boolean;
  /** Nutzerfreundliche Fehlermeldung (keine Rückschlüsse, ob ein Konto existiert). */
  error?: string;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function signIn(email: string, password: string): Promise<AuthResult> {
  void password;
  await wait(700);
  const normalized = email.trim().toLowerCase();
  prepareDemoSignIn(normalized);
  startDemoSession(normalized);
  return { ok: true, demo: true };
}

export async function signUp(input: { email: string; password: string; firstName?: string }): Promise<AuthResult> {
  await wait(900);
  const email = input.email.trim().toLowerCase();
  await startFreshAccount({ email, firstName: input.firstName });
  startDemoSession(email);
  return { ok: true, demo: true };
}

/** Nur Demo: ohne Konto ausprobieren – mit vorhandenen Daten oder Beispieldaten. */
export async function signInDemo(): Promise<AuthResult> {
  await wait(400);
  startDemoSession(hasPersistedState() ? getState().profile.email : undefined);
  return { ok: true, demo: true };
}

/** Nur interne Pfade als Ziel nach der Anmeldung (kein Open Redirect). */
export function safeRedirect(target: string | null | undefined, fallback = "/uebersicht/"): string {
  if (!target || !target.startsWith("/") || target.startsWith("//") || target.includes("\\")) return fallback;
  if (/^\/(login|registrieren|passwort-vergessen)\b/.test(target) || target === "/") return fallback;
  return target;
}

/** Antwortet immer gleich – verrät nicht, ob die Adresse registriert ist. */
export async function requestPasswordReset(email: string): Promise<AuthResult> {
  void email;
  await wait(800);
  return { ok: true, demo: true };
}

export async function updatePassword(current: string, next: string): Promise<AuthResult> {
  void current;
  void next;
  await wait(700);
  return { ok: true, demo: true };
}

export async function updateEmail(email: string): Promise<AuthResult> {
  void email;
  await wait(500);
  return { ok: true, demo: true };
}

export async function signOut(): Promise<void> {
  endDemoSession();
}
