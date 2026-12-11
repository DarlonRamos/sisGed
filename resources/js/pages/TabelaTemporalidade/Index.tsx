import { Head, Link, router } from '@inertiajs/react';
import {
    Archive,
    Files,
    Flame,
    Pencil,
    Plus,
    SearchX,
    Table2,
    Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { AdvancedFilters } from '@/components/sis/advanced-filters';
import { ConfirmDialog } from '@/components/sis/confirm-dialog';
import { DataTable, type Coluna } from '@/components/sis/data-table';
import { EmptyState } from '@/components/sis/empty-state';
import { Page, PageHeader } from '@/components/sis/page';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { formatarNumero, pluralizar } from '@/lib/format';
import { destinacaoFinal } from '@/lib/status';
import type { BreadcrumbItem } from '@/types';

interface TTD {
    id: number;
    tipo_documental: string;
    prazo_guarda_corrente: number;
    prazo_guarda_intermediaria: number;
    destinacao_final: 'GUARDA_PERMANENTE' | 'ELIMINACAO';
    base_legal: string | null;
    observacoes: string | null;
    documentos_count: number;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Tabela de Temporalidade', href: '/ttd' },
];

function normalizar(texto: string) {
    return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export default function Index({ ttds }: { ttds: TTD[] }) {
    const [busca, setBusca] = useState('');
    const [destinacao, setDestinacao] = useState<string | undefined>();
    const [excluindo, setExcluindo] = useState<TTD | null>(null);
    const [processando, setProcessando] = useState(false);

    const filtradas = useMemo(() => {
        const termo = normalizar(busca.trim());

        return ttds.filter(
            (t) =>
                (!destinacao || t.destinacao_final === destinacao) &&
                (!termo ||
                    normalizar(
                        `${t.tipo_documental} ${t.base_legal ?? ''}`,
                    ).includes(termo)),
        );
    }, [ttds, busca, destinacao]);

    const totalDocumentos = ttds.reduce(
        (soma, t) => soma + t.documentos_count,
        0,
    );
    const permanentes = ttds.filter(
        (t) => t.destinacao_final === 'GUARDA_PERMANENTE',
    ).length;
    const filtrosAtivos = (busca ? 1 : 0) + (destinacao ? 1 : 0);

    const pedirExclusao = (ttd: TTD) => {
        if (ttd.documentos_count > 0) {
            toast.error('Esta TTD não pode ser excluída', {
                description: `Há ${pluralizar(ttd.documentos_count, 'documento vinculado', 'documentos vinculados')} a ela.`,
            });

            return;
        }

        setExcluindo(ttd);
    };

    const excluir = () => {
        if (!excluindo) {
            return;
        }

        router.delete(`/ttd/${excluindo.id}`, {
            preserveScroll: true,
            onStart: () => setProcessando(true),
            onFinish: () => {
                setProcessando(false);
                setExcluindo(null);
            },
        });
    };

    const colunas: Coluna<TTD>[] = [
        {
            key: 'tipo_documental',
            header: 'Tipo documental',
            primary: true,
            sortable: true,
            sortValue: (t) => t.tipo_documental,
            cell: (t) => (
                <div className="min-w-0">
                    <Link
                        href={`/ttd/${t.id}/edit`}
                        className="hover:text-primary focus-visible:ring-ring/40 rounded font-semibold transition-colors outline-none focus-visible:ring-2"
                    >
                        {t.tipo_documental}
                    </Link>
                    {t.base_legal && (
                        <p className="text-muted-foreground line-clamp-1 text-xs">
                            {t.base_legal}
                        </p>
                    )}
                </div>
            ),
        },
        {
            key: 'prazos',
            header: 'Prazos de guarda',
            sortable: true,
            sortValue: (t) =>
                t.prazo_guarda_corrente + t.prazo_guarda_intermediaria,
            cell: (t) => (
                <BarraPrazos
                    corrente={t.prazo_guarda_corrente}
                    intermediaria={t.prazo_guarda_intermediaria}
                />
            ),
        },
        {
            key: 'destinacao_final',
            header: 'Destinação final',
            sortable: true,
            sortValue: (t) => t.destinacao_final,
            cell: (t) => (
                <StatusPill
                    grupo={destinacaoFinal}
                    valor={t.destinacao_final}
                />
            ),
        },
        {
            key: 'documentos_count',
            header: 'Documentos',
            align: 'right',
            sortable: true,
            sortValue: (t) => t.documentos_count,
            cell: (t) => (
                <span className="text-sm font-medium tabular-nums">
                    {formatarNumero(t.documentos_count)}
                </span>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Tabela de Temporalidade" />

            <Page>
                <PageHeader
                    icon={Table2}
                    title="Tabela de Temporalidade (TTD)"
                    description="Prazos de guarda e destinação final de cada tipo documental, conforme a Lei nº 8.159/1991."
                    actions={
                        <Button asChild size="lg">
                            <Link href="/ttd/create">
                                <Plus />
                                Nova TTD
                            </Link>
                        </Button>
                    }
                />

                <StatGrid>
                    <StatCard
                        label="Tipos documentais"
                        value={formatarNumero(ttds.length)}
                        icon={Table2}
                        tone="primary"
                    />
                    <StatCard
                        label="Guarda permanente"
                        value={formatarNumero(permanentes)}
                        icon={Archive}
                        tone="violet"
                    />
                    <StatCard
                        label="Passíveis de eliminação"
                        value={formatarNumero(ttds.length - permanentes)}
                        icon={Flame}
                        tone="warning"
                    />
                    <StatCard
                        label="Documentos classificados"
                        value={formatarNumero(totalDocumentos)}
                        icon={Files}
                        tone="info"
                    />
                </StatGrid>

                <AdvancedFilters
                    search={{
                        value: busca,
                        onChange: setBusca,
                        placeholder:
                            'Buscar por tipo documental ou base legal…',
                        label: 'Buscar TTD',
                    }}
                    quick={{
                        label: 'Filtrar por destinação',
                        allLabel: 'Todas',
                        value: destinacao,
                        onChange: setDestinacao,
                        options: [
                            {
                                valor: 'GUARDA_PERMANENTE',
                                rotulo: 'Guarda permanente',
                                tom: 'violet',
                                total: permanentes,
                            },
                            {
                                valor: 'ELIMINACAO',
                                rotulo: 'Eliminação',
                                tom: 'warning',
                                total: ttds.length - permanentes,
                            },
                        ],
                    }}
                    activeCount={filtrosAtivos}
                    onClear={() => {
                        setBusca('');
                        setDestinacao(undefined);
                    }}
                />

                <DataTable
                    caption="Tabelas de temporalidade cadastradas"
                    data={filtradas}
                    columns={colunas}
                    getRowId={(t) => t.id}
                    rowHref={(t) => `/ttd/${t.id}/edit`}
                    rowActions={(t) => [
                        {
                            label: 'Editar',
                            icon: Pencil,
                            href: `/ttd/${t.id}/edit`,
                        },
                        {
                            label: 'Excluir',
                            icon: Trash2,
                            destructive: true,
                            separatorBefore: true,
                            onSelect: () => pedirExclusao(t),
                        },
                    ]}
                    empty={
                        ttds.length === 0 ? (
                            <EmptyState
                                icon={Table2}
                                title="Nenhuma TTD cadastrada"
                                description="Cadastre os tipos documentais do órgão para controlar prazos e destinação do papel."
                                action={
                                    <Button asChild>
                                        <Link href="/ttd/create">
                                            <Plus />
                                            Cadastrar primeira TTD
                                        </Link>
                                    </Button>
                                }
                            />
                        ) : (
                            <EmptyState
                                icon={SearchX}
                                title="Nenhuma TTD encontrada"
                                description="Revise a busca ou o filtro de destinação."
                            />
                        )
                    }
                />
            </Page>

            <ConfirmDialog
                open={excluindo !== null}
                onOpenChange={(aberto) => !aberto && setExcluindo(null)}
                tone="destructive"
                icon={Trash2}
                title="Excluir esta TTD?"
                description={
                    <>
                        A tabela de{' '}
                        <strong className="text-foreground">
                            {excluindo?.tipo_documental}
                        </strong>{' '}
                        será removida. Esta ação não pode ser desfeita.
                    </>
                }
                confirmLabel="Excluir TTD"
                loading={processando}
                onConfirm={excluir}
            />
        </AppLayout>
    );
}

/** Barra proporcional: fase corrente + intermediária, em anos. */
function BarraPrazos({
    corrente,
    intermediaria,
}: {
    corrente: number;
    intermediaria: number;
}) {
    const total = corrente + intermediaria;
    const pct = total === 0 ? 0 : (corrente / total) * 100;

    return (
        <div className="w-44 space-y-1.5">
            <div className="flex items-baseline justify-between text-xs">
                <span className="text-foreground text-sm font-semibold tabular-nums">
                    {pluralizar(total, 'ano', 'anos')}
                </span>
                <span className="text-muted-foreground tabular-nums">
                    {corrente} + {intermediaria}
                </span>
            </div>
            <div
                className="bg-muted flex h-1.5 overflow-hidden rounded-full"
                role="img"
                aria-label={`${corrente} anos na fase corrente e ${intermediaria} na intermediária`}
            >
                <span
                    className="bg-primary h-full transition-all duration-500"
                    style={{ width: `${pct}%` }}
                />
                <span className="h-full flex-1 bg-sky-400/70" />
            </div>
        </div>
    );
}
