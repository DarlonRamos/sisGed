import { Head, router } from '@inertiajs/react';
import {
    Calendar,
    Check,
    Copy,
    Download,
    FileSearch,
    FileText,
    Globe,
    HardDrive,
    Hash,
    SearchCheck,
    ShieldCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { AdvancedFilters } from '@/components/sis/advanced-filters';
import { EmptyState } from '@/components/sis/empty-state';
import { Field } from '@/components/sis/form';
import { Pagination, type Paginado } from '@/components/sis/pagination';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useInertiaFilters } from '@/hooks/use-inertia-filters';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import LaiLayout from '@/layouts/lai-layout';
import {
    abreviarHash,
    formatarData,
    formatarTamanho,
    pluralizar,
} from '@/lib/format';

interface DocumentoPublico {
    id: number;
    titulo: string;
    assunto: string | null;
    tipo_documental: string;
    data_emissao_original_papel: string | null;
    data_hora_digitalizacao: string;
    destinacao_final: string;
    status: string;
    formato_arquivo: string;
    resolucao_dpi: number;
    tamanho_arquivo: number;
    hash_sha256: string;
    publicado_em: string | null;
}

type Filtros = { busca?: string; tipo_documental?: string };

interface Props {
    documentos: Paginado<DocumentoPublico>;
    tiposDocumentais: string[];
    filtros: Filtros;
}

const HASH_VALIDO = /^[a-f0-9]{64}$/i;

export default function Index({
    documentos,
    tiposDocumentais,
    filtros,
}: Props) {
    const carregando = useNavigationLoading();
    const filtrosLista = useInertiaFilters<Filtros>({
        url: '/lai',
        initial: filtros,
        debounceKeys: ['busca'],
    });
    const { values, set, clear, activeCount } = filtrosLista;

    return (
        <LaiLayout>
            <Head title="Consulta pública de documentos" />

            {/* ---------- Hero ---------- */}
            <section className="relative overflow-hidden border-b">
                <div
                    className="bg-grid pointer-events-none absolute inset-0 [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)] opacity-60"
                    aria-hidden
                />
                <div
                    className="pointer-events-none absolute -top-24 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-indigo-500/10 blur-3xl"
                    aria-hidden
                />
                <div className="animate-in-up relative mx-auto max-w-6xl px-4 py-12 text-center sm:py-16">
                    <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                        <Globe className="size-3.5" aria-hidden />
                        Lei de Acesso à Informação
                    </span>
                    <h1 className="mx-auto mt-4 max-w-3xl text-3xl font-bold tracking-tight text-balance sm:text-5xl">
                        Consulta pública de documentos
                    </h1>
                    <p className="text-muted-foreground mx-auto mt-4 max-w-2xl text-pretty">
                        Consulte os documentos digitalizados disponíveis para
                        transparência ativa e baixe a cópia autenticada, com o
                        espelho de metadados e o hash SHA-256.
                    </p>
                    <div className="mt-6 flex flex-wrap justify-center gap-2">
                        <Button asChild size="lg">
                            <a href="#documentos">
                                <FileSearch />
                                Buscar documentos
                            </a>
                        </Button>
                        <Button asChild size="lg" variant="outline">
                            <a href="#verificar">
                                <SearchCheck />
                                Verificar autenticidade
                            </a>
                        </Button>
                    </div>
                </div>
            </section>

            <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
                {/* ---------- Busca e resultados ---------- */}
                <section
                    id="documentos"
                    aria-labelledby="titulo-documentos"
                    className="scroll-mt-24 space-y-5"
                >
                    <div className="flex flex-wrap items-end justify-between gap-2">
                        <h2
                            id="titulo-documentos"
                            className="text-xl font-semibold tracking-tight"
                        >
                            Documentos publicados
                        </h2>
                        <p
                            className="text-muted-foreground text-sm"
                            aria-live="polite"
                        >
                            {pluralizar(
                                documentos.total,
                                'documento encontrado',
                                'documentos encontrados',
                            )}
                        </p>
                    </div>

                    <AdvancedFilters
                        search={{
                            value: values.busca ?? '',
                            onChange: (v) => set('busca', v || undefined),
                            placeholder:
                                'Buscar por título, assunto, tipo ou hash…',
                            label: 'Buscar documentos públicos',
                        }}
                        quick={
                            tiposDocumentais.length > 0
                                ? {
                                      label: 'Tipo documental',
                                      value: values.tipo_documental,
                                      onChange: (v) =>
                                          set('tipo_documental', v),
                                      allLabel: 'Todos os tipos',
                                      options: tiposDocumentais.map((t) => ({
                                          valor: t,
                                          rotulo: t,
                                      })),
                                  }
                                : undefined
                        }
                        activeCount={activeCount}
                        onClear={clear}
                    />

                    {carregando ? (
                        <div
                            className="grid gap-4 md:grid-cols-2 lg:grid-cols-3"
                            aria-busy="true"
                            aria-label="Carregando documentos"
                        >
                            {Array.from({ length: 6 }, (_, i) => (
                                <div
                                    key={i}
                                    className="space-y-3 rounded-2xl border p-5"
                                >
                                    <Skeleton className="h-5 w-24 rounded-full" />
                                    <Skeleton className="h-6 w-3/4" />
                                    <Skeleton className="h-4 w-full" />
                                    <Skeleton className="h-10 w-full rounded-lg" />
                                </div>
                            ))}
                        </div>
                    ) : documentos.data.length === 0 ? (
                        <EmptyState
                            icon={FileText}
                            title={
                                activeCount > 0
                                    ? 'Nenhum documento encontrado'
                                    : 'Nenhum documento publicado'
                            }
                            description={
                                activeCount > 0
                                    ? 'Tente outro termo ou remova os filtros.'
                                    : 'Ainda não há documentos disponíveis no Portal da Transparência.'
                            }
                            action={
                                activeCount > 0 ? (
                                    <Button variant="outline" onClick={clear}>
                                        Limpar filtros
                                    </Button>
                                ) : undefined
                            }
                        />
                    ) : (
                        <>
                            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                                {documentos.data.map((documento) => (
                                    <li key={documento.id}>
                                        <CartaoDocumento
                                            documento={documento}
                                        />
                                    </li>
                                ))}
                            </ul>
                            <Pagination
                                paginator={documentos}
                                itemLabel="documentos"
                            />
                        </>
                    )}
                </section>

                <VerificarAutenticidade />
            </div>
        </LaiLayout>
    );
}

