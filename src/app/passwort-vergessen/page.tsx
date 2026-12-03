import type { Metadata } from "next";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = { title: "Passwort vergessen" };

export default function Page() {
  return <ResetForm />;
}
