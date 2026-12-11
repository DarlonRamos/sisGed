import {
    Bookmark,
    BookmarkPlus,
    Check,
    Clock,
    Loader2,
    Search,
    SlidersHorizontal,
    Trash2,
    X,
} from 'lucide-react';
import {
    useEffect,
    useId,
    useRef,
    useState,
    type KeyboardEvent,
    type ReactNode,
} from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useDebounce } from '@/hooks/use-debounce';
import type { ValoresFiltro } from '@/hooks/use-inertia-filters';
import { classesDoTom, type Tom } from '@/lib/status';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Tipos                                                               */
/* ------------------------------------------------------------------ */

export type FiltroRapido = {
    label: string;
    value: string | undefined;
    onChange: (valor: string | undefined) => void;
    options: Array<{
        valor: string;
        rotulo: string;
        tom?: Tom;
        total?: number;
    }>;
    /** Rótulo da pílula "todos" (padrão: "Todos"). */
    allLabel?: string;
};

export type ChipFiltro = {
    key: string;
    label: ReactNode;
    onRemove: () => void;
};

type Props = {
    search: {
        value: string;
        onChange: (valor: string) => void;
        placeholder?: string;
        /** Busca sugestões no servidor (autocomplete). Chamado com debounce a partir de 2 caracteres. */
        suggest?: (termo: string) => Promise<string[]>;
        /** Rótulo acessível do campo. */
        label?: string;
    };
    quick?: FiltroRapido;
    chips?: ChipFiltro[];
    activeCount: number;
    onClear: () => void;
    panel?: {
        title?: string;
        description?: string;
        values: ValoresFiltro;
        onApply: (valores: ValoresFiltro) => void;
        render: (
            rascunho: ValoresFiltro,
            alterar: (chave: string, valor: string | undefined) => void,
        ) => ReactNode;
    };
    saved?: {
        /** Chave única da tela (ex.: 'documentos'). */
        storageKey: string;
        current: ValoresFiltro;
        onApply: (valores: ValoresFiltro) => void;
    };
    /** Controles extras à direita (ordenação, alternância de visão...). */
    extra?: ReactNode;
    className?: string;
};

/* ------------------------------------------------------------------ */
/* Componente principal                                                */
/* ------------------------------------------------------------------ */

/**
 * Barra de filtros avançados reutilizável.
 *
 * Linha 1: busca global (debounce + autocomplete + buscas recentes),
 *          botão do painel de filtros, filtros salvos e limpar.
 * Linha 2: pílulas de filtro rápido.
 * Linha 3: chips dos filtros ativos, removíveis um a um.
 */
