"use client";

import { MailCheck } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SITE } from "@/config/site";
import { requestPasswordReset } from "@/lib/auth";
import { emailSchema } from "@/lib/validation";
import { AuthScreen, DemoHint, focusFirstInvalid, Spinner } from "./auth-ui";

const COOLDOWN = 30;

export function ResetForm() {
  const form = useRef<HTMLFormElement>(null);
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [sentTo, setSentTo] = useState<string>();
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const send = async (address: string) => {
    setBusy(true);
    await requestPasswordReset(address);
    setBusy(false);
    setSentTo(address);
    setCooldown(COOLDOWN);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = emailSchema.safeParse(email);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return focusFirstInvalid(form.current);
    }
    await send(parsed.data);
  };

  if (sentTo) {
    return (
      <AuthScreen title="Schau in dein Postfach" back="/login/">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="grid gap-6">
          <span className="grid size-16 place-items-center rounded-3xl bg-brand-soft">
            <MailCheck className="size-8 text-brand-strong" />
          </span>
          <p className="text-[15px] text-muted-foreground" role="status">
            Falls ein Konto zu <strong className="font-medium break-all text-foreground">{sentTo}</strong> existiert, haben wir dir einen Link zum Zurücksetzen
            geschickt. Er ist 60 Minuten gültig.
          </p>
          <DemoHint>Demo-Modus: Es wurde keine E-Mail versendet.</DemoHint>
          <div className="grid gap-2.5">
            <Button size="xl" variant="brand" asChild>
              <Link href="/login/">Zur Anmeldung</Link>
            </Button>
            <Button size="xl" variant="ghost" disabled={busy || cooldown > 0} onClick={() => send(sentTo)}>
              {busy && <Spinner />}
              {cooldown > 0 ? `Erneut senden in ${cooldown} s` : "Erneut senden"}
            </Button>
          </div>
          <p className="text-[13px] text-muted-foreground">
            Keine E-Mail da? Prüfe den Spam-Ordner oder{" "}
            <button type="button" onClick={() => setSentTo(undefined)} className="font-medium text-brand-strong underline-offset-4 hover:underline">
              eine andere Adresse
            </button>
            .
          </p>
        </motion.div>
      </AuthScreen>
    );
  }

  return (
    <AuthScreen title="Passwort vergessen?" description="Kein Problem. Wir schicken dir einen Link, mit dem du ein neues Passwort festlegst." back="/login/">
      <form ref={form} onSubmit={submit} noValidate className="grid gap-5">
        <Field label="E-Mail-Adresse" error={error}>
          {(p) => (
            <Input
              {...p}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setError(undefined);
              }}
              className="h-12"
            />
          )}
        </Field>
        <Button type="submit" size="xl" variant="brand" disabled={busy} className="w-full">
          {busy && <Spinner />}
          Link senden
        </Button>
        {!SITE.demoMode && <p className="text-xs text-muted-foreground">Aus Sicherheitsgründen sagen wir nicht, ob eine Adresse bei uns registriert ist.</p>}
      </form>
    </AuthScreen>
  );
}
