import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Contêiner padrão do conteúdo de uma tela autenticada.
 * Largura máxima, respiro lateral responsivo e animação de entrada.
 */
export function Page({
    children,
    className,
    size = 'default',
}: {
    children: ReactNode;
    className?: string;
    /** narrow: formulários e detalhes; default: listagens; full: dashboards largos. */
    size?: 'narrow' | 'default' | 'full';
}) {
    return (
        <div
            className={cn(
                'animate-in-up mx-auto flex w-full flex-1 flex-col gap-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-8',
                size === 'narrow' && 'max-w-5xl',
                size === 'default' && 'max-w-7xl',
                size === 'full' && 'max-w-[96rem]',
                className,
            )}
        >
            {children}
        </div>
    );
}

/**
 * Cabeçalho de tela: ícone, título (h1), descrição e ações.
 * Em telas pequenas as ações descem para baixo do título.
 */
export function PageHeader({
    title,
    description,
    icon: Icon,
    actions,
    eyebrow,
    children,
}: {
    title: ReactNode;
    description?: ReactNode;
    icon?: LucideIcon;
    actions?: ReactNode;
    /** Texto pequeno acima do título (ex.: número do edital, protocolo). */
    eyebrow?: ReactNode;
    /** Conteúdo extra abaixo da descrição (badges, metadados). */
    children?: ReactNode;
}) {
    return (
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex min-w-0 items-start gap-4">
                {Icon && (
                    <div
                        aria-hidden
                        className="bg-primary/10 text-primary ring-primary/15 hidden size-12 shrink-0 items-center justify-center rounded-2xl ring-1 sm:flex"
                    >
                        <Icon className="size-6" />
                    </div>
                )}
                <div className="min-w-0 space-y-1">
                    {eyebrow && (
                        <div className="text-primary text-xs font-semibold tracking-wide uppercase">
                            {eyebrow}
                        </div>
                    )}
                    <h1 className="text-foreground text-2xl font-bold tracking-tight text-balance sm:text-3xl">
                        {title}
                    </h1>
                    {description && (
                        <p className="text-muted-foreground max-w-3xl text-sm text-pretty sm:text-base">
                            {description}
                        </p>
                    )}
                    {children && <div className="pt-2">{children}</div>}
                </div>
            </div>
            {actions && (
                <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
                    {actions}
                </div>
            )}
        </header>
    );
}

/** Título de seção dentro de uma tela (h2). */
export function SectionTitle({
    title,
    description,
    actions,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    actions?: ReactNode;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'flex flex-wrap items-end justify-between gap-3',
                className,
            )}
        >
            <div className="space-y-0.5">
                <h2 className="text-lg font-semibold tracking-tight">
                    {title}
                </h2>
                {description && (
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                )}
            </div>
            {actions}
        </div>
    );
}
