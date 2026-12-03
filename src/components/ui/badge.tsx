import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset [&>svg]:size-3",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground ring-transparent",
        brand: "bg-brand-soft text-brand-strong ring-brand/20",
        secondary: "bg-secondary text-secondary-foreground ring-border",
        outline: "text-muted-foreground ring-border",
        success: "bg-success-soft text-success-strong ring-success/25",
        warning: "bg-warning-soft text-warning-strong ring-warning/25",
        destructive: "bg-destructive-soft text-destructive-strong ring-destructive/25",
      },
    },
    defaultVariants: { variant: "secondary" },
  },
);

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