function CartaoDocumento({ documento }: { documento: DocumentoPublico }) {
    const [copiado, setCopiado] = useState(false);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(documento.hash_sha256);
            setCopiado(true);
            toast.success('Hash copiado');
            setTimeout(() => setCopiado(false), 2000);
        } catch {
            toast.error(
                'Não foi possível copiar. Selecione o hash manualmente.',
            );
        }
    };

    return (
        <article className="group bg-card flex h-full flex-col rounded-2xl border p-5 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10">
            <div className="flex items-start justify-between gap-2">
                <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-medium">
                    {documento.tipo_documental}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                    <ShieldCheck className="size-3" aria-hidden />
                    Público
                </span>
            </div>

            <h3 className="mt-3 line-clamp-2 leading-snug font-semibold">
                {documento.titulo}
            </h3>
            <p className="text-muted-foreground mt-1 line-clamp-2 text-sm">
                {documento.assunto || 'Sem assunto informado'}
            </p>

            <dl className="text-muted-foreground mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs">
                <div className="flex items-center gap-1">
                    <dt className="sr-only">Digitalizado em</dt>
                    <Calendar className="size-3.5" aria-hidden />
                    <dd>{formatarData(documento.data_hora_digitalizacao)}</dd>
                </div>
                <div className="flex items-center gap-1">
                    <dt className="sr-only">Tamanho</dt>
                    <HardDrive className="size-3.5" aria-hidden />
                    <dd>{formatarTamanho(documento.tamanho_arquivo)}</dd>
                </div>
                <div className="flex items-center gap-1">
                    <dt className="sr-only">Formato</dt>
                    <FileText className="size-3.5" aria-hidden />
                    <dd>{documento.formato_arquivo}</dd>
                </div>
            </dl>

            <button
                type="button"
                onClick={copiar}
                title={documento.hash_sha256}
                aria-label={`Copiar hash SHA-256 de ${documento.titulo}`}
                className="bg-muted/60 hover:bg-muted focus-visible:ring-ring/40 mt-4 flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-left font-mono text-xs transition-colors outline-none focus-visible:ring-[3px]"
            >
                <span className="flex items-center gap-1.5 truncate">
                    <Hash
                        className="text-muted-foreground size-3.5 shrink-0"
                        aria-hidden
                    />
                    {abreviarHash(documento.hash_sha256)}
                </span>
                {copiado ? (
                    <Check
                        className="size-4 shrink-0 text-emerald-600"
                        aria-hidden
                    />
                ) : (
                    <Copy
                        className="text-muted-foreground size-4 shrink-0"
                        aria-hidden
                    />
                )}
            </button>

            <div className="mt-auto space-y-2 pt-4">
                <Button asChild className="w-full">
                    <a href={`/lai/${documento.id}/download`}>
                        <Download />
                        Baixar cópia autenticada
                    </a>
                </Button>
                <p className="text-muted-foreground text-center text-[11px]">
                    ZIP com PDF, espelho de metadados e hash · publicado em{' '}
                    {formatarData(documento.publicado_em)}
                </p>
            </div>
        </article>
    );
}

