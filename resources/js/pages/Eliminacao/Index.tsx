import { Head, Link } from '@inertiajs/react';
import {
    AlertCircle,
    Eye,
    FileStack,
    Flame,
    Gavel,
    Megaphone,
    Plus,
    ScrollText,
    SearchX,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdvancedFilters } from '@/components/sis/advanced-filters';
import { DataTable, type Coluna } from '@/components/sis/data-table';
import { EmptyState } from '@/components/sis/empty-state';
import { Page, PageHeader } from '@/components/sis/page';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { formatarNumero } from '@/lib/format';
import { opcoesDe, statusEdital } from '@/lib/status';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Eliminação de papel', href: '/eliminacao' },
];

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    status: string;
    documentos_count: number;
    impugnacoes_pendentes_count: number;
    criado_por: string | null;
}

const etapas = [
    {
        icone: ScrollText,
        titulo: 'Edital',
        texto: 'Lista os documentos com prazo de guarda vencido',
    },
    {
        icone: Megaphone,
        titulo: 'Publicação',
        texto: 'Abre o prazo para impugnações do público',
    },
    {
        icone: Gavel,
        titulo: 'Ata da CPAD',
        texto: 'A comissão aprova a eliminação',
    },
    {
        icone: Flame,
        titulo: 'Destruição',
        texto: 'O papel é eliminado; a cópia digital permanece',
    },
];

