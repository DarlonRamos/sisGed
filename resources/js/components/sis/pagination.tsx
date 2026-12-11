import { Link } from '@inertiajs/react';
import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { formatarNumero } from '@/lib/format';
import { cn } from '@/lib/utils';

/** Formato do LengthAwarePaginator do Laravel serializado pelo Inertia. */
export type Paginado<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: Array<{ url: string | null; label: string; active: boolean }>;
};

const base =
    'inline-flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-sm font-medium transition-all duration-200 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40';

/**
 * Paginação moderna para paginadores do Laravel.
 * Usa as URLs de `links` (que já carregam a query string dos filtros) e
 * desenha rótulos próprios, sem HTML vindo do servidor.
 */
export function Pagination({
    paginator,
    itemLabel = 'registros',
    className,
}: {
    paginator: Omit<Paginado<unknown>, 'data'>;
    itemLabel?: string;
    className?: string;
}) {
    const { links, current_page, last_page, total, from, to } = paginator;

    if (total === 0) {
        return null;
    }

    const anterior = links[0];
    const proximo = links[links.length - 1];
    const paginas = links.slice(1, -1);

    return (
        <nav
            aria-label="Paginação"
            className={cn(
                'flex flex-col items-center justify-between gap-3 sm:flex-row',
                className,
            )}
        >
            <p className="text-muted-foreground text-sm" aria-live="polite">
                Mostrando{' '}
                <span className="text-foreground font-medium tabular-nums">
                    {formatarNumero(from ?? 0)}–{formatarNumero(to ?? 0)}
                </span>{' '}
                de{' '}
                <span className="text-foreground font-medium tabular-nums">
                    {formatarNumero(total)}
                </span>{' '}
                {itemLabel}
            </p>

            {last_page > 1 && (
                <div className="flex items-center gap-1">
                    <LinkPagina
                        url={anterior?.url}
                        label="Página anterior"
                        className="gap-1 px-3"
                    >
                        <ChevronLeft className="size-4" aria-hidden />
                        <span className="hidden sm:inline">Anterior</span>
                    </LinkPagina>

                    {/* No celular: "3 / 10" compacto no lugar da lista de páginas. */}
                    <span className="text-muted-foreground px-2 text-sm tabular-nums sm:hidden">
                        {current_page} / {last_page}
                    </span>

                    <div className="hidden items-center gap-1 sm:flex">
                        {paginas.map((link, indice) =>
                            link.url === null ? (
                                <span
                                    key={`gap-${indice}`}
                                    className="text-muted-foreground flex size-9 items-center justify-center"
                                    aria-hidden
                                >
                                    <MoreHorizontal className="size-4" />
                                </span>
                            ) : (
                                <LinkPagina
                                    key={link.url}
                                    url={link.url}
                                    ativo={link.active}
                                    label={`Página ${link.label}`}
                                >
                                    {link.label}
                                </LinkPagina>
                            ),
                        )}
                    </div>

                    <LinkPagina
                        url={proximo?.url}
                        label="Próxima página"
                        className="gap-1 px-3"
                    >
                        <span className="hidden sm:inline">Próxima</span>
                        <ChevronRight className="size-4" aria-hidden />
                    </LinkPagina>
                </div>
            )}
        </nav>
    );
}

function LinkPagina({
    url,
    ativo = false,
    label,
    className,
    children,
}: {
    url: string | null | undefined;
    ativo?: boolean;
    label: string;
    className?: string;
    children: React.ReactNode;
}) {
    if (!url) {
        return (
            <span
                aria-disabled
                className={cn(base, 'text-muted-foreground/50', className)}
            >
                {children}
            </span>
        );
    }

    return (
        <Link
            href={url}
            preserveScroll
            preserveState
            aria-label={label}
            aria-current={ativo ? 'page' : undefined}
            className={cn(
                base,
                ativo
                    ? 'bg-primary text-primary-foreground shadow-primary/25 shadow-sm'
                    : 'text-foreground hover:bg-accent hover:text-accent-foreground',
                className,
            )}
        >
            {children}
        </Link>
    );
}
