"use client";

import { ArrowRight, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAppUi } from "@/components/layout/app-ui-context";
import { FadeIn } from "@/components/motion/primitives";
import { formatWeekday, greetingFor } from "@/lib/format";
import { useAppState } from "@/lib/store/store";
import { HeroPrompt } from "./hero-prompt";
import {
  ActiveCases,
  ActivityFeed,
  DashboardSkeleton,
  DocumentsOverview,
  KpiStrip,
  UpcomingDeadlines,
  UsageCard,
} from "./widgets";

/** Easter Egg: Am 18. August (Verkündung des BGB, 1896) gratulieren wir dezent. */
function specialGreeting(now: Date) {
  if (now.getMonth() === 7 && now.getDate() === 18) return "Alles Gute, BGB! Seit 1896 im Dienst.";
  return null;
}

export function DashboardView() {
  const state = useAppState();
  const { openNewCase } = useAppUi();
  if (!state) return <DashboardSkeleton />;

  const now = new Date();
  const special = specialGreeting(now);

  return (
    <div className="space-y-5 sm:space-y-6">
      <FadeIn className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground" title={special ?? undefined}>
          {formatWeekday(now)}
          {special && <span className="ml-2 text-brand-strong">· {special}</span>}
        </p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-[28px]">
          {greetingFor(now)}
          {state.profile.firstName.trim() ? `, ${state.profile.firstName.trim()}` : ""}
        </h1>
      </FadeIn>

      {!state.profile.onboarding.completed && (
        <FadeIn delay={0.05}>
          <Link
            href="/onboarding/"
            className="group flex items-center gap-3 rounded-2xl border border-brand/25 bg-brand-soft/60 p-3.5 text-sm transition-colors hover:border-brand/45"
          >
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card shadow-sm">
              <Sparkles className="size-4 text-brand-strong" />
            </span>
            <span className="flex-1">
              <span className="block font-medium">Richte KLARFALL in einer Minute ein</span>
              <span className="block text-muted-foreground">Wähle deine Themen – wir passen Erinnerungen und Vorschläge an.</span>
            </span>
            <ArrowRight className="size-4 text-brand-strong transition-transform group-hover:translate-x-0.5" />
          </Link>
        </FadeIn>
      )}

      <HeroPrompt />
      <KpiStrip state={state} />

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-3">
        {/* Mobil zuerst die Fristen – sie sind am dringendsten */}
        <div className="min-w-0 lg:order-2">
          <UpcomingDeadlines state={state} />
        </div>
        <div className="min-w-0 lg:order-1 lg:col-span-2">
          <ActiveCases state={state} onNewCase={() => openNewCase()} />
        </div>
      </div>

      <div className="grid gap-5 sm:gap-6 md:grid-cols-2 lg:grid-cols-3">
        <ActivityFeed state={state} />
        <DocumentsOverview state={state} />
        <div className="min-w-0 md:col-span-2 lg:col-span-1">
          <UsageCard state={state} />
        </div>
      </div>
    </div>
  );
}