/** Verificação de autenticidade por hash (link público /lai/verificar/{hash}). */
function VerificarAutenticidade() {
    const [hash, setHash] = useState('');
    const [tocado, setTocado] = useState(false);
    const [enviando, setEnviando] = useState(false);

    const limpo = hash.trim().toLowerCase();
    const valido = HASH_VALIDO.test(limpo);
    const erro =
        tocado && limpo && !valido
            ? `O hash SHA-256 tem 64 caracteres hexadecimais (você digitou ${limpo.length}).`
            : undefined;

    const verificar = (e: FormEvent) => {
        e.preventDefault();
        setTocado(true);

        if (!valido) return;

        router.visit(`/lai/verificar/${limpo}`, {
            onStart: () => setEnviando(true),
            onFinish: () => setEnviando(false),
        });
    };

    return (
        <section
            id="verificar"
            aria-labelledby="titulo-verificar"
            className="relative scroll-mt-24 overflow-hidden rounded-3xl border bg-gradient-to-br from-indigo-500/[0.08] via-transparent to-violet-500/[0.08] p-6 sm:p-10"
        >
            <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.2fr]">
                <div className="space-y-3">
                    <span className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl">
                        <SearchCheck className="size-6" aria-hidden />
                    </span>
                    <h2
                        id="titulo-verificar"
                        className="text-2xl font-bold tracking-tight"
                    >
                        Verificar autenticidade
                    </h2>
                    <p className="text-muted-foreground text-pretty">
                        Recebeu uma cópia de documento? Informe o hash SHA-256
                        impresso no espelho de metadados para confirmar que ela
                        foi emitida pelo SisGED e não foi alterada.
                    </p>
                </div>

                <form
                    onSubmit={verificar}
                    noValidate
                    className="bg-card/80 space-y-4 rounded-2xl border p-5 shadow-sm backdrop-blur"
                >
                    <Field
                        label="Hash SHA-256"
                        required
                        error={erro}
                        success={valido ? 'Formato válido' : undefined}
                        hint={
                            !erro && !valido
                                ? '64 caracteres (0–9, a–f).'
                                : undefined
                        }
                    >
                        <Input
                            value={hash}
                            onChange={(e) =>
                                setHash(e.target.value.replace(/\s+/g, ''))
                            }
                            onBlur={() => setTocado(true)}
                            placeholder="Ex.: 3a7bd3e2360a3d29eea436fcfb7e44c735d117c42d1c1835420b6b9942dd4f1b"
                            spellCheck={false}
                            autoComplete="off"
                            maxLength={64}
                            className="font-mono text-xs"
                        />
                    </Field>
                    <Button
                        type="submit"
                        className="w-full"
                        loading={enviando}
                        loadingText="Verificando…"
                        disabled={!limpo}
                    >
                        <ShieldCheck />
                        Verificar documento
                    </Button>
                </form>
            </div>
        </section>
    );
}
