"use client";

import { Lock, MailPlus, MoreHorizontal, Receipt, Send, ShieldCheck, Trash2, Users } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import Link from "next/link";
import { useState } from "react";
import { toast } from "sonner";
import { AnimatedProgress } from "@/components/motion/primitives";
import { EmptyState, PageSkeleton } from "@/components/states/states";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { PLANS } from "@/config/plans";
import { SITE } from "@/config/site";
import { familyInvitesAllowed } from "@/lib/billing";
import { formatDate } from "@/lib/format";
import { can } from "@/lib/permissions";
import { inviteFamilyMember, nextBillingDate, removeFamilyMember } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { emailSchema, withoutKey } from "@/lib/validation";
import type { FamilyMember } from "@/types/domain";
import { SettingsPage, SettingsSection } from "./settings-shell";

const RULES = [
  { icon: Lock, title: "Eigener, privater Bereich", text: "Fälle, Dokumente und Verträge sind nicht gegenseitig sichtbar." },
  { icon: Receipt, title: "Eine Abrechnung", text: "Der Pro-Tarif läuft über dein Konto. Für Eingeladene entstehen keine Kosten." },
  { icon: ShieldCheck, title: "Jederzeit beendbar", text: "Du kannst Personen entfernen, und jede Person kann selbst austreten." },
];

