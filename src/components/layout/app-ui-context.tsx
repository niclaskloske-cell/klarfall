"use client";

import { createContext, useCallback, useContext, useMemo, useState } from "react";
import type { NewCaseInput } from "@/lib/store/actions";

export type NewCasePrefill = Partial<NewCaseInput>;

interface AppUiContextValue {
  newCase: { open: boolean; prefill?: NewCasePrefill };
  openNewCase: (prefill?: NewCasePrefill) => void;
  closeNewCase: () => void;
  commandOpen: boolean;
  setCommandOpen: (open: boolean) => void;
  upgrade: { open: boolean; reason?: string };
  openUpgrade: (reason?: string) => void;
  closeUpgrade: () => void;
}

const AppUiContext = createContext<AppUiContextValue | null>(null);

export function AppUiProvider({ children }: { children: React.ReactNode }) {
  const [newCase, setNewCase] = useState<AppUiContextValue["newCase"]>({ open: false });
  const [commandOpen, setCommandOpen] = useState(false);
  const [upgrade, setUpgrade] = useState<AppUiContextValue["upgrade"]>({ open: false });

  const openNewCase = useCallback((prefill?: NewCasePrefill) => setNewCase({ open: true, prefill }), []);
  const closeNewCase = useCallback(() => setNewCase((s) => ({ ...s, open: false })), []);
  const openUpgrade = useCallback((reason?: string) => setUpgrade({ open: true, reason }), []);
  const closeUpgrade = useCallback(() => setUpgrade((s) => ({ ...s, open: false })), []);

  const value = useMemo(
    () => ({ newCase, openNewCase, closeNewCase, commandOpen, setCommandOpen, upgrade, openUpgrade, closeUpgrade }),
    [newCase, openNewCase, closeNewCase, commandOpen, upgrade, openUpgrade, closeUpgrade],
  );
  return <AppUiContext.Provider value={value}>{children}</AppUiContext.Provider>;
}

export function useAppUi() {
  const ctx = useContext(AppUiContext);
  if (!ctx) throw new Error("useAppUi muss innerhalb von <AppUiProvider> verwendet werden.");
  return ctx;
}
