import { Head, Link } from '@inertiajs/react';
import {
    AlarmClock,
    CheckCircle2,
    Eye,
    Inbox,
    Lock,
    MessageSquare,
    SearchX,
    ShieldAlert,
    X,
} from 'lucide-react';
import {
    AdvancedFilters,
    type ChipFiltro,
} from '@/components/sis/advanced-filters';
import { DataTable, type Coluna } from '@/components/sis/data-table';
import { EmptyState } from '@/components/sis/empty-state';
import { Page, PageHeader } from '@/components/sis/page';
import type { Paginado } from '@/components/sis/pagination';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import { useInertiaFilters } from '@/hooks/use-inertia-filters';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import AppLayout from '@/layouts/app-layout';
import { formatarNumero } from '@/lib/format';
import { opcoesDe, statusPedidoEsic } from '@/lib/status';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Pedidos e-SIC', href: '/esic/admin' },
];

interface Pedido {
    id: number;
    protocolo: string;
    nome_solicitante: string;
    email: string;
    assunto: string;
    status: string;
    sigilo: string;
    contem_dados_pessoais: boolean;
    data_pedido: string | null;
    prazo_vigente: string | null;
    esta_vencido: boolean;
}

type Filtros = { busca?: string; status?: string; situacao?: string };

interface Props {
    pedidos: Paginado<Pedido>;
    filtros: Filtros;
    totais: {
        geral: number;
        por_status: Record<string, number>;
        vencidos: number;
    };
}

