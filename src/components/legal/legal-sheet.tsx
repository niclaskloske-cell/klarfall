"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useMediaQuery } from "@/lib/use-media-query";
import { DraftBanner, LegalBody } from "./legal-article";
import { LEGAL_DOCS, type LegalDocId } from "./legal-content";

/**
 * Öffnet einen Rechtstext als Sheet, ohne das Formular zu verlassen –
 * Eingaben bleiben erhalten (wichtig in der App ohne Browser-Tabs).
 */
export function LegalSheetLink({ doc, children }: { doc: LegalDocId; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const desktop = useMediaQuery("(min-width: 768px)");
  const d = LEGAL_DOCS[doc];
  return (
    <>
      <button
        type="button"
        onClick={(e) => {
          // Klick soll nicht die Checkbox im umgebenden <label> umschalten.
          e.preventDefault();
          setOpen(true);
        }}
        className="font-medium text-brand-strong underline underline-offset-2 outline-none focus-visible:rounded focus-visible:ring-[3px] focus-visible:ring-ring/40"
      >
        {children}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side={desktop ? "right" : "bottom"} className={desktop ? "w-full sm:max-w-xl" : "h-[88dvh]"}>
          <SheetHeader className="border-b border-border px-5 pb-4">
            <SheetTitle>{d.title}</SheetTitle>
            <SheetDescription>Stand: {d.updated}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-6">
            <DraftBanner className="mb-6" />
            <LegalBody doc={doc} headingLevel={3} />
          </div>
          <SheetFooter className="border-t border-border px-5 pt-4">
            <Button size="lg" onClick={() => setOpen(false)}>
              Schließen
            </Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>
    </>
  );
}
