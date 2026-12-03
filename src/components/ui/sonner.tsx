"use client";

import { Toaster as Sonner, type ToasterProps } from "sonner";
import { useTheme } from "@/components/theme/theme-provider";

function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();
  return (
    <Sonner
      theme={resolvedTheme}
      position="bottom-right"
      offset={20}
      mobileOffset={{ bottom: 88 }}
      gap={10}
      toastOptions={{
        classNames: {
          toast:
            "!rounded-2xl !border !border-border !bg-popover !text-popover-foreground !shadow-lg !font-sans !gap-3 !px-4 !py-3.5",
          title: "!text-sm !font-medium",
          description: "!text-[13px] !text-muted-foreground",
          actionButton: "!rounded-lg !bg-primary !text-primary-foreground !font-medium",
          cancelButton: "!rounded-lg",
        },
      }}
      {...props}
    />
  );
}

export { Toaster };
