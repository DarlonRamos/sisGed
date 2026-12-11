import { Link, router } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    ArrowDown,
    ArrowUp,
    ChevronsUpDown,
    MoreHorizontal,
} from 'lucide-react';
import {
    Fragment,
    useMemo,
    useState,
    type MouseEvent,
    type ReactNode,
} from 'react';
import { Pagination, type Paginado } from '@/components/sis/pagination';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

export type DirecaoOrdenacao = 'asc' | 'desc';

export type Coluna<T> = {
    /** Identificador da coluna; também é o campo enviado ao servidor na ordenação. */
    key: string;
    header: ReactNode;
    cell: (linha: T) => ReactNode;
    /** Habilita ordenação pelo cabeçalho. */
    sortable?: boolean;
    /** Valor usado na ordenação no cliente (listas sem paginação no servidor). */
    sortValue?: (linha: T) => string | number | null | undefined;
    align?: 'left' | 'right' | 'center';
    className?: string;
    headerClassName?: string;
    /** No layout de cartões (celular), esta coluna vira o título do cartão. */
    primary?: boolean;
    /** Oculta a coluna no layout de cartões. */
    hideOnMobile?: boolean;
    /** Oculta a coluna em telas médias (tablet), mantendo em telas grandes. */
    hideOnTablet?: boolean;
};

export type AcaoLinha = {
    label: string;
    icon?: LucideIcon;
    /** Navegação Inertia. */
    href?: string;
    /** Link comum (downloads, arquivos): não passa pelo Inertia. */
    external?: boolean;
    onSelect?: () => void;
    destructive?: boolean;
    hidden?: boolean;
    /** Desenha um separador antes desta ação. */
    separatorBefore?: boolean;
};

type Ordenacao = { campo?: string; direcao?: DirecaoOrdenacao };

type Props<T> = {
    data: T[] | Paginado<T>;
    columns: Coluna<T>[];
    getRowId: (linha: T) => string | number;
    /** Ordenação controlada pelo servidor. Sem isto, colunas com `sortValue` ordenam no cliente. */
    sort?: Ordenacao;
    onSortChange?: (campo: string, direcao: DirecaoOrdenacao) => void;
    rowActions?: (linha: T) => AcaoLinha[];
    /** Linha inteira navegável (o clique em botões/links internos é preservado). */
    rowHref?: (linha: T) => string;
    loading?: boolean;
    empty?: ReactNode;
    /** Descrição acessível da tabela (lida por leitores de tela). */
    caption: string;
    itemLabel?: string;
    /** Altura máxima da área rolável (cabeçalho fixo dentro dela). */
    maxHeight?: string;
    className?: string;
    rowClassName?: (linha: T) => string | undefined;
};

const alinhamento = {
    left: 'text-left',
    right: 'text-right',
    center: 'text-center',
};

/**
 * Tabela de dados do SisGED.
 *
 * - cabeçalho fixo (sticky) dentro da área rolável;
 * - ordenação pelo cabeçalho (servidor ou cliente), com aria-sort;
 * - skeletons durante o carregamento;
 * - ações por linha em menu dropdown acessível;
 * - estado vazio;
 * - no celular vira uma lista de cartões, sem rolagem horizontal.
 */
