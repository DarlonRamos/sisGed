import { Head, Link } from '@inertiajs/react';
import {
    Activity,
    Download,
    Eye,
    FilePlus2,
    FileSearch,
    Globe,
    History,
    Monitor,
    ShieldCheck,
    User as UserIcon,
    X,
} from 'lucide-react';
import { useState } from 'react';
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
import {
    Sheet,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
} from '@/components/ui/sheet';
import { useInertiaFilters } from '@/hooks/use-inertia-filters';
import { useNavigationLoading } from '@/hooks/use-navigation-loading';
import AppLayout from '@/layouts/app-layout';
import {
    formatarData,
    formatarDataHora,
    formatarNumero,
    formatarTempoRelativo,
} from '@/lib/format';
import { acaoAuditoria, opcoesDe, resolverStatus } from '@/lib/status';
import type { BreadcrumbItem } from '@/types';

interface Registro {
    id: number;
    acao: string;
    origem?: string | null;
    detalhes: Record<string, unknown> | null;
    ip_origem: string | null;
    user_agent: string | null;
    created_at: string;
    documento: { id: number; titulo: string } | null;
    usuario: { id: number; name: string; email: string } | null;
}

type Filtros = {
    busca?: string;
    acao?: string;
    usuario_id?: string;
    data_inicio?: string;
    data_fim?: string;
    ordem?: string;
};

interface Props {
    registros: Paginado<Registro>;
    acoes: Record<string, number>;
    usuarios: Array<{ id: number; name: string }>;
    totalGeral: number;
    filtros: Filtros;
}

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Auditoria', href: '/auditoria' },
];
const TODOS = '__todos';

