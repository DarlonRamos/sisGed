import { Link } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { ArrowUpRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { corSolidaDoTom, type Tom } from '@/lib/status';
import { cn } from '@/lib/utils';

/**
 * Card de métrica (KPI). Quando recebe `href` vira um link navegável,
 * com o mesmo foco e hover de um botão.
 */
export function StatCard({
    label,
    value,
    hint,
    icon: Icon,
    tone = 'primary',
    href,
    loading = false,
    className,
}: {
    label: string;
    value: ReactNode;
    hint?: ReactNode;
    icon?: LucideIcon;
    tone?: Tom;
    href?: string;
    loading?: boolean;
    className?: string;
}) {
    const conteudo = (
        <>
            <div className="flex items-start justify-between gap-3">
                <p className="text-muted-foreground text-sm font-medium">
                    {label}
                </p>
                {Icon && (
                    <span
                        aria-hidden
                        className={cn(
                            'flex size-9 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110',
                            corSolidaDoTom[tone],
                        )}
                    >
                        <Icon className="size-[18px]" />
                    </span>
                )}
            </div>
            {loading ? (
                <Skeleton className="mt-1 h-8 w-24" />
            ) : (
                <div className="text-foreground text-3xl font-bold tracking-tight tabular-nums">
                    {value}
                </div>
            )}
            {hint && (
                <div className="text-muted-foreground flex items-center gap-1 text-xs">
                    {hint}
                </div>
            )}
            {href && (
                <ArrowUpRight
                    aria-hidden
                    className="text-muted-foreground absolute right-4 bottom-4 size-4 opacity-0 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:opacity-100"
                />
            )}
        </>
    );

    const classes = cn(
        'group bg-card border-border/70 relative flex flex-col gap-2 overflow-hidden rounded-2xl border p-5 shadow-sm shadow-black/[0.03] transition-all duration-300 dark:shadow-none',
        href &&
            'hover:border-primary/30 hover:shadow-primary/10 focus-visible:ring-ring/40 outline-none hover:-translate-y-0.5 hover:shadow-lg focus-visible:ring-[3px]',
        className,
    );

    return href ? (
        <Link href={href} className={classes} prefetch>
            {conteudo}
        </Link>
    ) : (
        <div className={classes}>{conteudo}</div>
    );
}

/** Grade responsiva para StatCards: 1 → 2 → 4 colunas. */
export function StatGrid({
    children,
    className,
}: {
    children: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'grid gap-4 sm:grid-cols-2 xl:grid-cols-4',
                className,
            )}
        >
            {children}
        </div>
    );
}
