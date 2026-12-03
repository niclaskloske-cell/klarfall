import { Suspense } from "react";
import { WelcomeView } from "@/components/auth/welcome-view";
import { Splash } from "@/components/layout/auth-guard";

/** App-Start: angemeldet → Übersicht, sonst Willkommen mit Registrieren/Anmelden. */
export default function Home() {
  return (
    <Suspense fallback={<Splash />}>
      <WelcomeView />
    </Suspense>
  );
}
