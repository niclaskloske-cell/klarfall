import { SettingsLayout } from "@/components/settings/settings-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SettingsLayout>{children}</SettingsLayout>;
}
