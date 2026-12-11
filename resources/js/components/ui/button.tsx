import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { Loader2 } from 'lucide-react';
import * as React from 'react';

import { cn } from '@/lib/utils';

const buttonVariants = cva(
    [
        'relative inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap select-none',
        'transition-all duration-200 ease-out active:scale-[0.98]',
        'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40 focus-visible:ring-offset-0',
        'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
        'aria-invalid:border-destructive aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40',
        "[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
    ],
    {
        variants: {
            variant: {
                default:
                    'bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:bg-primary/90 hover:shadow-md hover:shadow-primary/30',
                destructive:
                    'bg-destructive text-white shadow-sm shadow-destructive/25 hover:bg-destructive/90 focus-visible:ring-destructive/30',
                outline:
                    'border border-input bg-background shadow-xs hover:border-primary/40 hover:bg-accent hover:text-accent-foreground dark:bg-input/20',
                secondary:
                    'bg-secondary text-secondary-foreground hover:bg-secondary/70',
                soft: 'bg-primary/10 text-primary hover:bg-primary/15 dark:bg-primary/15 dark:hover:bg-primary/25',
                success:
                    'bg-success text-white shadow-sm shadow-success/25 hover:bg-success/90',
                ghost: 'hover:bg-accent hover:text-accent-foreground',
                link: 'h-auto px-0 text-primary underline-offset-4 hover:underline active:scale-100',
            },
            size: {
                default: 'h-10 px-4 has-[>svg]:px-3.5',
                sm: 'h-8 gap-1.5 rounded-md px-3 text-xs has-[>svg]:px-2.5',
                lg: 'h-11 rounded-xl px-6 text-base has-[>svg]:px-5',
                icon: 'size-10',
                'icon-sm': 'size-8 rounded-md',
            },
        },
        defaultVariants: {
            variant: 'default',
            size: 'default',
        },
    },
);

type ButtonProps = React.ComponentProps<'button'> &
    VariantProps<typeof buttonVariants> & {
        asChild?: boolean;
        /** Mostra o spinner, desabilita o botão e anuncia "carregando" (aria-busy). */
        loading?: boolean;
        /** Texto exibido no lugar do conteúdo enquanto `loading`. */
        loadingText?: string;
    };

function Button({
    className,
    variant,
    size,
    asChild = false,
    loading = false,
    loadingText,
    disabled,
    children,
    ...props
}: ButtonProps) {
    const classes = cn(buttonVariants({ variant, size, className }));

    // asChild (ex.: <Button asChild><Link/></Button>): o filho é o elemento
    // interativo; não há spinner porque links não ficam "carregando".
    if (asChild) {
        return (
            <Slot
                data-slot="button"
                aria-disabled={disabled || undefined}
                className={classes}
                {...props}
            >
                {children}
            </Slot>
        );
    }

    return (
        <button
            data-slot="button"
            data-loading={loading || undefined}
            aria-busy={loading || undefined}
            disabled={disabled || loading}
            className={classes}
            {...props}
        >
            {loading && <Loader2 className="animate-spin" aria-hidden />}
            {loading && loadingText ? loadingText : children}
        </button>
    );
}

export { Button, buttonVariants };
export type { ButtonProps };
