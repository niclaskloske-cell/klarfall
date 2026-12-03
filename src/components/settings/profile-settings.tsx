"use client";

import { Check, KeyRound, Lock, LogOut, MonitorSmartphone } from "lucide-react";
import { motion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageSkeleton } from "@/components/states/states";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { BADGES } from "@/config/badges";
import { SITE } from "@/config/site";
import { signOut, updateEmail, updatePassword } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { updateProfile } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import { emailSchema, passwordSchema, passwordStrength, withoutKey } from "@/lib/validation";
import type { BadgeId, UserProfile } from "@/types/domain";
import { SettingRow, SettingsPage, SettingsSection } from "./settings-shell";

const HUES = [
  { hue: 228, label: "Blau" },
  { hue: 196, label: "Cyan" },
  { hue: 258, label: "Indigo" },
  { hue: 162, label: "Smaragd" },
  { hue: 32, label: "Bernstein" },
  { hue: 352, label: "Koralle" },
];

export function ProfileSettings() {
  const state = useAppState();
  const router = useRouter();
  const [pwOpen, setPwOpen] = useState(false);

  // Sprungmarke #abzeichen erst nach dem Laden ansteuern
  const ready = !!state;
  useEffect(() => {
    if (ready && window.location.hash === "#abzeichen") {
      document.getElementById("abzeichen")?.scrollIntoView({ block: "start" });
    }
  }, [ready]);

  if (!state) return <PageSkeleton rows={2} />;
  const { profile } = state;

  return (
    <SettingsPage title="Profil" description="Nur, was für KLARFALL nötig ist – mehr fragen wir nicht ab.">
      <ProfileForm key={`${profile.firstName}|${profile.lastName}|${profile.email}`} profile={profile} />

      <SettingsSection title="Sicherheit">
        <SettingRow
          title="Passwort"
          description="Mindestens 10 Zeichen mit Groß- und Kleinbuchstaben sowie einer Ziffer."
          control={
            <Button variant="outline" size="sm" onClick={() => setPwOpen(true)}>
              <KeyRound /> Ändern
            </Button>
          }
        />
        <SettingRow
          title={
            <span className="inline-flex items-center gap-2">
              <MonitorSmartphone className="size-4 text-muted-foreground" /> Dieses Gerät
            </span>
          }
          description="Aktuelle Sitzung · angemeldet"
          control={
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await signOut();
                router.push("/login/?abgemeldet=1");
              }}
            >
              <LogOut /> Abmelden
            </Button>
          }
        />
      </SettingsSection>

      <Badges earned={state.badges} />

      <PasswordDialog open={pwOpen} onOpenChange={setPwOpen} />
    </SettingsPage>
  );
}

