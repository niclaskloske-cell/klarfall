"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { SITE } from "@/config/site";
import { safeRedirect, signIn, signInDemo } from "@/lib/auth";
import { fieldErrors, loginSchema, withoutKey } from "@/lib/validation";
import { AuthScreen, DemoHint, focusFirstInvalid, Notice, PasswordInput, Spinner, useRedirectIfSignedIn } from "./auth-ui";

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeRedirect(params.get("weiter"));
  const signedOut = params.get("abgemeldet") === "1";
  const form = useRef<HTMLFormElement>(null);
  const [values, setValues] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"login" | "demo" | null>(null);
  useRedirectIfSignedIn(busy !== null, next);

  const set = (key: keyof typeof values, value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => withoutKey(e, key));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = loginSchema.safeParse(values);
    const errs = fieldErrors(parsed);
    setErrors(errs);
    if (!parsed.success) return focusFirstInvalid(form.current);
    setBusy("login");
    const res = await signIn(parsed.data.email, parsed.data.password);
    if (!res.ok) {
      setBusy(null);
      // Bewusst unspezifisch: verrät nicht, ob die Adresse registriert ist.
      setErrors({ password: res.error ?? "E-Mail-Adresse oder Passwort stimmen nicht." });
      return focusFirstInvalid(form.current);
    }
    router.replace(next);
  };

  const tryDemo = async () => {
    setBusy("demo");
    await signInDemo();
    router.replace(next);
  };

  return (
    <AuthScreen
      title="Willkommen zurück"
      description="Melde dich an, um deine Fälle, Verträge und Fristen zu sehen."
      footer={
        <>
          Neu bei KLARFALL?{" "}
          <Link href="/registrieren/" className="font-medium text-brand-strong underline-offset-4 hover:underline">
            Konto erstellen
          </Link>
        </>
      }
    >
      {signedOut && <Notice className="mb-6">Du hast dich abgemeldet. Bis bald!</Notice>}
      <form ref={form} onSubmit={submit} noValidate className="grid gap-5">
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
        <div className="grid gap-2">
          <Field label="Passwort" error={errors.password}>
            {(p) => <PasswordInput {...p} autoComplete="current-password" value={values.password} onChange={(e) => set("password", e.target.value)} className="h-12" />}
          </Field>
          <Link
            href="/passwort-vergessen/"
            className="-my-1 justify-self-end rounded-md py-1 text-[13px] font-medium text-brand-strong underline-offset-4 outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            Passwort vergessen?
          </Link>
        </div>
        <Button type="submit" size="xl" variant="brand" disabled={busy !== null} className="mt-1 w-full">
          {busy === "login" && <Spinner />}
          Anmelden
        </Button>
        <DemoHint>Demo-Modus: Jede E-Mail-Adresse und jedes Passwort funktioniert. Alle Daten bleiben auf diesem Gerät.</DemoHint>
      </form>

      {SITE.demoMode && (
        <>
          <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground" aria-hidden>
            <span className="h-px flex-1 bg-border" /> oder <span className="h-px flex-1 bg-border" />
          </div>
          <Button type="button" variant="outline" size="xl" className="w-full" onClick={tryDemo} disabled={busy !== null}>
            {busy === "demo" && <Spinner />}
            Ohne Konto ausprobieren
          </Button>
        </>
      )}
    </AuthScreen>
  );
}
