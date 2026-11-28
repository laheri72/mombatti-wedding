import type { AnchorHTMLAttributes, ButtonHTMLAttributes, ReactNode } from "react";

type Variant = "primary" | "secondary" | "ghost-light";

const BASE =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-md px-5 py-2.5 text-sm font-semibold tracking-wide transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 cursor-pointer";

const VARIANTS: Record<Variant, string> = {
  primary:
    "border border-[var(--gold-500)] bg-[var(--ruby-800)] text-[var(--parchment-100)] hover:bg-[var(--ruby-900)] active:bg-[var(--ruby-950)] focus-visible:outline-[var(--gold-500)] shadow-sm",
  secondary:
    "border border-[var(--gold-600)] bg-[var(--parchment-100)] text-[var(--ruby-800)] hover:bg-[var(--parchment-200)] active:bg-[var(--parchment-300)] focus-visible:outline-[var(--ruby-800)]",
  "ghost-light":
    "border border-[var(--gold-300)]/60 bg-transparent text-[var(--parchment-100)] hover:bg-[var(--ruby-800)]/60 focus-visible:outline-[var(--gold-300)]",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  children: ReactNode;
}

export function Button({ variant = "primary", className = "", children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={`${BASE} ${VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </button>
  );
}

interface LinkButtonProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: Variant;
  children: ReactNode;
}

export function LinkButton({
  variant = "primary",
  className = "",
  children,
  ...rest
}: LinkButtonProps) {
  return (
    <a className={`${BASE} ${VARIANTS[variant]} ${className}`} {...rest}>
      {children}
    </a>
  );
}
