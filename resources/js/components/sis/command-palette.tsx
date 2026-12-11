import { router, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import { CornerDownLeft, FileText, Loader2, Search } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { StatusPill } from '@/components/sis/status-pill';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { useDebounce } from '@/hooks/use-debounce';
import {
    filtrarPorPermissao,
    gruposNavegacao,
    linksPublicos,
} from '@/lib/navigation';
import { statusDocumento } from '@/lib/status';
import { cn, toUrl } from '@/lib/utils';
import type { Auth } from '@/types';

type Resultado = {
    id: string;
    grupo: string;
    titulo: string;
    subtitulo?: string;
    icone: LucideIcon;
    href: string;
    status?: string;
};

type Sugestao = {
    id: number;
    titulo: string;
    tipo_documental: string;
    status: string;
};

function normalizar(texto: string): string {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

/**
 * Busca global (Ctrl+K / ⌘K): navega para qualquer tela permitida ao perfil
 * e encontra documentos pelo título, assunto ou tipo documental.
 */
export function CommandPalette({
    open,
    onOpenChange,
}: {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
}) {
    const { auth } = usePage().props as { auth?: Auth };
    const permissoes = auth?.permissions ?? [];
    const podeVerDocumentos = permissoes.includes('documentos.visualizar');

    const [termo, setTermo] = useState('');
    const [ativo, setAtivo] = useState(0);
    const [documentos, setDocumentos] = useState<Sugestao[]>([]);
    const [buscando, setBuscando] = useState(false);
    const listaRef = useRef<HTMLDivElement>(null);
    const termoDebounced = useDebounce(termo, 200);

    useEffect(() => {
        if (!podeVerDocumentos || termoDebounced.trim().length < 2) {
            setDocumentos([]);

            return;
        }

        const controle = new AbortController();
        setBuscando(true);

        fetch(
            `/documentos/sugestoes?q=${encodeURIComponent(termoDebounced.trim())}`,
            {
                headers: { Accept: 'application/json' },
                signal: controle.signal,
            },
        )
            .then((resposta) => (resposta.ok ? resposta.json() : []))
            .then((dados: Sugestao[]) => setDocumentos(dados))
            .catch(() => undefined)
            .finally(() => setBuscando(false));

        return () => controle.abort();
    }, [termoDebounced, podeVerDocumentos]);

    const resultados = useMemo<Resultado[]>(() => {
        const busca = normalizar(termo.trim());
        const casa = (texto: string) =>
            !busca || normalizar(texto).includes(busca);

        const telas: Resultado[] = filtrarPorPermissao(
            gruposNavegacao,
            permissoes,
        )
            .flatMap((grupo) =>
                grupo.items.map((item) => ({
                    id: `nav-${toUrl(item.href)}`,
                    grupo: 'Ir para',
                    titulo: item.title,
                    subtitulo: grupo.title,
                    icone: item.icon ?? FileText,
                    href: toUrl(item.href),
                })),
            )
            .filter((r) => casa(`${r.titulo} ${r.subtitulo}`));

        const docs: Resultado[] = documentos.map((doc) => ({
            id: `doc-${doc.id}`,
            grupo: 'Documentos',
            titulo: doc.titulo,
            subtitulo: doc.tipo_documental,
            icone: FileText,
            href: `/documentos/${doc.id}`,
            status: doc.status,
        }));

        const publicos: Resultado[] = busca
            ? linksPublicos
                  .map((item) => ({
                      id: `pub-${item.title}`,
                      grupo: 'Área pública',
                      titulo: item.title,
                      icone: item.icon ?? FileText,
                      href: toUrl(item.href),
                  }))
                  .filter((r) => casa(r.titulo))
            : [];

        return [...docs, ...telas, ...publicos];
    }, [termo, documentos, permissoes]);

    useEffect(() => setAtivo(0), [resultados.length]);

    useEffect(() => {
        listaRef.current
            ?.querySelector(`[data-indice="${ativo}"]`)
            ?.scrollIntoView({ block: 'nearest' });
    }, [ativo]);

    const abrir = (resultado: Resultado) => {
        onOpenChange(false);
        setTermo('');

        if (resultado.grupo === 'Área pública') {
            window.open(resultado.href, '_blank', 'noopener');
        } else {
            router.visit(resultado.href);
        }
    };

    let indiceGlobal = -1;
    const grupos = [...new Set(resultados.map((r) => r.grupo))];

    return (
        <Dialog
            open={open}
            onOpenChange={(aberto) => {
                onOpenChange(aberto);

                if (!aberto) {
                    setTermo('');
                }
            }}
        >
            <DialogContent className="top-[15%] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl [&>button:last-child]:hidden">
                <DialogTitle className="sr-only">Busca global</DialogTitle>
                <div className="flex items-center gap-3 border-b px-4">
                    {buscando ? (
                        <Loader2
                            className="text-muted-foreground size-5 shrink-0 animate-spin"
                            aria-hidden
                        />
                    ) : (
                        <Search
                            className="text-muted-foreground size-5 shrink-0"
                            aria-hidden
                        />
                    )}
                    <input
                        autoFocus
                        value={termo}
                        onChange={(e) => setTermo(e.target.value)}
                        onKeyDown={(e) => {
                            if (e.key === 'ArrowDown') {
                                e.preventDefault();
                                setAtivo((i) =>
                                    Math.min(i + 1, resultados.length - 1),
                                );
                            } else if (e.key === 'ArrowUp') {
                                e.preventDefault();
                                setAtivo((i) => Math.max(i - 1, 0));
                            } else if (e.key === 'Enter' && resultados[ativo]) {
                                e.preventDefault();
                                abrir(resultados[ativo]);
                            }
                        }}
                        role="combobox"
                        aria-expanded
                        aria-controls="resultados-busca-global"
                        aria-activedescendant={
                            resultados[ativo]
                                ? `cmd-${resultados[ativo].id}`
                                : undefined
                        }
                        placeholder={
                            podeVerDocumentos
                                ? 'Buscar documentos ou ir para uma tela…'
                                : 'Ir para uma tela…'
                        }
                        className="placeholder:text-muted-foreground h-14 flex-1 bg-transparent text-base outline-none"
                    />
                    <kbd className="text-muted-foreground bg-muted hidden rounded-md border px-1.5 py-0.5 font-mono text-[11px] sm:inline">
                        Esc
                    </kbd>
                </div>

                <div
                    ref={listaRef}
                    id="resultados-busca-global"
                    role="listbox"
                    aria-label="Resultados"
                    className="max-h-[min(60vh,26rem)] overflow-y-auto p-2"
                >
                    {resultados.length === 0 ? (
                        <p className="text-muted-foreground px-3 py-10 text-center text-sm">
                            {buscando
                                ? 'Buscando…'
                                : `Nada encontrado para “${termo}”.`}
                        </p>
                    ) : (
                        grupos.map((grupo) => (
                            <div
                                key={grupo}
                                role="group"
                                aria-label={grupo}
                                className="mb-1"
                            >
                                <div className="text-muted-foreground px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wider uppercase">
                                    {grupo}
                                </div>
                                {resultados
                                    .filter((r) => r.grupo === grupo)
                                    .map((resultado) => {
                                        indiceGlobal++;
                                        const indice = indiceGlobal;
                                        const Icone = resultado.icone;
                                        const selecionado = indice === ativo;

                                        return (
                                            <div
                                                key={resultado.id}
                                                id={`cmd-${resultado.id}`}
                                                data-indice={indice}
                                                role="option"
                                                aria-selected={selecionado}
                                                onMouseMove={() =>
                                                    setAtivo(indice)
                                                }
                                                onClick={() => abrir(resultado)}
                                                className={cn(
                                                    'flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors',
                                                    selecionado &&
                                                        'bg-accent text-accent-foreground',
                                                )}
                                            >
                                                <span
                                                    className={cn(
                                                        'flex size-8 shrink-0 items-center justify-center rounded-lg border transition-colors',
                                                        selecionado
                                                            ? 'border-primary/30 bg-primary/10 text-primary'
                                                            : 'bg-card text-muted-foreground',
                                                    )}
                                                >
                                                    <Icone
                                                        className="size-4"
                                                        aria-hidden
                                                    />
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="block truncate text-sm font-medium">
                                                        {resultado.titulo}
                                                    </span>
                                                    {resultado.subtitulo && (
                                                        <span className="text-muted-foreground block truncate text-xs">
                                                            {
                                                                resultado.subtitulo
                                                            }
                                                        </span>
                                                    )}
                                                </span>
                                                {resultado.status && (
                                                    <StatusPill
                                                        grupo={statusDocumento}
                                                        valor={resultado.status}
                                                        size="sm"
                                                    />
                                                )}
                                                {selecionado && (
                                                    <CornerDownLeft
                                                        className="text-muted-foreground size-4 shrink-0"
                                                        aria-hidden
                                                    />
                                                )}
                                            </div>
                                        );
                                    })}
                            </div>
                        ))
                    )}
                </div>

                <div className="text-muted-foreground bg-muted/40 hidden items-center gap-4 border-t px-4 py-2.5 text-xs sm:flex">
                    <span className="flex items-center gap-1.5">
                        <kbd className="bg-card rounded border px-1 font-mono">
                            ↑
                        </kbd>
                        <kbd className="bg-card rounded border px-1 font-mono">
                            ↓
                        </kbd>
                        navegar
                    </span>
                    <span className="flex items-center gap-1.5">
                        <kbd className="bg-card rounded border px-1 font-mono">
                            ↵
                        </kbd>
                        abrir
                    </span>
                    <span className="flex items-center gap-1.5">
                        <kbd className="bg-card rounded border px-1 font-mono">
                            Esc
                        </kbd>
                        fechar
                    </span>
                </div>
            </DialogContent>
        </Dialog>
    );
}