export default function Index({
    editais,
    elegiveis_count,
}: {
    editais: Edital[];
    elegiveis_count: number;
}) {
    const [busca, setBusca] = useState('');
    const [status, setStatus] = useState<string | undefined>();

    const contagem = useMemo(() => {
        const mapa: Record<string, number> = {};
        editais.forEach((e) => (mapa[e.status] = (mapa[e.status] ?? 0) + 1));

        return mapa;
    }, [editais]);

    const filtrados = useMemo(() => {
        const termo = busca.trim().toLowerCase();

        return editais.filter(
            (e) =>
                (!status || e.status === status) &&
                (!termo ||
                    `${e.numero} ${e.titulo}`.toLowerCase().includes(termo)),
        );
    }, [editais, busca, status]);

    const impugnacoesPendentes = editais.reduce(
        (s, e) => s + e.impugnacoes_pendentes_count,
        0,
    );

    const colunas: Coluna<Edital>[] = [
        {
            key: 'numero',
            header: 'Edital',
            primary: true,
            sortable: true,
            sortValue: (e) => e.numero,
            cell: (e) => (
                <div className="min-w-0">
                    <div className="text-primary text-xs font-semibold tracking-wide">
                        {e.numero}
                    </div>
                    <Link
                        href={`/eliminacao/${e.id}`}
                        className="hover:text-primary focus-visible:ring-ring/40 line-clamp-1 rounded font-semibold transition-colors outline-none focus-visible:ring-2"
                    >
                        {e.titulo}
                    </Link>
                    {e.criado_por && (
                        <p className="text-muted-foreground text-xs">
                            por {e.criado_por}
                        </p>
                    )}
                </div>
            ),
        },
        {
            key: 'datas',
            header: 'Emissão · Impugnação até',
            cell: (e) => (
                <span className="text-muted-foreground text-sm tabular-nums">
                    {e.data_emissao ?? '—'} · {e.data_limite_impugnacao ?? '—'}
                </span>
            ),
        },
        {
            key: 'documentos_count',
            header: 'Documentos',
            align: 'right',
            sortable: true,
            sortValue: (e) => e.documentos_count,
            cell: (e) => (
                <span className="font-medium tabular-nums">
                    {formatarNumero(e.documentos_count)}
                </span>
            ),
        },
        {
            key: 'impugnacoes',
            header: 'Impugnações',
            sortable: true,
            sortValue: (e) => e.impugnacoes_pendentes_count,
            cell: (e) =>
                e.impugnacoes_pendentes_count > 0 ? (
                    <StatusPill tom="warning" icone={AlertCircle}>
                        {e.impugnacoes_pendentes_count} pendente
                        {e.impugnacoes_pendentes_count > 1 ? 's' : ''}
                    </StatusPill>
                ) : (
                    <span className="text-muted-foreground text-sm">
                        Nenhuma pendente
                    </span>
                ),
        },
        {
            key: 'status',
            header: 'Status',
            sortable: true,
            sortValue: (e) => e.status,
            cell: (e) => <StatusPill grupo={statusEdital} valor={e.status} />,
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Eliminação de papel" />

            <Page>
                <PageHeader
                    icon={Trash2}
                    title="Eliminação de papel"
                    description="Fluxo da Lei nº 8.159/1991 e da Resolução CONARQ nº 40/2014. A cópia digital e a trilha de auditoria são preservadas para sempre."
                    actions={
                        <Button asChild size="lg">
                            <Link href="/eliminacao/create">
                                <Plus />
                                Novo edital
                            </Link>
                        </Button>
                    }
                />

                <ol
                    className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4"
                    aria-label="Etapas do processo de eliminação"
                >
                    {etapas.map(({ icone: Icone, titulo, texto }, i) => (
                        <li
                            key={titulo}
                            className="bg-card/60 border-border relative flex gap-3 rounded-2xl border border-dashed p-4"
                        >
                            <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-xl">
                                <Icone className="size-[18px]" aria-hidden />
                            </span>
                            <span>
                                <span className="text-muted-foreground block text-[11px] font-semibold tracking-wide uppercase">
                                    Etapa {i + 1}
                                </span>
                                <span className="block text-sm font-semibold">
                                    {titulo}
                                </span>
                                <span className="text-muted-foreground block text-xs">
                                    {texto}
                                </span>
                            </span>
                        </li>
                    ))}
                </ol>

                <StatGrid className="xl:grid-cols-3">
                    <StatCard
                        label="Editais registrados"
                        value={formatarNumero(editais.length)}
                        icon={FileStack}
                        tone="primary"
                    />
                    <StatCard
                        label="Documentos elegíveis"
                        value={formatarNumero(elegiveis_count)}
                        icon={Flame}
                        tone={elegiveis_count > 0 ? 'warning' : 'neutral'}
                        hint="Guarda temporária com prazo vencido"
                        href={
                            elegiveis_count > 0
                                ? '/eliminacao/create'
                                : undefined
                        }
                    />
                    <StatCard
                        label="Impugnações pendentes"
                        value={formatarNumero(impugnacoesPendentes)}
                        icon={AlertCircle}
                        tone={impugnacoesPendentes > 0 ? 'danger' : 'success'}
                        hint={
                            impugnacoesPendentes > 0
                                ? 'Precisam de julgamento'
                                : 'Nada aguardando análise'
                        }
                    />
                </StatGrid>

                <AdvancedFilters
                    search={{
                        value: busca,
                        onChange: setBusca,
                        placeholder: 'Buscar por número ou título…',
                        label: 'Buscar editais',
                    }}
                    quick={{
                        label: 'Filtrar por status',
                        value: status,
                        onChange: setStatus,
                        options: opcoesDe(statusEdital)
                            .filter((o) => contagem[o.valor])
                            .map((o) => ({
                                ...o,
                                tom: statusEdital[o.valor].tom,
                                total: contagem[o.valor],
                            })),
                    }}
                    activeCount={(busca ? 1 : 0) + (status ? 1 : 0)}
                    onClear={() => {
                        setBusca('');
                        setStatus(undefined);
                    }}
                />

                <DataTable
                    caption="Editais de eliminação"
                    data={filtrados}
                    columns={colunas}
                    getRowId={(e) => e.id}
                    rowHref={(e) => `/eliminacao/${e.id}`}
                    rowActions={(e) => [
                        {
                            label: 'Abrir edital',
                            icon: Eye,
                            href: `/eliminacao/${e.id}`,
                        },
                    ]}
                    empty={
                        editais.length === 0 ? (
                            <EmptyState
                                icon={ScrollText}
                                title="Nenhum edital criado"
                                description={
                                    elegiveis_count > 0
                                        ? `Há ${elegiveis_count} documento(s) com prazo de guarda vencido prontos para um edital.`
                                        : 'Quando documentos de guarda temporária vencerem o prazo da TTD, eles poderão ser incluídos aqui.'
                                }
                                action={
                                    <Button asChild>
                                        <Link href="/eliminacao/create">
                                            <Plus />
                                            Criar edital
                                        </Link>
                                    </Button>
                                }
                            />
                        ) : (
                            <EmptyState
                                icon={SearchX}
                                title="Nenhum edital encontrado"
                                description="Revise a busca ou o filtro de status."
                            />
                        )
                    }
                />
            </Page>
        </AppLayout>
    );
}