export function AdvancedFilters({
    search,
    quick,
    chips = [],
    activeCount,
    onClear,
    panel,
    saved,
    extra,
    className,
}: Props) {
    const [painelAberto, setPainelAberto] = useState(false);

    return (
        <section
            aria-label="Filtros"
            className={cn('flex flex-col gap-3', className)}
        >
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <CampoBusca {...search} />

                <div className="flex items-center gap-2">
                    {panel && (
                        <Button
                            variant="outline"
                            onClick={() => setPainelAberto(true)}
                            className="flex-1 sm:flex-none"
                            aria-haspopup="dialog"
                        >
                            <SlidersHorizontal />
                            Filtros
                            {activeCount > 0 && (
                                <span className="bg-primary text-primary-foreground ml-0.5 inline-flex size-5 items-center justify-center rounded-full text-[11px] font-semibold tabular-nums">
                                    {activeCount}
                                </span>
                            )}
                        </Button>
                    )}

                    {saved && <FiltrosSalvos {...saved} />}

                    {extra}

                    {activeCount > 0 && (
                        <Button
                            variant="ghost"
                            onClick={onClear}
                            className="text-muted-foreground hover:text-foreground"
                        >
                            <X />
                            <span className="hidden lg:inline">Limpar</span>
                            <span className="sr-only lg:hidden">
                                Limpar filtros
                            </span>
                        </Button>
                    )}
                </div>
            </div>

            {quick && <PilulasRapidas {...quick} />}

            {chips.length > 0 && (
                <div
                    className="flex flex-wrap items-center gap-1.5"
                    aria-live="polite"
                >
                    <span className="text-muted-foreground mr-1 text-xs font-medium">
                        Filtrando por:
                    </span>
                    {chips.map((chip) => (
                        <span
                            key={chip.key}
                            className="animate-in-up bg-accent text-accent-foreground ring-primary/15 inline-flex items-center gap-1 rounded-full py-0.5 pr-0.5 pl-2.5 text-xs font-medium ring-1"
                        >
                            {chip.label}
                            <button
                                type="button"
                                onClick={chip.onRemove}
                                className="hover:bg-primary/15 focus-visible:ring-ring/40 flex size-5 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-2"
                                aria-label="Remover filtro"
                            >
                                <X className="size-3" aria-hidden />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {panel && (
                <PainelFiltros
                    {...panel}
                    open={painelAberto}
                    onOpenChange={setPainelAberto}
                    onClear={onClear}
                />
            )}
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Busca com autocomplete                                              */
/* ------------------------------------------------------------------ */

const CHAVE_RECENTES = 'sisged:buscas-recentes';

function lerRecentes(): string[] {
    try {
        return JSON.parse(
            localStorage.getItem(CHAVE_RECENTES) ?? '[]',
        ) as string[];
    } catch {
        return [];
    }
}

function salvarRecente(termo: string) {
    const limpo = termo.trim();

    if (limpo.length < 2) {
        return;
    }

    const lista = [limpo, ...lerRecentes().filter((t) => t !== limpo)].slice(
        0,
        5,
    );
    localStorage.setItem(CHAVE_RECENTES, JSON.stringify(lista));
}

function CampoBusca({
    value,
    onChange,
    placeholder = 'Buscar…',
    suggest,
    label = 'Buscar',
}: Props['search']) {
    const id = useId();
    const listaId = `${id}-sugestoes`;
    const inputRef = useRef<HTMLInputElement>(null);
    const [aberto, setAberto] = useState(false);
    const [ativo, setAtivo] = useState(-1);
    const [sugestoes, setSugestoes] = useState<string[]>([]);
    const [buscando, setBuscando] = useState(false);
    const [recentes, setRecentes] = useState<string[]>([]);
    const termo = useDebounce(value, 250);

    // Atalho "/" foca a busca (como GitHub, Linear...).
    useEffect(() => {
        const aoPressionar = (evento: globalThis.KeyboardEvent) => {
            const alvo = evento.target as HTMLElement;

            if (
                evento.key === '/' &&
                !alvo.closest('input,textarea,select,[contenteditable="true"]')
            ) {
                evento.preventDefault();
                inputRef.current?.focus();
            }
        };

        window.addEventListener('keydown', aoPressionar);

        return () => window.removeEventListener('keydown', aoPressionar);
    }, []);

    useEffect(() => {
        if (!suggest || termo.trim().length < 2) {
            setSugestoes([]);

            return;
        }

        let cancelado = false;
        setBuscando(true);

        suggest(termo.trim())
            .then((itens) => {
                if (!cancelado) {
                    setSugestoes(
                        itens.filter((item) => item !== termo).slice(0, 8),
                    );
                }
            })
            .catch(() => {
                if (!cancelado) {
                    setSugestoes([]);
                }
            })
            .finally(() => {
                if (!cancelado) {
                    setBuscando(false);
                }
            });

        return () => {
            cancelado = true;
        };
    }, [termo, suggest]);

    const mostrandoRecentes = value.trim() === '' && recentes.length > 0;
    const itens = mostrandoRecentes ? recentes : sugestoes;
    const listaVisivel = aberto && itens.length > 0;

    const escolher = (item: string) => {
        onChange(item);
        salvarRecente(item);
        setAberto(false);
        setAtivo(-1);
    };

    const aoTeclar = (evento: KeyboardEvent<HTMLInputElement>) => {
        if (evento.key === 'ArrowDown') {
            evento.preventDefault();
            setAberto(true);
            setAtivo((i) => Math.min(i + 1, itens.length - 1));
        } else if (evento.key === 'ArrowUp') {
            evento.preventDefault();
            setAtivo((i) => Math.max(i - 1, -1));
        } else if (evento.key === 'Enter') {
            if (listaVisivel && ativo >= 0) {
                evento.preventDefault();
                escolher(itens[ativo]);
            } else {
                salvarRecente(value);
                setAberto(false);
            }
        } else if (evento.key === 'Escape') {
            if (listaVisivel) {
                setAberto(false);
            } else if (value) {
                onChange('');
            }
        }
    };

    return (
        <div className="relative flex-1">
            <label htmlFor={id} className="sr-only">
                {label}
            </label>
            <Search
                aria-hidden
                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
            />
            <Input
                ref={inputRef}
                id={id}
                type="search"
                role="combobox"
                aria-expanded={listaVisivel}
                aria-controls={listaId}
                aria-autocomplete="list"
                aria-activedescendant={
                    ativo >= 0 ? `${listaId}-${ativo}` : undefined
                }
                autoComplete="off"
                value={value}
                placeholder={placeholder}
                onChange={(e) => {
                    onChange(e.target.value);
                    setAberto(true);
                    setAtivo(-1);
                }}
                onFocus={() => {
                    setRecentes(lerRecentes());
                    setAberto(true);
                }}
                onBlur={() => setTimeout(() => setAberto(false), 120)}
                onKeyDown={aoTeclar}
                className="h-10 pr-16 pl-10 [&::-webkit-search-cancel-button]:hidden"
            />
            <div className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1">
                {buscando && (
                    <Loader2
                        className="text-muted-foreground size-4 animate-spin"
                        aria-hidden
                    />
                )}
                {value ? (
                    <button
                        type="button"
                        onClick={() => {
                            onChange('');
                            inputRef.current?.focus();
                        }}
                        className="text-muted-foreground hover:text-foreground hover:bg-accent focus-visible:ring-ring/40 flex size-7 items-center justify-center rounded-md transition-colors outline-none focus-visible:ring-2"
                        aria-label="Limpar busca"
                    >
                        <X className="size-4" />
                    </button>
                ) : (
                    <kbd className="text-muted-foreground bg-muted hidden h-6 items-center rounded-md border px-1.5 font-mono text-[11px] sm:inline-flex">
                        /
                    </kbd>
                )}
            </div>

            {listaVisivel && (
                <ul
                    id={listaId}
                    role="listbox"
                    aria-label={
                        mostrandoRecentes ? 'Buscas recentes' : 'Sugestões'
                    }
                    className="bg-popover text-popover-foreground animate-in-up absolute top-full right-0 left-0 z-30 mt-1.5 overflow-hidden rounded-xl border p-1.5 shadow-lg shadow-black/5"
                >
                    <li
                        className="text-muted-foreground px-2 pt-1 pb-1.5 text-[11px] font-semibold tracking-wide uppercase"
                        role="presentation"
                    >
                        {mostrandoRecentes ? 'Buscas recentes' : 'Sugestões'}
                    </li>
                    {itens.map((item, indice) => (
                        <li
                            key={item}
                            id={`${listaId}-${indice}`}
                            role="option"
                            aria-selected={indice === ativo}
                            onMouseDown={(e) => {
                                e.preventDefault();
                                escolher(item);
                            }}
                            onMouseEnter={() => setAtivo(indice)}
                            className={cn(
                                'flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm',
                                indice === ativo &&
                                    'bg-accent text-accent-foreground',
                            )}
                        >
                            {mostrandoRecentes ? (
                                <Clock
                                    className="text-muted-foreground size-4 shrink-0"
                                    aria-hidden
                                />
                            ) : (
                                <Search
                                    className="text-muted-foreground size-4 shrink-0"
                                    aria-hidden
                                />
                            )}
                            <span className="truncate">
                                {realcar(item, value)}
                            </span>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}

function realcar(texto: string, termo: string): ReactNode {
    const limpo = termo.trim();

    if (!limpo) {
        return texto;
    }

    const indice = texto.toLowerCase().indexOf(limpo.toLowerCase());

    if (indice < 0) {
        return texto;
    }

    return (
        <>
            {texto.slice(0, indice)}
            <mark className="text-foreground bg-transparent font-semibold">
                {texto.slice(indice, indice + limpo.length)}
            </mark>
            {texto.slice(indice + limpo.length)}
        </>
    );
}

/* ------------------------------------------------------------------ */
/* Pílulas de filtro rápido                                            */
/* ------------------------------------------------------------------ */

function PilulasRapidas({
    label,
    value,
    onChange,
    options,
    allLabel = 'Todos',
}: FiltroRapido) {
    const pilulas: Array<{
        valor: string | undefined;
        rotulo: string;
        tom?: Tom;
        total?: number;
    }> = [{ valor: undefined, rotulo: allLabel }, ...options];

    return (
        <div
            role="radiogroup"
            aria-label={label}
            className="-mx-1 flex [scrollbar-width:none] gap-1.5 overflow-x-auto px-1 pb-1"
        >
            {pilulas.map((pilula) => {
                const selecionada = value === pilula.valor;

                return (
                    <button
                        key={pilula.valor ?? '__todos'}
                        type="button"
                        role="radio"
                        aria-checked={selecionada}
                        onClick={() => onChange(pilula.valor)}
                        className={cn(
                            'focus-visible:ring-ring/40 inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium ring-1 transition-all duration-200 outline-none ring-inset focus-visible:ring-[3px] active:scale-95',
                            selecionada
                                ? pilula.tom
                                    ? classesDoTom[pilula.tom]
                                    : 'bg-primary text-primary-foreground ring-primary shadow-primary/25 shadow-sm'
                                : 'bg-card text-muted-foreground ring-border hover:text-foreground hover:ring-primary/30',
                            selecionada && pilula.tom && 'ring-2',
                        )}
                    >
                        {selecionada && (
                            <Check className="size-3.5" aria-hidden />
                        )}
                        {pilula.rotulo}
                        {pilula.total !== undefined && (
                            <span className="text-[11px] tabular-nums opacity-70">
                                {pilula.total}
                            </span>
                        )}
                    </button>
                );
            })}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* Painel (offcanvas) de filtros avançados                             */
/* ------------------------------------------------------------------ */

function PainelFiltros({
    open,
    onOpenChange,
    title = 'Filtros avançados',
    description = 'Combine critérios para refinar a listagem.',
    ...resto
}: NonNullable<Props['panel']> & {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    onClear: () => void;
}) {
    return (
        <Sheet open={open} onOpenChange={onOpenChange}>
            <SheetContent
                side="right"
                className="flex w-full flex-col gap-0 p-0 sm:max-w-md"
            >
                <SheetHeader className="border-b p-6">
                    <SheetTitle className="flex items-center gap-2 text-lg">
                        <SlidersHorizontal
                            className="text-primary size-5"
                            aria-hidden
                        />
                        {title}
                    </SheetTitle>
                    <SheetDescription>{description}</SheetDescription>
                </SheetHeader>

                {/* O conteúdo do Sheet é desmontado ao fechar: o rascunho
                    sempre recomeça a partir dos filtros aplicados. */}
                <ConteudoPainel
                    {...resto}
                    onClose={() => onOpenChange(false)}
                />
            </SheetContent>
        </Sheet>
    );
}

function ConteudoPainel({
    values,
    onApply,
    onClear,
    render,
    onClose,
}: Pick<NonNullable<Props['panel']>, 'values' | 'onApply' | 'render'> & {
    onClear: () => void;
    onClose: () => void;
}) {
    const [rascunho, setRascunho] = useState<ValoresFiltro>(values);

    const alterar = (chave: string, valor: string | undefined) =>
        setRascunho((atual) => ({ ...atual, [chave]: valor || undefined }));

    return (
        <>
            <form
                id="painel-filtros"
                className="flex-1 space-y-6 overflow-y-auto p-6"
                onSubmit={(e) => {
                    e.preventDefault();
                    onApply(rascunho);
                    onClose();
                }}
            >
                {render(rascunho, alterar)}
            </form>

            <SheetFooter className="bg-muted/40 flex-row gap-2 border-t p-4 sm:justify-between">
                <Button
                    type="button"
                    variant="ghost"
                    onClick={() => {
                        onClear();
                        onClose();
                    }}
                >
                    Limpar tudo
                </Button>
                <div className="flex gap-2">
                    <SheetClose asChild>
                        <Button type="button" variant="outline">
                            Cancelar
                        </Button>
                    </SheetClose>
                    <Button type="submit" form="painel-filtros">
                        <Check />
                        Aplicar
                    </Button>
                </div>
            </SheetFooter>
        </>
    );
}

/* ------------------------------------------------------------------ */
/* Filtros salvos (localStorage, por tela)                             */
/* ------------------------------------------------------------------ */

type FiltroSalvo = { nome: string; valores: ValoresFiltro };

function FiltrosSalvos({
    storageKey,
    current,
    onApply,
}: NonNullable<Props['saved']>) {
    const chave = `sisged:filtros-salvos:${storageKey}`;
    const [salvos, setSalvos] = useState<FiltroSalvo[]>([]);

    const carregar = () => {
        try {
            setSalvos(
                JSON.parse(
                    localStorage.getItem(chave) ?? '[]',
                ) as FiltroSalvo[],
            );
        } catch {
            setSalvos([]);
        }
    };

    const persistir = (lista: FiltroSalvo[]) => {
        localStorage.setItem(chave, JSON.stringify(lista));
        setSalvos(lista);
    };

    const temFiltro = Object.values(current).some(
        (v) => v !== undefined && v !== '',
    );

    const [dialogoAberto, setDialogoAberto] = useState(false);
    const [nome, setNome] = useState('');

    const salvarAtual = () => {
        const limpo = nome.trim();

        if (!limpo) {
            return;
        }

        persistir(
            [
                { nome: limpo, valores: current },
                ...salvos.filter((s) => s.nome !== limpo),
            ].slice(0, 10),
        );
        toast.success(`Filtro “${limpo}” salvo.`);
        setDialogoAberto(false);
        setNome('');
    };

    return (
        <>
            <DropdownMenu onOpenChange={(aberto) => aberto && carregar()}>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant="outline"
                        size="icon"
                        aria-label="Filtros salvos"
                    >
                        <Bookmark />
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-64">
                    <DropdownMenuLabel>Filtros salvos</DropdownMenuLabel>
                    {salvos.length === 0 && (
                        <p className="text-muted-foreground px-2 pb-2 text-xs">
                            Salve combinações de filtros que você usa com
                            frequência.
                        </p>
                    )}
                    {salvos.map((filtro) => (
                        <DropdownMenuItem
                            key={filtro.nome}
                            onSelect={() => onApply(filtro.valores)}
                            className="group/salvo justify-between"
                        >
                            <span className="flex min-w-0 items-center gap-2">
                                <Bookmark aria-hidden />
                                <span className="truncate">{filtro.nome}</span>
                            </span>
                            <button
                                type="button"
                                aria-label={`Excluir filtro ${filtro.nome}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    persistir(
                                        salvos.filter(
                                            (s) => s.nome !== filtro.nome,
                                        ),
                                    );
                                }}
                                className="text-muted-foreground hover:text-destructive rounded p-0.5 opacity-0 transition-opacity group-hover/salvo:opacity-100 group-focus/salvo:opacity-100"
                            >
                                <Trash2 className="size-3.5" />
                            </button>
                        </DropdownMenuItem>
                    ))}
                    <DropdownMenuSeparator />
                    <DropdownMenuItem
                        disabled={!temFiltro}
                        onSelect={() => setDialogoAberto(true)}
                    >
                        <BookmarkPlus aria-hidden />
                        Salvar filtros atuais
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <Dialog open={dialogoAberto} onOpenChange={setDialogoAberto}>
                <DialogContent className="sm:max-w-sm">
                    <DialogHeader>
                        <DialogTitle>Salvar filtros</DialogTitle>
                        <DialogDescription>
                            A combinação atual ficará disponível neste
                            navegador.
                        </DialogDescription>
                    </DialogHeader>
                    <form
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            salvarAtual();
                        }}
                    >
                        <div className="space-y-2">
                            <Label htmlFor="nome-filtro">Nome</Label>
                            <Input
                                id="nome-filtro"
                                autoFocus
                                required
                                maxLength={40}
                                value={nome}
                                onChange={(e) => setNome(e.target.value)}
                                placeholder="Ex.: Assinados deste mês"
                            />
                        </div>
                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setDialogoAberto(false)}
                            >
                                Cancelar
                            </Button>
                            <Button type="submit" disabled={!nome.trim()}>
                                <BookmarkPlus />
                                Salvar
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}