export default function Index({
    registros,
    acoes,
    usuarios,
    totalGeral,
    filtros: iniciais,
}: Props) {
    const [detalhe, setDetalhe] = useState<Registro | null>(null);
    const carregando = useNavigationLoading();

    const filtros = useInertiaFilters<Filtros>({
        url: '/auditoria',
        initial: iniciais,
        debounceKeys: ['busca'],
        ignoreForCount: ['ordem'],
    });
    const v = filtros.values;
    const nomeUsuario = usuarios.find(
        (u) => String(u.id) === v.usuario_id,
    )?.name;

    const chips = [
        v.usuario_id && {
            key: 'usuario',
            label: `Usuário: ${nomeUsuario ?? v.usuario_id}`,
            onRemove: () => filtros.set('usuario_id', undefined),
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

    const colunas: Coluna<Registro>[] = [
        {
            key: 'created_at',
            header: 'Quando',
            sortable: true,
            cell: (r) => (
                <div className="whitespace-nowrap">
                    <div className="text-sm font-medium tabular-nums">
                        {formatarDataHora(r.created_at)}
                    </div>
                    <div className="text-muted-foreground text-xs">
                        {formatarTempoRelativo(r.created_at)}
                    </div>
                </div>
            ),
        },
        {
            key: 'acao',
            header: 'Ação',
            cell: (r) => <StatusPill grupo={acaoAuditoria} valor={r.acao} />,
        },
        {
            key: 'documento',
            header: 'Documento',
            primary: true,
            className: 'max-w-xs',
            cell: (r) =>
                r.documento ? (
                    <Link
                        href={`/documentos/${r.documento.id}`}
                        className="hover:text-primary focus-visible:ring-ring/40 line-clamp-1 rounded font-medium transition-colors outline-none focus-visible:ring-2"
                    >
                        {r.documento.titulo}
                    </Link>
                ) : (
                    <span className="text-muted-foreground">Sem documento</span>
                ),
        },
        {
            key: 'usuario',
            header: 'Usuário',
            cell: (r) => (
                <div className="flex min-w-0 items-center gap-2.5">
                    <span
                        aria-hidden
                        className="bg-muted text-muted-foreground hidden size-8 shrink-0 items-center justify-center rounded-full lg:flex"
                    >
                        {r.usuario ? (
                            <UserIcon className="size-4" />
                        ) : (
                            <Globe className="size-4" />
                        )}
                    </span>
                    <div className="min-w-0">
                        <div className="truncate text-sm font-medium">
                            {r.usuario?.name ??
                                (r.origem === 'LAI'
                                    ? 'Visitante (Portal LAI)'
                                    : 'Sistema')}
                        </div>
                        {r.usuario?.email && (
                            <div className="text-muted-foreground truncate text-xs">
                                {r.usuario.email}
                            </div>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: 'ip',
            header: 'IP de origem',
            hideOnTablet: true,
            hideOnMobile: true,
            cell: (r) => (
                <span className="text-muted-foreground font-mono text-xs">
                    {r.ip_origem ?? '—'}
                </span>
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Auditoria" />

            <Page>
                <PageHeader
                    icon={History}
                    title="Trilha de auditoria"
                    description="Histórico imutável de tudo o que foi feito com o acervo: quem, quando, de onde e o quê."
                >
                    <StatusPill tom="success" icone={ShieldCheck}>
                        Registros imutáveis
                    </StatusPill>
                </PageHeader>

                <StatGrid>
                    <StatCard
                        label="Eventos registrados"
                        value={formatarNumero(totalGeral)}
                        icon={Activity}
                        tone="primary"
                    />
                    <StatCard
                        label="Documentos criados"
                        value={formatarNumero(acoes.CRIOU ?? 0)}
                        icon={FilePlus2}
                        tone="info"
                    />
                    <StatCard
                        label="Acessos (ver e baixar)"
                        value={formatarNumero(
                            (acoes.VISUALIZOU ?? 0) + (acoes.BAIXOU ?? 0),
                        )}
                        icon={Eye}
                        tone="violet"
                        hint={
                            <>
                                <Download className="size-3" aria-hidden />{' '}
                                {formatarNumero(acoes.BAIXOU ?? 0)} downloads
                            </>
                        }
                    />
                    <StatCard
                        label="Verificações de integridade"
                        value={formatarNumero(
                            (acoes.VERIFICOU ?? 0) + (acoes.PERIODICA ?? 0),
                        )}
                        icon={ShieldCheck}
                        tone="success"
                    />
                </StatGrid>

                <AdvancedFilters
                    search={{
                        value: v.busca ?? '',
                        onChange: (valor) =>
                            filtros.set('busca', valor || undefined),
                        placeholder:
                            'Buscar por documento, usuário, e-mail ou IP…',
                        label: 'Buscar na auditoria',
                    }}
                    quick={{
                        label: 'Filtrar por ação',
                        allLabel: 'Todas',
                        value: v.acao,
                        onChange: (valor) => filtros.set('acao', valor),
                        options: opcoesDe(acaoAuditoria)
                            .filter(
                                (o) =>
                                    (acoes[o.valor] ?? 0) > 0 ||
                                    v.acao === o.valor,
                            )
                            .map((o) => ({
                                ...o,
                                tom: acaoAuditoria[o.valor].tom,
                                total: acoes[o.valor] ?? 0,
                            })),
                    }}
                    chips={chips}
                    activeCount={filtros.activeCount}
                    onClear={filtros.clear}
                    saved={{
                        storageKey: 'auditoria',
                        current: v,
                        onApply: filtros.replace,
                    }}
                    panel={{
                        values: v,
                        onApply: filtros.setMany,
                        render: (rascunho, alterar) => (
                            <>
                                <Field label="Usuário">
                                    <Select
                                        value={rascunho.usuario_id ?? TODOS}
                                        onValueChange={(valor) =>
                                            alterar(
                                                'usuario_id',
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
                                                Todos os usuários
                                            </SelectItem>
                                            {usuarios.map((u) => (
                                                <SelectItem
                                                    key={u.id}
                                                    value={String(u.id)}
                                                >
                                                    {u.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>
                                <fieldset className="space-y-3">
                                    <legend className="text-sm font-medium">
                                        Período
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
                            </>
                        ),
                    }}
                />

                <DataTable
                    caption="Registros da trilha de auditoria"
                    data={registros}
                    columns={colunas}
                    getRowId={(r) => r.id}
                    loading={carregando}
                    itemLabel="registros"
                    sort={{
                        campo: 'created_at',
                        direcao: (v.ordem as 'asc' | 'desc') ?? 'desc',
                    }}
                    onSortChange={(_, direcao) => filtros.set('ordem', direcao)}
                    rowActions={(r) => [
                        {
                            label: 'Ver detalhes do registro',
                            icon: FileSearch,
                            onSelect: () => setDetalhe(r),
                        },
                        {
                            label: 'Abrir documento',
                            icon: Eye,
                            href: r.documento
                                ? `/documentos/${r.documento.id}`
                                : undefined,
                            hidden: !r.documento,
                        },
                    ]}
                    empty={
                        <EmptyState
                            icon={FileSearch}
                            title={
                                filtros.activeCount > 0
                                    ? 'Nenhum registro encontrado'
                                    : 'Nenhuma ação registrada ainda'
                            }
                            description={
                                filtros.activeCount > 0
                                    ? 'Tente outro período, ação ou usuário.'
                                    : 'As ações sobre documentos aparecerão aqui automaticamente.'
                            }
                            action={
                                filtros.activeCount > 0 && (
                                    <Button
                                        variant="outline"
                                        onClick={filtros.clear}
                                    >
                                        <X />
                                        Limpar filtros
                                    </Button>
                                )
                            }
                        />
                    }
                />
            </Page>

            <Sheet
                open={detalhe !== null}
                onOpenChange={(aberto) => !aberto && setDetalhe(null)}
            >
                <SheetContent className="w-full gap-0 overflow-y-auto p-0 sm:max-w-lg">
                    {detalhe && <DetalheRegistro registro={detalhe} />}
                </SheetContent>
            </Sheet>
        </AppLayout>
    );
}

function DetalheRegistro({ registro }: { registro: Registro }) {
    const acao = resolverStatus(acaoAuditoria, registro.acao);
    const linhas: Array<{
        rotulo: string;
        valor: React.ReactNode;
        mono?: boolean;
    }> = [
        {
            rotulo: 'Documento',
            valor: registro.documento ? (
                <Link
                    href={`/documentos/${registro.documento.id}`}
                    className="text-primary hover:underline"
                >
                    {registro.documento.titulo}
                </Link>
            ) : (
                '—'
            ),
        },
        {
            rotulo: 'Usuário',
            valor: registro.usuario
                ? `${registro.usuario.name} (${registro.usuario.email})`
                : 'Sistema / visitante',
        },
        { rotulo: 'Origem', valor: registro.origem ?? 'APP' },
        {
            rotulo: 'IP de origem',
            valor: registro.ip_origem ?? '—',
            mono: true,
        },
    ];

    return (
        <>
            <SheetHeader className="border-b p-6">
                <StatusPill
                    grupo={acaoAuditoria}
                    valor={registro.acao}
                    className="mb-2"
                />
                <SheetTitle className="text-lg">
                    Registro #{registro.id}
                </SheetTitle>
                <SheetDescription>
                    {acao.rotulo} em {formatarDataHora(registro.created_at)} ·{' '}
                    {formatarTempoRelativo(registro.created_at)}
                </SheetDescription>
            </SheetHeader>

            <div className="space-y-6 p-6">
                <dl className="divide-border/60 divide-y rounded-xl border">
                    {linhas.map((linha) => (
                        <div
                            key={linha.rotulo}
                            className="grid grid-cols-3 gap-3 px-4 py-3 text-sm"
                        >
                            <dt className="text-muted-foreground">
                                {linha.rotulo}
                            </dt>
                            <dd
                                className={`col-span-2 break-words ${linha.mono ? 'font-mono text-xs' : 'font-medium'}`}
                            >
                                {linha.valor}
                            </dd>
                        </div>
                    ))}
                </dl>

                <section className="space-y-2">
                    <h3 className="flex items-center gap-2 text-sm font-semibold">
                        <Monitor
                            className="text-muted-foreground size-4"
                            aria-hidden
                        />
                        Navegador (user agent)
                    </h3>
                    <p className="bg-muted/60 text-muted-foreground rounded-xl p-3 font-mono text-xs break-all">
                        {registro.user_agent ?? '—'}
                    </p>
                </section>

                <section className="space-y-2">
                    <h3 className="text-sm font-semibold">
                        Detalhes adicionais
                    </h3>
                    {registro.detalhes &&
                    Object.keys(registro.detalhes).length > 0 ? (
                        <pre className="bg-muted/60 max-h-80 overflow-auto rounded-xl p-4 font-mono text-xs leading-relaxed">
                            {JSON.stringify(registro.detalhes, null, 2)}
                        </pre>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Sem detalhes adicionais.
                        </p>
                    )}
                </section>
            </div>
        </>
    );
}
