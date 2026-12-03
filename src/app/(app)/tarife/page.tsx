import type { Metadata } from "next";
import { PricingView } from "@/components/billing/pricing-view";

export const metadata: Metadata = { title: "Tarife" };

export default function PlansPage() {
  return <PricingView />;
}
