"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { LegalSheetLink } from "@/components/legal/legal-sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { signUp } from "@/lib/auth";
import { fieldErrors, registerSchema, withoutKey } from "@/lib/validation";
import { AuthScreen, DemoHint, focusFirstInvalid, PasswordInput, PasswordRules, Spinner, useRedirectIfSignedIn } from "./auth-ui";

export function RegisterForm() {
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const termsId = useId();
  const rulesId = useId();
  const [values, setValues] = useState({ firstName: "", email: "", password: "", terms: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  useRedirectIfSignedIn(busy);

  const set = <K extends keyof typeof values>(key: K, value: (typeof values)[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => withoutKey(e, key));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerSchema.safeParse({ ...values, firstName: values.firstName || undefined });
    setErrors(fieldErrors(parsed));
    if (!parsed.success) return focusFirstInvalid(form.current);
    setBusy(true);
    const res = await signUp({ email: parsed.data.email, password: parsed.data.password, firstName: parsed.data.firstName });
    if (!res.ok) {
      setBusy(false);
      setErrors({ email: res.error ?? "Das hat nicht geklappt. Bitte versuche es erneut." });
      return focusFirstInvalid(form.current);
    }
    router.replace("/onboarding/");
  };

  return (
    <AuthScreen
      title="Konto erstellen"
      description="Kostenlos starten – ohne Zahlungsdaten. Upgrades sind freiwillig."
      footer={
        <>
          Schon registriert?{" "}
          <Link href="/login/" className="font-medium text-brand-strong underline-offset-4 hover:underline">
            Anmelden
          </Link>
        </>
      }
    >
      <form ref={form} onSubmit={submit} noValidate className="grid gap-5">
        <Field label="Wie dürfen wir dich nennen?" hint="Nur für die Begrüßung. Du kannst das Feld leer lassen." optional error={errors.firstName}>
          {(p) => <Input {...p} autoComplete="given-name" value={values.firstName} onChange={(e) => set("firstName", e.target.value)} className="h-12" />}
        </Field>
        <Field label="E-Mail-Adresse" error={errors.email}>
          {(p) => (
            <Input
              {...p}
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              value={values.email}
              onChange={(e) => set("email", e.target.value)}
              className="h-12"
            />
          )}
        </Field>
        <Field label="Passwort" error={errors.password}>
          {(p) => (
            <div className="grid gap-2.5">
              <PasswordInput
                {...p}
                aria-describedby={[p["aria-describedby"], rulesId].filter(Boolean).join(" ")}
                autoComplete="new-password"
                value={values.password}
                onChange={(e) => set("password", e.target.value)}
                className="h-12"
              />
              <PasswordRules value={values.password} id={rulesId} />
            </div>
          )}
        </Field>

        <div className="grid gap-1.5">
          <div className="flex items-start gap-3">
            <Checkbox
              id={termsId}
              checked={values.terms}
              onCheckedChange={(v) => set("terms", v === true)}
              aria-invalid={errors.terms ? true : undefined}
              aria-describedby={errors.terms ? `${termsId}-error` : undefined}
              className="mt-0.5 size-5"
            />
            <label htmlFor={termsId} className="text-sm leading-snug text-muted-foreground">
              Ich akzeptiere die <LegalSheetLink doc="nutzungsbedingungen">Nutzungsbedingungen</LegalSheetLink> und habe die{" "}
              <LegalSheetLink doc="datenschutz">Datenschutzerklärung</LegalSheetLink> gelesen.
            </label>
          </div>
          {errors.terms && (
            <p id={`${termsId}-error`} role="alert" className="pl-8 text-xs font-medium text-destructive-strong">
              {errors.terms}
            </p>
          )}
        </div>

        <Button type="submit" size="xl" variant="brand" disabled={busy} className="w-full">
          {busy && <Spinner />}
          Konto erstellen
        </Button>
        <DemoHint>Demo-Modus: Es wird kein echtes Konto angelegt und keine E-Mail versendet. Alles bleibt auf diesem Gerät.</DemoHint>
      </form>
    </AuthScreen>
  );
}
