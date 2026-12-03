"use client";

import { useSyncExternalStore } from "react";
import { PLAN_ORDER, PLANS } from "@/config/plans";
import { countActiveCases } from "@/lib/permissions";
import type { AppState, PlanId } from "@/types/domain";
import { getPlatform } from "./platform";

/**
 * Abrechnungskanäle. Apple (Guideline 3.1.1) und Google verlangen für
 * digitale Abonnements den In-App-Kauf über ihre Stores. Die UI fragt
 * daher immer den aktuellen Kanal ab, statt fest „Stripe“ anzunehmen.
 *
 *  - web:       Stripe Checkout / Billing Portal (über Supabase Edge Function)
 *  - appstore:  StoreKit 2 (z. B. via RevenueCat-Capacitor-Plugin)
 *  - playstore: Google Play Billing (z. B. via RevenueCat-Capacitor-Plugin)
 *
 * Im Demo-Modus wird kein Kauf ausgelöst – der Tarif wird lokal gewechselt.
 */
export type BillingChannel = "web" | "appstore" | "playstore";

export function getBillingChannel(): BillingChannel {
  const p = getPlatform();
  if (p === "ios") return "appstore";
  if (p === "android") return "playstore";
  return "web";
}

const noopSubscribe = () => () => undefined;

/** Hydration-sicher: auf dem Server immer „web“, im Client der echte Kanal. */
export function useBillingChannel(): BillingChannel {
  return useSyncExternalStore(noopSubscribe, getBillingChannel, () => "web");
}

export const BILLING_COPY: Record<
  BillingChannel,
  { provider: string; via: string; manageLabel: string; manageHint: string; renewalNote: string; cancelLabel: string }
> = {
  web: {
    provider: "Zahlungsdienstleister (z. B. Stripe)",
    via: "einen zertifizierten Zahlungsdienstleister",
    manageLabel: "Zahlungsmethode verwalten",
    manageHint: "Rechnungen und Zahlungsmethode verwaltest du direkt hier.",
    renewalNote:
      "Das Abo verlängert sich monatlich und ist jederzeit zum Ende des laufenden Abrechnungsmonats kündbar – direkt in KLARFALL unter Einstellungen → Abonnement.",
    cancelLabel: "Abo kündigen",
  },
  appstore: {
    provider: "Apple-Account",
    via: "deinen Apple-Account",
    manageLabel: "In den iOS-Einstellungen verwalten",
    manageHint: "Dein Abo wird über deinen Apple-Account abgerechnet und dort verwaltet.",
    renewalNote:
      "Die Zahlung wird bei Bestätigung deinem Apple-Account belastet. Das Abo verlängert sich automatisch, sofern es nicht mindestens 24 Stunden vor Ablauf des Zeitraums gekündigt wird. Verwalten und kündigen kannst du es in den Einstellungen deines Apple-Accounts.",
    cancelLabel: "In den iOS-Einstellungen kündigen",
  },
  playstore: {
    provider: "Google-Play-Konto",
    via: "dein Google-Play-Konto",
    manageLabel: "In Google Play verwalten",
    manageHint: "Dein Abo wird über Google Play abgerechnet und dort verwaltet.",
    renewalNote:
      "Die Zahlung wird bei Bestätigung deinem Google-Play-Konto belastet. Das Abo verlängert sich automatisch, bis du es in Google Play kündigst.",
    cancelLabel: "In Google Play kündigen",
  },
};

/** Store-Abo-Verwaltung (nur nativ). Im Web übernimmt die App selbst die Verwaltung. */
export const MANAGE_SUBSCRIPTION_URL: Record<BillingChannel, string | null> = {
  web: null,
  appstore: "itms-apps://apps.apple.com/account/subscriptions",
  playstore: "https://play.google.com/store/account/subscriptions",
};

export interface PurchaseResult {
  ok: boolean;
  demo: boolean;
  /** Nutzer hat den Store-Dialog abgebrochen – kein Fehler, nur nichts tun. */
  cancelled?: boolean;
}

/** Schnittstelle für echte Käufe – im Demo-Modus ein klar gekennzeichneter No-Op. */
export async function purchasePlan(plan: PlanId): Promise<PurchaseResult> {
  void plan;
  await new Promise((r) => setTimeout(r, 900));
  return { ok: true, demo: true };
}

/** Pflicht bei App-Store-Abos: „Käufe wiederherstellen“. */
export async function restorePurchases(): Promise<{ restored: PlanId | null; demo: boolean }> {
  await new Promise((r) => setTimeout(r, 800));
  return { restored: null, demo: true };
}

/* ------------------------------------------------------------------ */
/* Ehrliche Empfehlung                                                 */
/* ------------------------------------------------------------------ */

/**
 * Kleinster Tarif, der die aktuelle Nutzung abdeckt. Bewusst ohne
 * Aufschlag: Wir empfehlen nie mehr, als tatsächlich gebraucht wird –
 * auch wenn das ein günstigerer Tarif ist als der aktuelle.
 */
export function recommendPlan(state: AppState): PlanId {
  const need = {
    activeCases: countActiveCases(state),
    analyses: state.usage.analysesUsed,
    letters: state.usage.lettersUsed,
    storage: state.usage.storageBytes,
    family: state.profile.family.length,
  };
  return (
    PLAN_ORDER.find((id) => {
      const l = PLANS[id].limits;
      return (
        (l.activeCases === null || need.activeCases <= l.activeCases) &&
        need.analyses <= l.analysesPerMonth &&
        need.letters <= l.lettersPerMonth &&
        need.storage <= l.storageBytes &&
        (need.family === 0 || l.familySeats > 0)
      );
    }) ?? "pro"
  );
}

/** Anzahl Personen inkl. Inhaber:in – „bis zu 5 Personen“ heißt: du + 4 weitere. */
export const familyInvitesAllowed = (plan: PlanId) => Math.max(0, PLANS[plan].limits.familySeats - 1);
