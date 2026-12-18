import * as React from "react";
import { cva } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-sm border px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight transition-colors focus:outline-none",
  {
    variants: {
      variant: {
        default: "border-primary/40 bg-primary/10 text-primary",
        secondary: "border-border bg-secondary text-secondary-foreground",
        destructive: "border-destructive/40 bg-destructive/10 text-destructive",
        outline: "border-border bg-transparent text-foreground",
        success: "border-emerald-700/35 bg-emerald-500/15 text-emerald-700 dark:border-emerald-400/35 dark:text-emerald-300",
        warning: "border-amber-700/35 bg-amber-500/15 text-amber-800 dark:border-amber-400/35 dark:text-amber-300",
        info: "border-sky-700/35 bg-sky-500/15 text-sky-800 dark:border-sky-400/35 dark:text-sky-300",
      },
    },
    defaultVariants: { variant: "default" },
  }
);

function Badge({ className, variant, ...props }) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };
