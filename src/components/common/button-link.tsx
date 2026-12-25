import type { ComponentProps } from 'react';
import Link from 'next/link';
import { cn } from '@/lib/utils';

type ButtonLinkVariant = 'default' | 'outline';

interface ButtonLinkProps extends ComponentProps<typeof Link> {
  variant?: ButtonLinkVariant;
}

const LOOK: Record<ButtonLinkVariant, string> = {
  default: 'border-transparent bg-primary text-primary-foreground hover:bg-primary/85',
  outline: 'border-field bg-background hover:bg-muted',
};

// buttonVariants() of ui/button lives in a client module: called from a server page it answers 500, and vitest does not see it.
export function buttonLinkClass(variant: ButtonLinkVariant, className?: string) {
  return cn(
    'inline-flex min-h-12 items-center justify-center rounded-md border px-5 py-2.5 text-base font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
    LOOK[variant],
    className,
  );
}

export function ButtonLink({ variant = 'default', className, ...props }: ButtonLinkProps) {
  return <Link {...props} className={buttonLinkClass(variant, className)} />;
}
