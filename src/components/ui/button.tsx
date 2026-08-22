import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold tracking-wide transition-all duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-devil-red disabled:pointer-events-none disabled:opacity-50 cursor-pointer active:scale-95",
  {
    variants: {
      variant: {
        default:
          "bg-devil-red text-white border border-transparent shadow-[0_4px_0_0_#b3303d] hover:bg-red-500 hover:shadow-[0_2px_0_0_#b3303d] hover:translate-y-[2px] active:shadow-none active:translate-y-[4px]",
        secondary:
          "bg-devil-card text-devil-light border border-devil-border hover:bg-devil-slate hover:text-white",
        outline:
          "bg-transparent text-devil-light border border-devil-border hover:bg-devil-card hover:border-devil-red hover:text-devil-red",
        ghost:
          "bg-transparent text-devil-muted hover:bg-devil-card hover:text-devil-light",
        neon:
          "bg-transparent text-devil-green border border-devil-green hover:bg-devil-green/10 shadow-[0_0_8px_rgba(46,213,115,0.2)] hover:shadow-[0_0_15px_rgba(46,213,115,0.4)]",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 rounded px-3 text-xs",
        lg: "h-12 rounded-md px-8 text-base",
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
    return (
      <button
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = "Button";

export { Button, buttonVariants };