export default function Index({ pedidos, filtros: iniciais, totais }: Props) {
    const carregando = useNavigationLoading();
    const filtros = useInertiaFilters<Filtros>({
        url: '/esic/admin',
        initial: iniciais,
        debounceKeys: ['busca'],
    });
    const v = filtros.values;

    const emAberto =
        (totais.por_status.RECEBIDO ?? 0) + (totais.por_status.EM_ANALISE ?? 0);

    const chips = [
        v.situacao === 'vencidos' && {
            key: 'vencidos',
            label: 'Somente vencidos',
            onRemove: () => filtros.set('situacao', undefined),
        },
    ].filter(Boolean) as ChipFiltro[];

    const colunas: Coluna<Pedido>[] = [
        {
            key: 'protocolo',
            header: 'Pedido',
            primary: true,
            className: 'max-w-sm',
            cell: (p) => (
                <div className="min-w-0">
                    <div className="flex items-center gap-2">
                        <Link
                            href={`/esic/admin/${p.id}`}
                            className="text-primary focus-visible:ring-ring/40 rounded font-mono text-xs font-semibold outline-none hover:underline focus-visible:ring-2"
                        >
                            {p.protocolo}
                        </Link>
                        {p.sigilo === 'RESTRITO' && (
                            <Lock
                                className="size-3.5 text-amber-600"
                                aria-label="Pedido com sigilo restrito"
                            />
                        )}
                        {p.contem_dados_pessoais && (
                            <ShieldAlert
                                className="size-3.5 text-rose-600"
                                aria-label="Contém dados pessoais (LGPD)"
                            />
                        )}
                    </div>
                    <p className="line-clamp-1 font-medium">{p.assunto}</p>
                </div>
            ),
        },
        {
            key: 'solicitante',
            header: 'Solicitante',
            cell: (p) => (
                <div className="min-w-0">
                    <div className="truncate text-sm font-medium">
                        {p.nome_solicitante}
                    </div>
                    <div className="text-muted-foreground truncate text-xs">
                        {p.email}
                    </div>
                </div>
            ),
        },
        {
            key: 'data_pedido',
            header: 'Recebido em',
            hideOnTablet: true,
            cell: (p) => (
                <span className="text-muted-foreground text-sm tabular-nums">
                    {p.data_pedido ?? '—'}
                </span>
            ),
        },
        {
            key: 'prazo',
            header: 'Prazo',
            cell: (p) =>
                p.esta_vencido ? (
                    <StatusPill tom="danger" icone={AlarmClock}>
                        Vencido em {p.prazo_vigente}
                    </StatusPill>
                ) : (
                    <span className="text-sm tabular-nums">
                        {p.prazo_vigente ?? '—'}
                    </span>
                ),
        },
        {
            key: 'status',
            header: 'Status',
            cell: (p) => (
                <StatusPill grupo={statusPedidoEsic} valor={p.status} />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Pedidos e-SIC" />

            <Page>
                <PageHeader
                    icon={MessageSquare}
                    title="Pedidos de acesso à informação"
                    description="Atenda os pedidos do e-SIC dentro do prazo da LAI: 20 dias, prorrogáveis por mais 10."
                />

                <StatGrid>
                    <StatCard
                        label="Pedidos recebidos"
                        value={formatarNumero(totais.geral)}
                        icon={Inbox}
                        tone="primary"
                    />
                    <StatCard
                        label="Em aberto"
                        value={formatarNumero(emAberto)}
                        icon={MessageSquare}
                        tone="info"
                        hint="Recebidos ou em análise"
                    />
                    <StatCard
                        label="Prazo vencido"
                        value={formatarNumero(totais.vencidos)}
                        icon={AlarmClock}
                        tone={totais.vencidos > 0 ? 'danger' : 'success'}
                        hint={
                            totais.vencidos > 0
                                ? 'Exigem resposta imediata'
                                : 'Tudo dentro do prazo'
                        }
                    />
                    <StatCard
                        label="Respondidos"
                        value={formatarNumero(
                            totais.por_status.RESPONDIDO ?? 0,
                        )}
                        icon={CheckCircle2}
                        tone="success"
                    />
                </StatGrid>

                <AdvancedFilters
                    search={{
                        value: v.busca ?? '',
                        onChange: (valor) =>
                            filtros.set('busca', valor || undefined),
                        placeholder:
                            'Buscar por protocolo, solicitante, e-mail ou assunto…',
                        label: 'Buscar pedidos',
                    }}
                    quick={{
                        label: 'Filtrar por status',
                        value: v.status,
                        onChange: (valor) => filtros.set('status', valor),
                        options: opcoesDe(statusPedidoEsic).map((o) => ({
                            ...o,
                            tom: statusPedidoEsic[o.valor].tom,
                            total: totais.por_status[o.valor] ?? 0,
                        })),
                    }}
                    chips={chips}
                    activeCount={filtros.activeCount}
                    onClear={filtros.clear}
                    saved={{
                        storageKey: 'esic',
                        current: v,
                        onApply: filtros.replace,
                    }}
                    extra={
                        <Button
                            variant={
                                v.situacao === 'vencidos'
                                    ? 'destructive'
                                    : 'outline'
                            }
                            aria-pressed={v.situacao === 'vencidos'}
                            onClick={() =>
                                filtros.set(
                                    'situacao',
                                    v.situacao === 'vencidos'
                                        ? undefined
                                        : 'vencidos',
                                )
                            }
                        >
                            <AlarmClock />
                            <span className="hidden sm:inline">Vencidos</span>
                            {totais.vencidos > 0 && (
                                <span className="tabular-nums opacity-80">
                                    {totais.vencidos}
                                </span>
                            )}
                        </Button>
                    }
                />

                <DataTable
                    caption="Pedidos de acesso à informação"
                    data={pedidos}
                    columns={colunas}
                    getRowId={(p) => p.id}
                    rowHref={(p) => `/esic/admin/${p.id}`}
                    loading={carregando}
                    itemLabel="pedidos"
                    rowClassName={(p) =>
                        p.esta_vencido ? 'bg-rose-500/[0.04]' : undefined
                    }
                    rowActions={(p) => [
                        {
                            label: 'Abrir pedido',
                            icon: Eye,
                            href: `/esic/admin/${p.id}`,
                        },
                    ]}
                    empty={
                        filtros.activeCount > 0 ? (
                            <EmptyState
                                icon={SearchX}
                                title="Nenhum pedido encontrado"
                                description="Ajuste os filtros para ver outros pedidos."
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
                                icon={Inbox}
                                title="Nenhum pedido recebido"
                                description="Os pedidos enviados pelo formulário público do e-SIC aparecem aqui."
                            />
                        )
                    }
                />
            </Page>
        </AppLayout>
    );
}
