import * as React from "react";
import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium outline-none transition-[background-color,border-color,color,box-shadow,transform] duration-200 ease-out select-none active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:outline-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_1px_0_rgb(255_255_255/0.12)_inset,0_1px_2px_rgb(20_33_61/0.3),0_4px_12px_-4px_rgb(20_33_61/0.4)] hover:bg-primary/90",
        brand:
          "bg-brand-solid text-white shadow-[0_1px_0_rgb(255_255_255/0.2)_inset,0_4px_16px_-6px_rgb(73_107_255/0.6)] hover:bg-brand-solid/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-surface-3",
        outline:
          "border border-border bg-card text-foreground shadow-xs hover:bg-accent hover:border-border-strong",
        ghost: "text-foreground hover:bg-accent",
        soft: "bg-brand-soft text-brand-strong hover:bg-brand/15",
        destructive:
          "bg-destructive-strong text-white hover:bg-destructive-strong/90 focus-visible:ring-destructive/40",
        "destructive-ghost": "text-destructive-strong hover:bg-destructive-soft",
        link: "text-brand-strong underline-offset-4 hover:underline active:scale-100 h-auto px-0",
      },
      size: {
        default: "h-10 px-4",
        sm: "h-8 rounded-lg px-3 text-[13px]",
        lg: "h-11 px-5 text-[15px]",
        xl: "h-12 px-6 text-base rounded-2xl",
        icon: "size-11 sm:size-10",
        "icon-sm": "size-8 rounded-lg",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
