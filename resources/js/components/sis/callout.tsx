import {
    AlertTriangle,
    CheckCircle2,
    Info,
    XCircle,
    type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

type Tom = 'info' | 'success' | 'warning' | 'danger';

const ESTILOS: Record<
    Tom,
    { caixa: string; icone: string; padrao: LucideIcon }
> = {
    info: {
        caixa: 'bg-primary/5 ring-primary/20 text-foreground',
        icone: 'bg-primary/10 text-primary',
        padrao: Info,
    },
    success: {
        caixa: 'bg-emerald-500/[0.07] ring-emerald-500/25 text-emerald-950 dark:text-emerald-100',
        icone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
        padrao: CheckCircle2,
    },
    warning: {
        caixa: 'bg-amber-500/[0.08] ring-amber-500/25 text-amber-950 dark:text-amber-100',
        icone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
        padrao: AlertTriangle,
    },
    danger: {
        caixa: 'bg-destructive/[0.06] ring-destructive/25 text-foreground',
        icone: 'bg-destructive/10 text-destructive',
        padrao: XCircle,
    },
};

/**
 * Caixa de destaque (resultado, aviso, informação).
 * `role` padrão: "status" para success/info, "alert" para warning/danger.
 */
export function Callout({
    tone = 'info',
    icon,
    title,
    children,
    actions,
    size = 'md',
    className,
}: {
    tone?: Tom;
    icon?: LucideIcon;
    title?: ReactNode;
    children?: ReactNode;
    actions?: ReactNode;
    size?: 'md' | 'lg';
    className?: string;
}) {
    const estilo = ESTILOS[tone];
    const Icone = icon ?? estilo.padrao;

    return (
        <div
            role={tone === 'warning' || tone === 'danger' ? 'alert' : 'status'}
            className={cn(
                'animate-in-up flex gap-3 rounded-2xl ring-1',
                size === 'lg' ? 'p-5 sm:p-6' : 'p-4',
                estilo.caixa,
                className,
            )}
        >
            <span
                className={cn(
                    'flex shrink-0 items-center justify-center rounded-xl',
                    size === 'lg' ? 'size-11' : 'size-8',
                    estilo.icone,
                )}
            >
                <Icone
                    className={size === 'lg' ? 'size-6' : 'size-4'}
                    aria-hidden
                />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
                {title && (
                    <p
                        className={cn(
                            'font-semibold',
                            size === 'lg' && 'text-lg',
                        )}
                    >
                        {title}
                    </p>
                )}
                {children && (
                    <div className="text-sm opacity-90">{children}</div>
                )}
                {actions && (
                    <div className="flex flex-wrap gap-2 pt-2">{actions}</div>
                )}
            </div>
        </div>
    );
}
