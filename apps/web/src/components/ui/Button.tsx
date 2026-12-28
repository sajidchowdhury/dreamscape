import type { ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'ghost';

const styles: Record<Variant, string> = {
  primary: 'bg-river-500 text-night-950 hover:bg-river-400',
  ghost: 'border border-night-800 text-sand-50 hover:border-river-400/60 hover:text-river-400',
};

export function Button({
  variant = 'primary',
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-xl px-4 py-2 text-sm font-medium transition-colors ${styles[variant]} ${className}`}
    />
  );
}
