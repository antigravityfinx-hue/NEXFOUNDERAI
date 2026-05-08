import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-[0_0_0_1px_rgba(191,157,74,0.25)] hover:bg-primary/90 hover:shadow-glow",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80 hover:shadow-card",
        ghost: "border border-transparent text-white/80 hover:border-white/15 hover:bg-white/10 hover:text-white",
        outline:
          "border border-white/20 bg-transparent text-white/90 shadow-inner-glass hover:border-white/30 hover:bg-white/[0.06]",
        glass:
          "glass-panel border-white/20 text-white/95 shadow-card hover:bg-white/[0.09] hover:shadow-float",
        luxe:
          "bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-neutral-900 font-semibold shadow-[0_0_20px_rgba(251,191,36,0.30)] hover:shadow-[0_0_28px_rgba(251,191,36,0.50)] hover:brightness-105 active:brightness-95",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        xl: "h-12 rounded-lg px-10 text-[0.95rem]",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => {
    return <button className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