export function DataTable<T>({
    data,
    columns,
    getRowId,
    sort,
    onSortChange,
    rowActions,
    rowHref,
    loading = false,
    empty,
    caption,
    itemLabel,
    maxHeight = 'max-h-[min(70vh,48rem)]',
    className,
    rowClassName,
}: Props<T>) {
    const paginado = Array.isArray(data) ? null : data;
    const linhasOriginais = Array.isArray(data) ? data : data.data;

    // Ordenação no cliente (quando não há onSortChange).
    const [ordemLocal, setOrdemLocal] = useState<Ordenacao>({});
    const ordemAtual = onSortChange ? (sort ?? {}) : ordemLocal;

    const linhas = useMemo(() => {
        if (onSortChange || !ordemLocal.campo) {
            return linhasOriginais;
        }

        const coluna = columns.find((c) => c.key === ordemLocal.campo);

        if (!coluna?.sortValue) {
            return linhasOriginais;
        }

        const fator = ordemLocal.direcao === 'desc' ? -1 : 1;

        return [...linhasOriginais].sort((a, b) => {
            const va = coluna.sortValue!(a) ?? '';
            const vb = coluna.sortValue!(b) ?? '';

            if (typeof va === 'number' && typeof vb === 'number') {
                return (va - vb) * fator;
            }

            return (
                String(va).localeCompare(String(vb), 'pt-BR', {
                    numeric: true,
                }) * fator
            );
        });
    }, [linhasOriginais, ordemLocal, onSortChange, columns]);

    const alternarOrdem = (campo: string) => {
        const direcao: DirecaoOrdenacao =
            ordemAtual.campo === campo && ordemAtual.direcao === 'asc'
                ? 'desc'
                : 'asc';

        if (onSortChange) {
            onSortChange(campo, direcao);
        } else {
            setOrdemLocal({ campo, direcao });
        }
    };

    const clicarLinha = (evento: MouseEvent<HTMLElement>, linha: T) => {
        if (!rowHref) {
            return;
        }

        // Não sequestra cliques em elementos interativos nem seleção de texto.
        const alvo = evento.target as HTMLElement;

        if (
            alvo.closest(
                'a,button,input,select,textarea,[role="menuitem"],[data-no-row-click]',
            ) ||
            window.getSelection()?.toString()
        ) {
            return;
        }

        if (evento.metaKey || evento.ctrlKey) {
            window.open(rowHref(linha), '_blank');

            return;
        }

        router.visit(rowHref(linha));
    };

    const temAcoes = Boolean(rowActions);
    const colunasMobile = columns.filter((c) => !c.hideOnMobile && !c.primary);
    const colunaPrincipal = columns.find((c) => c.primary) ?? columns[0];
    const vazio = !loading && linhas.length === 0;

    return (
        <div className={cn('flex flex-col gap-4', className)}>
            <div className="bg-card border-border/70 overflow-hidden rounded-2xl border shadow-sm shadow-black/[0.03] dark:shadow-none">
                {/* ---------- Desktop / tablet: tabela ---------- */}
                <div
                    className={cn(
                        'relative hidden overflow-auto md:block',
                        maxHeight,
                    )}
                >
                    <table
                        className="w-full caption-bottom text-sm"
                        aria-busy={loading || undefined}
                    >
                        <caption className="sr-only">{caption}</caption>
                        <thead className="bg-muted/70 supports-[backdrop-filter]:bg-muted/60 sticky top-0 z-10 backdrop-blur">
                            <tr className="border-border/70 border-b">
                                {columns.map((coluna) => {
                                    const ordenavel =
                                        coluna.sortable &&
                                        (onSortChange || coluna.sortValue);
                                    const ativa =
                                        ordemAtual.campo === coluna.key;
                                    const IconeOrdem = !ativa
                                        ? ChevronsUpDown
                                        : ordemAtual.direcao === 'desc'
                                          ? ArrowDown
                                          : ArrowUp;

                                    return (
                                        <th
                                            key={coluna.key}
                                            scope="col"
                                            aria-sort={
                                                ativa
                                                    ? ordemAtual.direcao ===
                                                      'desc'
                                                        ? 'descending'
                                                        : 'ascending'
                                                    : undefined
                                            }
                                            className={cn(
                                                'text-muted-foreground h-11 px-4 text-xs font-semibold tracking-wide whitespace-nowrap uppercase',
                                                alinhamento[
                                                    coluna.align ?? 'left'
                                                ],
                                                coluna.hideOnTablet &&
                                                    'hidden lg:table-cell',
                                                coluna.headerClassName,
                                            )}
                                        >
                                            {ordenavel ? (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        alternarOrdem(
                                                            coluna.key,
                                                        )
                                                    }
                                                    className={cn(
                                                        'hover:text-foreground focus-visible:ring-ring/40 -mx-1.5 inline-flex items-center gap-1 rounded-md px-1.5 py-1 uppercase transition-colors outline-none focus-visible:ring-[3px]',
                                                        ativa &&
                                                            'text-foreground',
                                                    )}
                                                >
                                                    {coluna.header}
                                                    <IconeOrdem
                                                        aria-hidden
                                                        className={cn(
                                                            'size-3.5',
                                                            !ativa &&
                                                                'opacity-40',
                                                        )}
                                                    />
                                                </button>
                                            ) : (
                                                coluna.header
                                            )}
                                        </th>
                                    );
                                })}
                                {temAcoes && (
                                    <th scope="col" className="w-14 px-4">
                                        <span className="sr-only">Ações</span>
                                    </th>
                                )}
                            </tr>
                        </thead>
                        <tbody>
                            {loading
                                ? Array.from({ length: 6 }).map((_, i) => (
                                      <tr
                                          key={`sk-${i}`}
                                          className="border-border/60 border-b last:border-0"
                                      >
                                          {columns.map((coluna, c) => (
                                              <td
                                                  key={coluna.key}
                                                  className={cn(
                                                      'px-4 py-4',
                                                      coluna.hideOnTablet &&
                                                          'hidden lg:table-cell',
                                                  )}
                                              >
                                                  <Skeleton
                                                      className={cn(
                                                          'h-4',
                                                          c === 0
                                                              ? 'w-48'
                                                              : 'w-20',
                                                      )}
                                                      style={{
                                                          animationDelay: `${i * 80}ms`,
                                                      }}
                                                  />
                                                  {c === 0 && (
                                                      <Skeleton className="mt-2 h-3 w-32" />
                                                  )}
                                              </td>
                                          ))}
                                          {temAcoes && (
                                              <td className="px-4">
                                                  <Skeleton className="ml-auto size-8 rounded-md" />
                                              </td>
                                          )}
                                      </tr>
                                  ))
                                : linhas.map((linha) => (
                                      <tr
                                          key={getRowId(linha)}
                                          onClick={(e) => clicarLinha(e, linha)}
                                          className={cn(
                                              'group/row border-border/60 border-b transition-colors duration-150 last:border-0',
                                              'hover:bg-muted/50',
                                              rowHref && 'cursor-pointer',
                                              rowClassName?.(linha),
                                          )}
                                      >
                                          {columns.map((coluna) => (
                                              <td
                                                  key={coluna.key}
                                                  className={cn(
                                                      'px-4 py-3.5 align-middle',
                                                      alinhamento[
                                                          coluna.align ?? 'left'
                                                      ],
                                                      coluna.hideOnTablet &&
                                                          'hidden lg:table-cell',
                                                      coluna.className,
                                                  )}
                                              >
                                                  {coluna.cell(linha)}
                                              </td>
                                          ))}
                                          {temAcoes && (
                                              <td className="px-4 py-2 text-right">
                                                  <MenuAcoes
                                                      acoes={rowActions!(linha)}
                                                  />
                                              </td>
                                          )}
                                      </tr>
                                  ))}
                        </tbody>
                    </table>
                    {vazio && empty}
                </div>

                {/* ---------- Celular: cartões ---------- */}
                <ul
                    className="divide-border/60 divide-y md:hidden"
                    aria-label={caption}
                    aria-busy={loading || undefined}
                >
                    {loading
                        ? Array.from({ length: 4 }).map((_, i) => (
                              <li key={`skm-${i}`} className="space-y-3 p-4">
                                  <Skeleton className="h-4 w-3/4" />
                                  <Skeleton className="h-3 w-1/2" />
                                  <div className="flex gap-2">
                                      <Skeleton className="h-6 w-20 rounded-full" />
                                      <Skeleton className="h-6 w-16 rounded-full" />
                                  </div>
                              </li>
                          ))
                        : linhas.map((linha) => (
                              <li
                                  key={getRowId(linha)}
                                  onClick={(e) => clicarLinha(e, linha)}
                                  className={cn(
                                      'active:bg-muted/60 flex gap-3 p-4 transition-colors',
                                      rowHref && 'cursor-pointer',
                                  )}
                              >
                                  <div className="min-w-0 flex-1 space-y-2.5">
                                      <div className="min-w-0">
                                          {colunaPrincipal.cell(linha)}
                                      </div>
                                      {colunasMobile.length > 0 && (
                                          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                                              {colunasMobile.map((coluna) => (
                                                  <div
                                                      key={coluna.key}
                                                      className="min-w-0"
                                                  >
                                                      <dt className="text-muted-foreground text-[11px] font-medium tracking-wide uppercase">
                                                          {coluna.header}
                                                      </dt>
                                                      <dd className="mt-0.5 min-w-0 truncate">
                                                          {coluna.cell(linha)}
                                                      </dd>
                                                  </div>
                                              ))}
                                          </dl>
                                      )}
                                  </div>
                                  {temAcoes && (
                                      <div className="-mr-2 shrink-0">
                                          <MenuAcoes
                                              acoes={rowActions!(linha)}
                                          />
                                      </div>
                                  )}
                              </li>
                          ))}
                </ul>
                {vazio && <div className="md:hidden">{empty}</div>}
            </div>

            {paginado && !loading && (
                <Pagination paginator={paginado} itemLabel={itemLabel} />
            )}
        </div>
    );
}

