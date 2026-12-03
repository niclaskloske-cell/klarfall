"use client";

import { useAppUi } from "@/components/layout/app-ui-context";
import { PlanChangeDialog } from "./plan-change-dialog";

/** Globaler Upgrade-Dialog – öffnet sich, wenn eine Aktion an ein Tariflimit stößt. */
export function UpgradeDialog() {
  const { upgrade, closeUpgrade } = useAppUi();
  return <PlanChangeDialog open={upgrade.open} onOpenChange={(o) => !o && closeUpgrade()} reason={upgrade.reason} />;
}
