import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const cardVariants = cva("rounded-xl border p-6 transition-all duration-300", {
  variants: {
    variant: {
      default: "border-white/10 bg-card/80 shadow-card",
      elevated: "border-white/[0.12] bg-surface-1/90 shadow-glow",
      glass: "glass-panel border-white/15 bg-white/[0.05]",
      spotlight: "border-gradient border-transparent bg-surface-1/85 shadow-float",
    },
    interactive: {
      true: "hover:-translate-y-0.5 hover:shadow-float",
      false: "",
    },
  },
  defaultVariants: {
    variant: "default",
    interactive: false,
  },
});

export interface CardProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof cardVariants> {}

export function Card({ className, variant, interactive, ...props }: CardProps): React.JSX.Element {
  return <div className={cn(cardVariants({ variant, interactive }), className)} {...props} />;
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.JSX.Element {
  return <div className={cn("mb-5 space-y-2", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>): React.JSX.Element {
  return <h3 className={cn("text-title-sm uppercase text-white", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>): React.JSX.Element {
  return <p className={cn("text-body-sm text-white/62", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>): React.JSX.Element {
  return <div className={cn("text-body-sm text-white/74", className)} {...props} />;
}