function MenuAcoes({ acoes }: { acoes: AcaoLinha[] }) {
    const visiveis = acoes.filter((acao) => !acao.hidden);

    if (visiveis.length === 0) {
        return null;
    }

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label="Abrir ações"
                    className="data-[state=open]:bg-accent opacity-70 group-hover/row:opacity-100 focus-visible:opacity-100 data-[state=open]:opacity-100"
                >
                    <MoreHorizontal />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
                {visiveis.map((acao) => {
                    const Icone = acao.icon;
                    const conteudo = (
                        <>
                            {Icone && <Icone aria-hidden />}
                            {acao.label}
                        </>
                    );

                    return (
                        <Fragment key={acao.label}>
                            {acao.separatorBefore && <DropdownMenuSeparator />}
                            {acao.href ? (
                                <DropdownMenuItem
                                    asChild
                                    variant={
                                        acao.destructive
                                            ? 'destructive'
                                            : 'default'
                                    }
                                >
                                    {acao.external ? (
                                        <a href={acao.href}>{conteudo}</a>
                                    ) : (
                                        <Link href={acao.href}>{conteudo}</Link>
                                    )}
                                </DropdownMenuItem>
                            ) : (
                                <DropdownMenuItem
                                    onSelect={acao.onSelect}
                                    variant={
                                        acao.destructive
                                            ? 'destructive'
                                            : 'default'
                                    }
                                >
                                    {conteudo}
                                </DropdownMenuItem>
                            )}
                        </Fragment>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
