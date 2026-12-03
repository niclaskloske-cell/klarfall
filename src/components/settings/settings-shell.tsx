"use client";

import { ChevronLeft, ChevronRight, type LucideIcon } from "lucide-react";
import { motion } from "motion/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useId } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { Switch } from "@/components/ui/switch";
import { SETTINGS_NAV } from "@/config/settings-nav";
import { cn } from "@/lib/utils";

const norm = (p: string) => (p.endsWith("/") ? p : `${p}/`);

/** Desktop: Unternavigation links. Mobil: Übersichtsliste auf /einstellungen + Zurück-Link auf Unterseiten. */
export function SettingsLayout({ children }: { children: React.ReactNode }) {
  const pathname = norm(usePathname() ?? "/");
  return (
    <div className="lg:grid lg:grid-cols-[208px_minmax(0,1fr)] lg:gap-10 xl:gap-14">
      <nav aria-label="Einstellungen" className="hidden lg:block">
        <div className="sticky top-24">
          <p className="mb-2 px-3 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Einstellungen</p>
          <ul className="space-y-0.5">
            {SETTINGS_NAV.map((item) => {
              const active = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex h-9 items-center gap-2.5 rounded-xl px-3 text-sm outline-none transition-colors focus-visible:ring-[3px] focus-visible:ring-ring/40",
                      active ? "font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="settings-active"
                        className="absolute inset-0 rounded-xl bg-card shadow-sm ring-1 ring-border"
                        transition={{ type: "spring", stiffness: 500, damping: 40 }}
                      />
                    )}
                    <item.icon className={cn("relative size-4", active && "text-brand-strong")} />
                    <span className="relative">{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function SettingsPage({
  title,
  description,
  actions,
  root,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  root?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="max-w-3xl">
      {!root && (
        <Link
          href="/einstellungen/"
          className="-ml-1.5 mb-2 inline-flex min-h-11 items-center gap-0.5 rounded-lg pr-2 text-sm font-medium text-brand-strong outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 lg:hidden"
        >
          <ChevronLeft className="size-4" /> Einstellungen
        </Link>
      )}
      <PageHeader title={title} description={description} actions={actions} className="mb-6 sm:mb-8" />
      <div className="space-y-8">{children}</div>
    </div>
  );
}

export function SettingsSection({
  title,
  description,
  footer,
  id,
  bare,
  className,
  children,
}: {
  title: string;
  description?: React.ReactNode;
  footer?: React.ReactNode;
  id?: string;
  /** Ohne Kartenrahmen (für eigene Layouts) */
  bare?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const headingId = useId();
  return (
    <section aria-labelledby={headingId} id={id} className={cn("scroll-mt-24", className)}>
      <div className="mb-2.5 px-1">
        <h2 id={headingId} className="text-[15px] font-semibold tracking-tight">
          {title}
        </h2>
        {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {bare ? children : <div className="surface divide-y divide-border overflow-hidden rounded-3xl">{children}</div>}
      {footer && <div className="mt-2 px-1 text-xs text-muted-foreground">{footer}</div>}
    </section>
  );
}

export function SettingRow({
  title,
  description,
  control,
  htmlFor,
  descriptionId,
  className,
  children,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  control?: React.ReactNode;
  htmlFor?: string;
  descriptionId?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className={cn("px-4 py-3.5 sm:px-5 sm:py-4", className)}>
      <div className="flex items-center gap-4">
        <div className="min-w-0 flex-1">
          {htmlFor ? (
            <label htmlFor={htmlFor} className="cursor-pointer text-sm font-medium">
              {title}
            </label>
          ) : (
            <p className="text-sm font-medium">{title}</p>
          )}
          {description && (
            <div id={descriptionId} className="mt-0.5 text-[13px] text-muted-foreground">
              {description}
            </div>
          )}
        </div>
        {control && <div className="shrink-0">{control}</div>}
      </div>
      {children}
    </div>
  );
}

export function SwitchRow({
  title,
  description,
  checked,
  onCheckedChange,
  disabled,
}: {
  title: string;
  description?: React.ReactNode;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <SettingRow
      title={title}
      description={description}
      htmlFor={id}
      descriptionId={description ? `${id}-d` : undefined}
      control={
        <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} disabled={disabled} aria-describedby={description ? `${id}-d` : undefined} />
      }
    />
  );
}

export function LinkRow({
  href,
  icon: Icon,
  title,
  description,
  trailing,
  external,
}: {
  href: string;
  icon: LucideIcon;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
  external?: boolean;
}) {
  return (
    <Link
      href={href}
      target={external ? "_blank" : undefined}
      className="flex items-center gap-3.5 px-4 py-3 outline-none transition-colors hover:bg-surface-2/60 focus-visible:bg-surface-2/60 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-inset sm:px-5"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-surface-2 ring-1 ring-border ring-inset">
        <Icon className="size-[18px] text-foreground/75" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium">{title}</span>
        {description && <span className="block truncate text-[13px] text-muted-foreground">{description}</span>}
      </span>
      {trailing}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
    </Link>
  );
}

/** Schlichte Wertzeile (Begriff → Wert) für Infos ohne Bedienelement. */
export function ValueRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 text-sm sm:px-5">
      <span className="text-muted-foreground">{label}</span>
      <span className="min-w-0 truncate text-right font-medium">{value}</span>
    </div>
  );
}
