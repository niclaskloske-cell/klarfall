"use client";

import { usePathname } from "next/navigation";
import { useEffect, ViewTransition } from "react";
import { NewCaseDialog } from "@/components/cases/new-case-dialog";
import { UpgradeDialog } from "@/components/billing/upgrade-dialog";
import { syncDeadlineReminders } from "@/lib/store/actions";
import { useAppState } from "@/lib/store/store";
import { onUiEvent } from "@/lib/store/ui-events";
import { cn } from "@/lib/utils";
import { AppFooter } from "./app-footer";
import { AppSidebar } from "./app-sidebar";
import { AppTopbar } from "./app-topbar";
import { AppUiProvider, useAppUi } from "./app-ui-context";
import { AuthGuard } from "./auth-guard";
import { CommandMenu } from "./command-menu";
import { MobileNav } from "./mobile-nav";

function LimitListener() {
  const { openUpgrade } = useAppUi();
  useEffect(
    () =>
      onUiEvent((event) => {
        if (event.type === "limit") openUpgrade(event.reason);
      }),
    [openUpgrade],
  );
  return null;
}

/** Fristen-Erinnerungen beim Start und bei geändertem Vorlauf (Einstellungen → Benachrichtigungen). */
function ReminderSync() {
  const state = useAppState();
  const lead = state?.profile.preferences.deadlineReminderDays;
  useEffect(() => {
    if (lead !== undefined) syncDeadlineReminders();
  }, [lead]);
  return null;
}

export function AppShell({ children }: { children: React.ReactNode }) {
  // Der Assistent nutzt die volle Höhe mit fixiertem Eingabefeld – ohne Footer.
  const immersive = usePathname()?.startsWith("/assistent") ?? false;
  return (
    <AuthGuard>
    <AppUiProvider>
      <AppSidebar />
      <div className="flex min-h-dvh flex-col lg:pl-[264px]">
        <AppTopbar />
        <main id="inhalt" tabIndex={-1} className={cn(
            "mx-auto w-full max-w-[1240px] flex-1 px-4 pt-6 outline-none sm:px-6 sm:pt-8 lg:px-10",
            immersive ? "pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:pb-0" : "pb-28 lg:pb-12",
          )}>
          <ViewTransition default="page-fade">
            <div>{children}</div>
          </ViewTransition>
          {!immersive && <AppFooter />}
        </main>
      </div>
      <MobileNav />
      <CommandMenu />
      <NewCaseDialog />
      <UpgradeDialog />
      <LimitListener />
      <ReminderSync />
    </AppUiProvider>
    </AuthGuard>
  );
}
