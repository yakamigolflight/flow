import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

export const buttonVariants = cva(
  'inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-[14px] font-semibold transition duration-150 active:scale-95 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'glass-tint text-white',
        secondary: 'glass-clear text-accent',
        ghost: 'text-slate-600 hover:bg-primary-light hover:text-accent',
        danger: 'border border-danger/35 bg-white text-red-700 hover:bg-red-50',
      },
      size: { default: '', icon: 'w-11 px-0' },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
);

export function Button({ className, variant, size, asChild, ...props }: React.ComponentProps<'button'> & VariantProps<typeof buttonVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot : 'button';
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
