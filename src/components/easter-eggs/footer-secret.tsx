"use client";

import { Heart } from "lucide-react";
import { useRef, useState } from "react";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { unlockBadge } from "@/lib/store/actions";

/**
 * Easter Egg #10: Der unscheinbare Punkt am Ende der Fußzeile.
 * Dreimal anklicken öffnet eine kleine Nachricht des Teams.
 */
export function FooterSecret() {
  const [open, setOpen] = useState(false);
  const clicks = useRef(0);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverAnchor asChild>
        <button
          type="button"
          aria-label="Punkt"
          onClick={() => {
            clicks.current += 1;
            if (clicks.current >= 3) {
              clicks.current = 0;
              setOpen(true);
              unlockBadge("detektiv");
            }
          }}
          className="-mx-0.5 inline-block cursor-default px-0.5 text-inherit outline-none focus-visible:rounded focus-visible:ring-2 focus-visible:ring-ring/40"
        >
          .
        </button>
      </PopoverAnchor>
      <PopoverContent side="top" className="w-80">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-soft">
            <Heart className="size-4 text-brand-strong" />
          </span>
          <div className="space-y-1.5 text-sm">
            <p className="font-semibold">Psst – vom KLARFALL-Team</p>
            <p className="text-muted-foreground">
              Du hast genau hingesehen. Genau so lesen wir Verträge für dich: bis zum letzten Punkt. Danke, dass du da bist.
            </p>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