function ProfileForm({ profile }: { profile: UserProfile }) {
  const [values, setValues] = useState({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const dirty = values.firstName !== profile.firstName || values.lastName !== profile.lastName || values.email !== profile.email;
  const fullName = `${values.firstName} ${values.lastName}`.trim();

  const set = (key: keyof typeof values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((prev) => withoutKey(prev, key));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = emailSchema.safeParse(values.email);
    const next: Record<string, string> = {};
    if (!email.success) next.email = email.error.issues[0].message;
    if (values.firstName.length > 60) next.firstName = "Bitte höchstens 60 Zeichen.";
    if (values.lastName.length > 60) next.lastName = "Bitte höchstens 60 Zeichen.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setSaving(true);
    const emailChanged = email.data !== profile.email;
    if (emailChanged) await updateEmail(email.data!);
    updateProfile({ firstName: values.firstName.trim(), lastName: values.lastName.trim(), email: email.data! });
    setSaving(false);
    toast.success("Profil gespeichert", {
      description: emailChanged
        ? SITE.demoMode
          ? "Demo-Modus: Die neue Adresse gilt sofort. Produktiv bestätigst du sie per Link."
          : "Wir haben dir einen Bestätigungslink an die neue Adresse gesendet."
        : undefined,
    });
  };

  return (
    <SettingsSection title="Persönliche Angaben" bare>
      <form onSubmit={submit} noValidate className="surface rounded-3xl">
        <div className="flex flex-col gap-4 border-b border-border p-4 sm:flex-row sm:items-center sm:p-5">
          <Avatar name={fullName || values.email} hue={profile.avatarHue} className="size-16 text-xl ring-4" />
          <fieldset className="min-w-0">
            <legend className="text-sm font-medium">Farbe deines Avatars</legend>
            <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Avatarfarbe">
              {HUES.map(({ hue, label }) => {
                const active = profile.avatarHue === hue;
                return (
                  <button
                    key={hue}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    aria-label={label}
                    onClick={() => updateProfile({ avatarHue: hue })}
                    className={cn(
                      "grid size-9 place-items-center rounded-full outline-none ring-offset-2 ring-offset-card transition-transform hover:scale-105 focus-visible:ring-[3px] focus-visible:ring-ring/60",
                      active && "ring-2 ring-foreground/70",
                    )}
                    style={{ backgroundImage: `linear-gradient(140deg, hsl(${hue - 30} 95% 62%), hsl(${hue} 90% 58%) 55%, hsl(${hue + 22} 85% 52%))` }}
                  >
                    {active && <Check className="size-4 text-white" strokeWidth={3} />}
                  </button>
                );
              })}
            </div>
          </fieldset>
        </div>

        <div className="grid gap-4 p-4 sm:grid-cols-2 sm:p-5">
          <Field label="Vorname" optional error={errors.firstName}>
            {(p) => <Input {...p} value={values.firstName} onChange={(e) => set("firstName", e.target.value)} autoComplete="given-name" />}
          </Field>
          <Field label="Nachname" optional error={errors.lastName}>
            {(p) => <Input {...p} value={values.lastName} onChange={(e) => set("lastName", e.target.value)} autoComplete="family-name" />}
          </Field>
          <p className="-mt-1 text-xs text-muted-foreground sm:col-span-2">
            Erscheint in der Begrüßung und als Absender deiner Schreiben. Leer gelassen, setzen wir in Schreiben einen Platzhalter ein.
          </p>
          <Field
            label="E-Mail-Adresse"
            hint="Für die Anmeldung und Fristen-Erinnerungen. Wir geben sie nicht weiter."
            error={errors.email}
            className="sm:col-span-2"
          >
            {(p) => <Input {...p} type="email" inputMode="email" value={values.email} onChange={(e) => set("email", e.target.value)} autoComplete="email" />}
          </Field>
        </div>

        <div className="flex flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end sm:p-5">
          <Button
            type="button"
            variant="ghost"
            disabled={!dirty || saving}
            onClick={() => {
              setValues({ firstName: profile.firstName, lastName: profile.lastName, email: profile.email });
              setErrors({});
            }}
          >
            Verwerfen
          </Button>
          <Button type="submit" disabled={!dirty || saving}>
            {saving ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : <Check />}
            Änderungen speichern
          </Button>
        </div>
      </form>
    </SettingsSection>
  );
}

function Badges({ earned }: { earned: Partial<Record<BadgeId, string>> }) {
  const ids = Object.keys(BADGES) as BadgeId[];
  const count = ids.filter((id) => earned[id]).length;
  return (
    <SettingsSection
      id="abzeichen"
      title="Abzeichen"
      description={`${count} von ${ids.length} entdeckt. Manche finden sich beim Arbeiten, andere nur mit Neugier.`}
      bare
    >
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ids.map((id, i) => {
          const badge = BADGES[id];
          const at = earned[id];
          return (
            <motion.li
              key={id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              className={cn(
                "flex min-w-0 flex-col gap-3 rounded-3xl p-4",
                at ? "surface" : "border border-dashed border-border-strong bg-transparent",
              )}
            >
              <span
                className={cn(
                  "grid size-11 place-items-center rounded-2xl",
                  at ? "bg-gradient-brand text-white shadow-glow" : "bg-surface-2 text-muted-foreground",
                )}
              >
                {at ? <badge.icon className="size-5" /> : <Lock className="size-4" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">{at ? badge.title : "Noch verborgen"}</span>
                <span className="mt-0.5 block text-[13px] text-muted-foreground">{at ? badge.description : badge.hint}</span>
                {at && <span className="mt-1.5 block text-[11px] text-muted-foreground">Erhalten am {formatDate(at)}</span>}
              </span>
            </motion.li>
          );
        })}
      </ul>
    </SettingsSection>
  );
}

function PasswordDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">{open && <PasswordForm onDone={() => onOpenChange(false)} />}</DialogContent>
    </Dialog>
  );
}

function PasswordForm({ onDone }: { onDone: () => void }) {
  const [v, setV] = useState({ current: "", next: "", confirm: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const strength = passwordStrength(v.next);
  const set = (key: keyof typeof v, value: string) => {
    setV((s) => ({ ...s, [key]: value }));
    setErrors((prev) => withoutKey(prev, key));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (!v.current) next.current = "Bitte gib dein aktuelles Passwort ein.";
    const pw = passwordSchema.safeParse(v.next);
    if (!pw.success) next.next = pw.error.issues[0].message;
    else if (v.next === v.current) next.next = "Das neue Passwort muss sich vom aktuellen unterscheiden.";
    if (v.confirm !== v.next) next.confirm = "Die Passwörter stimmen nicht überein.";
    setErrors(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    const res = await updatePassword(v.current, v.next);
    setBusy(false);
    if (!res.ok) {
      setErrors({ current: res.error ?? "Das hat nicht geklappt. Bitte versuche es erneut." });
      return;
    }
    toast.success("Passwort geändert", { description: res.demo ? "Demo-Modus: Es wurde kein Passwort gespeichert." : undefined });
    onDone();
  };

  return (
    <form onSubmit={submit} noValidate className="grid gap-5">
      <DialogHeader>
        <DialogTitle>Passwort ändern</DialogTitle>
        <DialogDescription>Danach bleibst du auf diesem Gerät angemeldet. Andere Sitzungen werden abgemeldet.</DialogDescription>
      </DialogHeader>
      <Field label="Aktuelles Passwort" error={errors.current}>
        {(p) => <Input {...p} type="password" autoComplete="current-password" value={v.current} onChange={(e) => set("current", e.target.value)} autoFocus />}
      </Field>
      <Field label="Neues Passwort" hint="Mindestens 10 Zeichen, Groß- und Kleinbuchstaben sowie eine Ziffer." error={errors.next}>
        {(p) => (
          <div className="grid gap-2">
            <Input {...p} type="password" autoComplete="new-password" value={v.next} onChange={(e) => set("next", e.target.value)} />
            {v.next && (
              <div className="flex items-center gap-2" aria-live="polite">
                <div className="grid flex-1 grid-cols-4 gap-1" aria-hidden>
                  {[0, 1, 2, 3].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1 rounded-full",
                        i < strength ? (strength <= 1 ? "bg-destructive" : strength === 2 ? "bg-warning" : "bg-success") : "bg-surface-3",
                      )}
                    />
                  ))}
                </div>
                <span className="w-16 text-right text-[11px] text-muted-foreground">{["Sehr schwach", "Schwach", "Okay", "Gut", "Stark"][strength]}</span>
              </div>
            )}
          </div>
        )}
      </Field>
      <Field label="Neues Passwort wiederholen" error={errors.confirm}>
        {(p) => <Input {...p} type="password" autoComplete="new-password" value={v.confirm} onChange={(e) => set("confirm", e.target.value)} />}
      </Field>
      <DialogFooter>
        <Button type="button" variant="ghost" onClick={onDone}>
          Abbrechen
        </Button>
        <Button type="submit" disabled={busy}>
          {busy && <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" />}
          Passwort ändern
        </Button>
      </DialogFooter>
    </form>
  );
}
