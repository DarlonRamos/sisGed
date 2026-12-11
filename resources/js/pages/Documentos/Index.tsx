import { Head, Link, usePage } from '@inertiajs/react';
import {
    Archive,
    BadgeCheck,
    Download,
    Eye,
    FilePlus2,
    FileSearch,
    FileText,
    ScanLine,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useCallback } from 'react';
import {
    AdvancedFilters,
    type ChipFiltro,
} from '@/components/sis/advanced-filters';
import { DataTable, type Coluna } from '@/components/sis/data-table';
import { EmptyState } from '@/components/sis/empty-state';
import { Field } from '@/components/sis/form';
import { Page, PageHeader } from '@/components/sis/page';
import type { Paginado } from '@/components/sis/pagination';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useInertiaFilters } from '@/hooks/use-inertia-filters';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import AppLayout from '@/layouts/app-layout';
import {
    formatarData,
    formatarDataHora,
    formatarNumero,
    formatarTamanho,
} from '@/lib/format';
import {
    destinacaoFinal,
    opcoesDe,
    resolverStatus,
    statusDocumento,
} from '@/lib/status';
import type { Auth, BreadcrumbItem } from '@/types';

interface Documento {
    id: number;
    titulo: string;
    assunto: string | null;
    tipo_documental: string;
    hash_sha256: string;
    status: string;
    destinacao_final: string;
    data_hora_digitalizacao: string;
    operador_responsavel_nome: string;
    tamanho_arquivo: number;
    created_at: string;
}

type Filtros = {
    busca?: string;
    status?: string;
    tipo_documental?: string;
    destinacao_final?: string;
    data_inicio?: string;
    data_fim?: string;
    ordenar?: string;
    ordem?: string;
    por_pagina?: string;
};

interface Props {
    documentos: Paginado<Documento>;
    tiposDocumentais: string[];
    totais: {
        geral: number;
        por_status: Record<string, number>;
        guarda_permanente: number;
    };
    filtros: Filtros;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Documentos', href: '/documentos' },
];

const TODOS = '__todos';

async function sugerirDocumentos(termo: string): Promise<string[]> {
    const resposta = await fetch(
        `/documentos/sugestoes?q=${encodeURIComponent(termo)}`,
        { headers: { Accept: 'application/json' } },
    );

    if (!resposta.ok) {
        return [];
    }

    const dados = (await resposta.json()) as Array<{ titulo: string }>;

    return [...new Set(dados.map((d) => d.titulo))];
}