export function FamilySettings() {
  const state = useAppState();
  const [removing, setRemoving] = useState<FamilyMember | null>(null);
  if (!state) return <PageSkeleton rows={2} />;

  const { profile } = state;
  const active = can(profile, "family:manage");
  const invites = familyInvitesAllowed(profile.plan);
  const seatsTotal = PLANS.pro.limits.familySeats;
  const used = profile.family.length;
  const fullName = `${profile.firstName} ${profile.lastName}`.trim() || profile.email;
  const losesFamily = profile.pendingPlan && PLANS[profile.pendingPlan].limits.familySeats === 0 && used > 0;

  return (
    <SettingsPage title="Familie" description={`Teile Pro mit bis zu ${seatsTotal - 1} weiteren Personen – jede mit eigenem, privaten Bereich.`}>
      {!active && (
        <div className="surface rounded-3xl">
          <EmptyState
            icon={Users}
            title="Familienfreigabe gibt es im Pro-Tarif"
            description={`Lade bis zu ${seatsTotal - 1} Personen ein. Jede bekommt alle Pro-Funktionen in einem eigenen, privaten Bereich. Abgerechnet wird nur über dich.`}
            action={
              <Button asChild>
                <Link href="/tarife/">Tarife vergleichen</Link>
              </Button>
            }
          />
          {used > 0 && (
            <p className="border-t border-border px-5 py-4 text-sm text-muted-foreground">
              Deine bisherigen Einladungen sind pausiert und werden mit Pro wieder aktiv. Du kannst sie unten entfernen.
            </p>
          )}
        </div>
      )}

      {losesFamily && (
        <p className="rounded-2xl bg-warning-soft p-4 text-sm">
          Mit dem Wechsel zu {PLANS[profile.pendingPlan!].name} am {formatDate(nextBillingDate(state).toISOString())} endet die Familienfreigabe. Die eingeladenen
          Personen behalten ihre Daten und nutzen dann Free.
        </p>
      )}

      {(active || used > 0) && (
        <SettingsSection
          title="Mitglieder"
          description={active ? undefined : "Pausiert"}
          bare
        >
          <div className="surface overflow-hidden rounded-3xl">
            {active && (
              <div className="border-b border-border p-4 sm:p-5">
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">Belegte Plätze</span>
                  <span className="text-muted-foreground tabular-nums">
                    <span className="font-semibold text-foreground">{used + 1}</span> von {seatsTotal}
                  </span>
                </div>
                <AnimatedProgress value={(used + 1) / seatsTotal} segments={seatsTotal} label={`${used + 1} von ${seatsTotal} Plätzen belegt`} className="mt-2.5 h-2" />
              </div>
            )}
            <ul className="divide-y divide-border">
              <li className="flex items-center gap-3 px-4 py-3 sm:px-5">
                <Avatar name={fullName} hue={profile.avatarHue} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{fullName} (du)</span>
                  <span className="block truncate text-[13px] text-muted-foreground">{profile.email}</span>
                </span>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium text-muted-foreground ring-1 ring-border ring-inset">Inhaber:in</span>
              </li>
              <AnimatePresence initial={false}>
                {profile.family.map((m) => (
                  <motion.li
                    key={m.id}
                    layout
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex items-center gap-3 px-4 py-3 sm:px-5">
                      <Avatar name={m.name} hue={(m.email.length * 37) % 360} />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{m.name}</span>
                        <span className="block truncate text-[13px] text-muted-foreground">{m.email}</span>
                      </span>
                      <span className="hidden rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-medium text-brand-strong sm:inline">
                        {!active ? "Pausiert" : m.status === "eingeladen" ? "Eingeladen" : "Aktiv"}
                      </span>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon-sm" aria-label={`Optionen für ${m.name}`}>
                            <MoreHorizontal />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          {active && m.status === "eingeladen" && (
                            <DropdownMenuItem
                              onSelect={() =>
                                toast.success(`Einladung erneut an ${m.email} gesendet`, {
                                  description: SITE.demoMode ? "Demo-Modus: Es wurde keine E-Mail versendet." : undefined,
                                })
                              }
                            >
                              <Send /> Einladung erneut senden
                            </DropdownMenuItem>
                          )}
                          <DropdownMenuItem variant="destructive" onSelect={() => setRemoving(m)}>
                            <Trash2 /> Entfernen
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </div>
        </SettingsSection>
      )}

      {active && (used < invites ? <InviteForm ownEmail={profile.email} taken={profile.family.map((m) => m.email.toLowerCase())} /> : (
        <p className="rounded-2xl bg-surface-2 p-4 text-sm text-muted-foreground">Alle Plätze sind vergeben. Entferne eine Person, um jemand Neues einzuladen.</p>
      ))}

      <SettingsSection title="So funktioniert’s" bare>
        <ul className="grid gap-3 sm:grid-cols-3">
          {RULES.map((r) => (
            <li key={r.title} className="surface flex gap-3.5 rounded-3xl p-4 sm:block">
              <r.icon className="mt-0.5 size-5 shrink-0 text-brand-strong" />
              <div className="sm:mt-3">
                <p className="text-sm font-semibold">{r.title}</p>
                <p className="mt-0.5 text-[13px] text-muted-foreground">{r.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </SettingsSection>

      <AlertDialog open={!!removing} onOpenChange={(o) => !o && setRemoving(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{removing?.name} entfernen?</AlertDialogTitle>
            <AlertDialogDescription>
              {removing?.status === "eingeladen"
                ? "Die Einladung wird zurückgezogen. Du kannst die Person später erneut einladen."
                : "Die Person verliert den Zugang zu Pro. Ihre eigenen Daten bleiben in ihrem Konto erhalten – du siehst sie zu keinem Zeitpunkt."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (!removing) return;
                removeFamilyMember(removing.id);
                toast(`${removing.name} entfernt`);
                setRemoving(null);
              }}
            >
              Entfernen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SettingsPage>
  );
}

function InviteForm({ ownEmail, taken }: { ownEmail: string; taken: string[] }) {
  const [values, setValues] = useState({ name: "", email: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((prev) => withoutKey(prev, key));
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!values.name.trim()) next.name = "Wie heißt die Person? Der Name hilft dir beim Wiedererkennen.";
    const email = emailSchema.safeParse(values.email);
    if (!email.success) next.email = email.error.issues[0].message;
    else if (email.data.toLowerCase() === ownEmail.toLowerCase()) next.email = "Das ist deine eigene Adresse.";
    else if (taken.includes(email.data.toLowerCase())) next.email = "Diese Person ist bereits eingeladen.";
    setErrors(next);
    if (Object.keys(next).length) return;
    inviteFamilyMember(values.name.trim(), email.data!);
    toast.success(`Einladung an ${values.name.trim()} gesendet`, {
      description: SITE.demoMode ? "Demo-Modus: Es wurde keine E-Mail versendet." : "Die Einladung ist 14 Tage gültig.",
    });
    setValues({ name: "", email: "" });
  };

  return (
    <SettingsSection title="Person einladen" description="Wir schicken eine Einladung per E-Mail. Erst mit der Annahme entsteht ein Konto." bare>
      <form onSubmit={submit} noValidate className="surface grid gap-4 rounded-3xl p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)_auto] sm:items-start sm:p-5">
        <Field label="Name" error={errors.name}>
          {(p) => <Input {...p} value={values.name} onChange={(e) => set("name", e.target.value)} autoComplete="off" placeholder="z. B. Sam" />}
        </Field>
        <Field label="E-Mail-Adresse" error={errors.email}>
          {(p) => (
            <Input {...p} type="email" inputMode="email" value={values.email} onChange={(e) => set("email", e.target.value)} autoComplete="off" placeholder="sam@beispiel.de" />
          )}
        </Field>
        <Button type="submit" className="sm:mt-[26px]">
          <MailPlus /> Einladen
        </Button>
      </form>
    </SettingsSection>
  );
}
