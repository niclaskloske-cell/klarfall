import type { Metadata } from "next";
import { AuthGuard } from "@/components/layout/auth-guard";
import { OnboardingFlow } from "@/components/onboarding/onboarding-flow";

export const metadata: Metadata = { title: "Einrichten" };

export default function Page() {
  return (
    <AuthGuard>
      <OnboardingFlow />
    </AuthGuard>
  );
}
