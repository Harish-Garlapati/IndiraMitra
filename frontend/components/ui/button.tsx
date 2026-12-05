import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.99]',
  {
    variants: {
      variant: {
        default: 'bg-brand-700 text-white hover:bg-brand-600 shadow-xs',
        navy: 'bg-ink-primary text-white hover:bg-slate-800 shadow-xs',
        success: 'bg-teal-700 text-white hover:bg-teal-600 shadow-xs',
        secondary: 'bg-surface-muted text-ink-primary hover:bg-slate-200/80 border border-line',
        outline: 'border border-line-strong bg-surface text-ink-primary hover:bg-surface-subtle',
        ghost: 'text-ink-secondary hover:bg-surface-muted hover:text-ink-primary',
        destructive: 'bg-rose-700 text-white hover:bg-rose-600 shadow-xs',
      },
      size: {
        sm: 'min-h-[44px] px-3.5 text-[12.5px] font-semibold',
        default: 'min-h-[44px] px-4 py-2 text-[13.5px] font-semibold',
        lg: 'min-h-[50px] px-5 text-[15px] font-bold',
        icon: 'h-11 w-11 p-0',
        'icon-sm': 'h-10 w-10 p-0',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, loading = false, disabled, children, ...props }, ref) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin shrink-0" aria-hidden="true" />}
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
