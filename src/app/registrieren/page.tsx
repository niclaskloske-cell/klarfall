import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Konto erstellen" };

export default function Page() {
  return <RegisterForm />;
}