export default function Index({
    documentos,
    tiposDocumentais,
    totais,
    filtros: filtrosIniciais,
}: Props) {
    const { auth } = usePage().props as { auth?: Auth };
    const podeCriar = auth?.permissions?.includes('documentos.criar') ?? false;
    const podeBaixar =
        auth?.permissions?.includes('documentos.baixar') ?? false;
    const carregando = useNavigationLoading();

    const filtros = useInertiaFilters<Filtros>({
        url: '/documentos',
        initial: filtrosIniciais,
        debounceKeys: ['busca'],
        ignoreForCount: ['ordenar', 'ordem', 'por_pagina'],
    });
    const v = filtros.values;

    const chips: ChipFiltro[] = [
        v.tipo_documental && {
            key: 'tipo',
            label: `Tipo: ${v.tipo_documental}`,
            onRemove: () => filtros.set('tipo_documental', undefined),
        },
        v.destinacao_final && {
            key: 'destinacao',
            label: resolverStatus(destinacaoFinal, v.destinacao_final).rotulo,
            onRemove: () => filtros.set('destinacao_final', undefined),
        },
        v.data_inicio && {
            key: 'inicio',
            label: `A partir de ${formatarData(v.data_inicio)}`,
            onRemove: () => filtros.set('data_inicio', undefined),
        },
        v.data_fim && {
            key: 'fim',
            label: `Até ${formatarData(v.data_fim)}`,
            onRemove: () => filtros.set('data_fim', undefined),
        },
    ].filter(Boolean) as ChipFiltro[];

    const sugerir = useCallback(sugerirDocumentos, []);

    const colunas: Coluna<Documento>[] = [
        {
            key: 'titulo',
            header: 'Documento',
            sortable: true,
            primary: true,
            className: 'max-w-md',
            cell: (doc) => (
                <div className="flex min-w-0 items-start gap-3">
                    <span
                        aria-hidden
                        className="bg-primary/10 text-primary mt-0.5 hidden size-9 shrink-0 items-center justify-center rounded-lg sm:flex"
                    >
                        <FileText className="size-4" />
                    </span>
                    <div className="min-w-0">
                        <Link
                            href={`/documentos/${doc.id}`}
                            className="text-foreground hover:text-primary focus-visible:ring-ring/40 line-clamp-1 rounded font-semibold transition-colors outline-none focus-visible:ring-2"
                        >
                            {doc.titulo}
                        </Link>
                        <p className="text-muted-foreground line-clamp-1 text-xs">
                            {doc.assunto || doc.operador_responsavel_nome}
                        </p>
                    </div>
                </div>
            ),
        },
        {
            key: 'tipo_documental',
            header: 'Tipo',
            sortable: true,
            cell: (doc) => (
                <span className="text-sm">{doc.tipo_documental}</span>
            ),
        },
        {
            key: 'data_hora_digitalizacao',
            header: 'Digitalizado em',
            sortable: true,
            cell: (doc) => (
                <span className="text-muted-foreground text-sm tabular-nums">
                    {formatarDataHora(doc.data_hora_digitalizacao)}
                </span>
            ),
        },
        {
            key: 'tamanho_arquivo',
            header: 'Tamanho',
            sortable: true,
            align: 'right',
            hideOnTablet: true,
            cell: (doc) => (
                <span className="text-muted-foreground text-sm tabular-nums">
                    {formatarTamanho(doc.tamanho_arquivo)}
                </span>
            ),
        },
        {
            key: 'destinacao_final',
            header: 'Destinação',
            hideOnTablet: true,
            hideOnMobile: true,
            cell: (doc) => (
                <StatusPill
                    grupo={destinacaoFinal}
                    valor={doc.destinacao_final}
                    size="sm"
                />
            ),
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            cell: (doc) => (
                <StatusPill grupo={statusDocumento} valor={doc.status} />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Documentos digitalizados" />

            <Page>
                <PageHeader
                    icon={FileText}
                    title="Documentos digitalizados"
                    description="Consulte, filtre e audite as cópias digitais do acervo físico."
                    actions={
                        podeCriar && (
                            <Button asChild size="lg">
                                <Link href="/documentos/upload">
                                    <FilePlus2 />
                                    Digitalizar documento
                                </Link>
                            </Button>
                        )
                    }
                />

                <StatGrid>
                    <StatCard
                        label="Total no acervo"
                        value={formatarNumero(totais.geral)}
                        icon={Archive}
                        tone="primary"
                        hint="Todas as cópias digitais registradas"
                    />
                    <StatCard
                        label="Digitalizados"
                        value={formatarNumero(
                            totais.por_status.DIGITALIZADO ?? 0,
                        )}
                        icon={ScanLine}
                        tone="info"
                        hint="Aguardando assinatura"
                    />
                    <StatCard
                        label="Assinados"
                        value={formatarNumero(totais.por_status.ASSINADO ?? 0)}
                        icon={BadgeCheck}
                        tone="success"
                        hint="Com validade jurídica"
                    />
                    <StatCard
                        label="Guarda permanente"
                        value={formatarNumero(totais.guarda_permanente)}
                        icon={ShieldCheck}
                        tone="violet"
                        hint="Papel nunca pode ser eliminado"
                    />
                </StatGrid>

                <AdvancedFilters
                    search={{
                        value: v.busca ?? '',
                        onChange: (valor) =>
                            filtros.set('busca', valor || undefined),
                        placeholder: 'Buscar por título, assunto ou operador…',
                        label: 'Buscar documentos',
                        suggest: sugerir,
                    }}
                    quick={{
                        label: 'Filtrar por status',
                        value: v.status,
                        onChange: (valor) => filtros.set('status', valor),
                        options: opcoesDe(statusDocumento).map((opcao) => ({
                            ...opcao,
                            tom: statusDocumento[opcao.valor].tom,
                            total: totais.por_status[opcao.valor] ?? 0,
                        })),
                    }}
                    chips={chips}
                    activeCount={filtros.activeCount}
                    onClear={filtros.clear}
                    saved={{
                        storageKey: 'documentos',
                        current: v,
                        onApply: (valores) => filtros.replace(valores),
                    }}
                    panel={{
                        values: v,
                        onApply: (valores) => filtros.setMany(valores),
                        render: (rascunho, alterar) => (
                            <>
                                <Field label="Tipo documental">
                                    <Select
                                        value={
                                            rascunho.tipo_documental ?? TODOS
                                        }
                                        onValueChange={(valor) =>
                                            alterar(
                                                'tipo_documental',
                                                valor === TODOS
                                                    ? undefined
                                                    : valor,
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={TODOS}>
                                                Todos os tipos
                                            </SelectItem>
                                            {tiposDocumentais.map((tipo) => (
                                                <SelectItem
                                                    key={tipo}
                                                    value={tipo}
                                                >
                                                    {tipo}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>

                                <Field label="Destinação final">
                                    <Select
                                        value={
                                            rascunho.destinacao_final ?? TODOS
                                        }
                                        onValueChange={(valor) =>
                                            alterar(
                                                'destinacao_final',
                                                valor === TODOS
                                                    ? undefined
                                                    : valor,
                                            )
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value={TODOS}>
                                                Todas
                                            </SelectItem>
                                            <SelectItem value="GUARDA_TEMPORARIA">
                                                Guarda temporária
                                            </SelectItem>
                                            <SelectItem value="GUARDA_PERMANENTE">
                                                Guarda permanente
                                            </SelectItem>
                                        </SelectContent>
                                    </Select>
                                </Field>

                                <fieldset className="space-y-3">
                                    <legend className="text-sm font-medium">
                                        Período de cadastro
                                    </legend>
                                    <div className="grid grid-cols-2 gap-3">
                                        <Field label="De">
                                            <Input
                                                type="date"
                                                value={
                                                    rascunho.data_inicio ?? ''
                                                }
                                                max={rascunho.data_fim}
                                                onChange={(e) =>
                                                    alterar(
                                                        'data_inicio',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                        <Field label="Até">
                                            <Input
                                                type="date"
                                                value={rascunho.data_fim ?? ''}
                                                min={rascunho.data_inicio}
                                                onChange={(e) =>
                                                    alterar(
                                                        'data_fim',
                                                        e.target.value,
                                                    )
                                                }
                                            />
                                        </Field>
                                    </div>
                                </fieldset>

                                <Field label="Itens por página">
                                    <Select
                                        value={rascunho.por_pagina ?? '15'}
                                        onValueChange={(valor) =>
                                            alterar('por_pagina', valor)
                                        }
                                    >
                                        <SelectTrigger className="w-full">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {['10', '15', '25', '50'].map(
                                                (n) => (
                                                    <SelectItem
                                                        key={n}
                                                        value={n}
                                                    >
                                                        {n} por página
                                                    </SelectItem>
                                                ),
                                            )}
                                        </SelectContent>
                                    </Select>
                                </Field>
                            </>
                        ),
                    }}
                />

                <DataTable
                    caption="Documentos digitalizados do acervo"
                    data={documentos}
                    columns={colunas}
                    getRowId={(doc) => doc.id}
                    rowHref={(doc) => `/documentos/${doc.id}`}
                    loading={carregando}
                    itemLabel="documentos"
                    sort={{
                        campo: v.ordenar ?? 'created_at',
                        direcao:
                            (v.ordem as 'asc' | 'desc' | undefined) ?? 'desc',
                    }}
                    onSortChange={(campo, direcao) =>
                        filtros.setMany({ ordenar: campo, ordem: direcao })
                    }
                    rowActions={(doc) => [
                        {
                            label: 'Ver detalhes',
                            icon: Eye,
                            href: `/documentos/${doc.id}`,
                        },
                        {
                            label: 'Baixar PDF',
                            icon: Download,
                            href: `/documentos/${doc.id}/download`,
                            external: true,
                            hidden: !podeBaixar,
                        },
                        {
                            label: 'Verificar integridade',
                            icon: ShieldCheck,
                            href: `/documentos/${doc.id}/verificar`,
                        },
                    ]}
                    empty={
                        filtros.activeCount > 0 ? (
                            <EmptyState
                                icon={FileSearch}
                                title="Nenhum documento corresponde aos filtros"
                                description="Ajuste os critérios ou limpe os filtros para ver todo o acervo."
                                action={
                                    <Button
                                        variant="outline"
                                        onClick={filtros.clear}
                                    >
                                        <X />
                                        Limpar filtros
                                    </Button>
                                }
                            />
                        ) : (
                            <EmptyState
                                icon={FileText}
                                title="O acervo ainda está vazio"
                                description="Digitalize o primeiro documento físico para começar a montar o repositório."
                                action={
                                    podeCriar && (
                                        <Button asChild>
                                            <Link href="/documentos/upload">
                                                <FilePlus2 />
                                                Digitalizar documento
                                            </Link>
                                        </Button>
                                    )
                                }
                            />
                        )
                    }
                />
            </Page>
        </AppLayout>
    );
}
