"use client";

import { ChevronsUpDown, CircleHelp, CreditCard, LogOut, Monitor, Moon, Sun, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState } from "react";
import { useTheme } from "@/components/theme/theme-provider";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { PLANS } from "@/config/plans";
import { endDemoSession } from "@/lib/session";
import { useAppState } from "@/lib/store/store";
import { cn } from "@/lib/utils";
import type { ThemePreference } from "@/types/domain";

export function UserMenu({ variant = "topbar" }: { variant?: "topbar" | "sidebar" }) {
  const state = useAppState();
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  // Menü schließen, wenn die Route per Activity versteckt wird
  useLayoutEffect(() => () => setOpen(false), []);

  if (!state) return <Skeleton className={variant === "sidebar" ? "h-12 rounded-xl" : "size-9 rounded-full"} />;
  const { profile } = state;
  const fullName = `${profile.firstName} ${profile.lastName}`.trim();

  const logout = () => {
    endDemoSession();
    router.push("/login/?abgemeldet=1");
  };

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        {variant === "sidebar" ? (
          <button
            type="button"
            className="flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <Avatar name={fullName} hue={profile.avatarHue} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{fullName}</span>
              <span className="block truncate text-xs text-muted-foreground">{profile.email}</span>
            </span>
            <ChevronsUpDown className="size-4 text-muted-foreground" />
          </button>
        ) : (
          <button
            type="button"
            aria-label="Konto-Menü öffnen"
            className="rounded-full outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40"
          >
            <Avatar name={fullName} hue={profile.avatarHue} className="size-9" />
          </button>
        )}
      </DropdownMenuTrigger>
      <DropdownMenuContent align={variant === "sidebar" ? "start" : "end"} side={variant === "sidebar" ? "top" : "bottom"} className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 py-2">
          <Avatar name={fullName} hue={profile.avatarHue} className="size-8 text-xs" />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium text-foreground">{fullName}</span>
            <span className="block truncate text-xs font-normal">Tarif {PLANS[profile.plan].name}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/einstellungen/profil/">
            <UserRound /> Profil
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/einstellungen/abonnement/">
            <CreditCard /> Abonnement
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSub>
          <DropdownMenuSubTrigger>
            <Sun className="dark:hidden" />
            <Moon className="hidden dark:block" /> Erscheinungsbild
          </DropdownMenuSubTrigger>
          <DropdownMenuSubContent>
            <DropdownMenuRadioGroup value={theme} onValueChange={(v) => setTheme(v as ThemePreference)}>
              <DropdownMenuRadioItem value="light">
                <Sun /> Hell
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="dark">
                <Moon /> Dunkel
              </DropdownMenuRadioItem>
              <DropdownMenuRadioItem value="system">
                <Monitor /> System
              </DropdownMenuRadioItem>
            </DropdownMenuRadioGroup>
          </DropdownMenuSubContent>
        </DropdownMenuSub>
        <DropdownMenuItem asChild>
          <Link href="/hilfe/">
            <CircleHelp /> Hilfe
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onSelect={logout} className={cn()}>
          <LogOut /> Abmelden
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
