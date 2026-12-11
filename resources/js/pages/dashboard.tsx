import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    BadgeCheck,
    FileText,
    HardDrive,
    Inbox,
    LayoutDashboard,
    ScanLine,
    ShieldCheck,
    Upload,
    UserCog,
} from 'lucide-react';
import { Callout } from '@/components/sis/callout';
import { EmptyState } from '@/components/sis/empty-state';
import { Page, PageHeader } from '@/components/sis/page';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import {
    formatarNumero,
    formatarTamanho,
    formatarTempoRelativo,
    pluralizar,
} from '@/lib/format';
import { filtrarPorPermissao, gruposNavegacao } from '@/lib/navigation';
import { resolverStatus, statusDocumento, type Tom } from '@/lib/status';
import { toUrl } from '@/lib/utils';
import type { Auth, BreadcrumbItem } from '@/types';

interface Stats {
    total: number;
    por_status: Record<string, number>;
    por_destinacao: Record<string, number>;
    por_tipo: Record<string, number>;
    tamanho_total: number;
}

interface Documento {
    id: number;
    titulo: string;
    tipo_documental: string;
    status: string;
    created_at: string;
}

interface Props {
    stats: Stats;
    ultimos_documentos: Documento[];
}

const breadcrumbs: BreadcrumbItem[] = [{ title: 'Painel', href: '/dashboard' }];

/** Preenchimento sólido por tom (segmentos da barra de status). */
const PREENCHIMENTO: Record<Tom, string> = {
    neutral: 'bg-slate-400',
    primary: 'bg-indigo-500',
    info: 'bg-sky-500',
    success: 'bg-emerald-500',
    warning: 'bg-amber-500',
    danger: 'bg-rose-500',
    violet: 'bg-violet-500',
};

const ORDEM_STATUS = ['PENDENTE', 'DIGITALIZADO', 'ASSINADO', 'ELIMINADO'];

function saudacao() {
    const hora = new Date().getHours();

    return hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
}

export default function Dashboard({ stats, ultimos_documentos }: Props) {
    const { auth } = usePage().props as { auth?: Auth };
    const permissoes = auth?.permissions ?? [];
    const podeCriar = permissoes.includes('documentos.criar');
    const semPerfil = (auth?.roles ?? []).length === 0;
    const primeiroNome = auth?.user?.name?.split(' ')[0];

    const atalhos = filtrarPorPermissao(gruposNavegacao, permissoes)
        .flatMap((g) => g.items)
        .filter((item) => toUrl(item.href) !== '/dashboard')
        .slice(0, 6);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Painel" />

            <Page>
                <PageHeader
                    icon={LayoutDashboard}
                    eyebrow={`${saudacao()}${primeiroNome ? `, ${primeiroNome}` : ''}`}
                    title="Painel"
                    description="Visão geral do acervo documental digitalizado."
                    actions={
                        podeCriar ? (
                            <Button asChild size="lg">
                                <Link href="/documentos/upload">
                                    <Upload />
                                    Digitalizar documento
                                </Link>
                            </Button>
                        ) : undefined
                    }
                />

                {semPerfil && (
                    <Callout
                        tone="warning"
                        icon={UserCog}
                        title="Perfil de acesso pendente"
                    >
                        Sua conta ainda não tem um perfil de acesso. Peça ao
                        Arquivista Chefe para atribuir um perfil na tela
                        “Usuários e perfis”. Enquanto isso, você verá apenas o
                        painel.
                    </Callout>
                )}

                <StatGrid>
                    <StatCard
                        label="Documentos no acervo"
                        value={formatarNumero(stats.total)}
                        icon={FileText}
                        tone="primary"
                        href={
                            permissoes.includes('documentos.visualizar')
                                ? '/documentos'
                                : undefined
                        }
                    />
                    <StatCard
                        label="Digitalizados"
                        value={formatarNumero(
                            stats.por_status.DIGITALIZADO ?? 0,
                        )}
                        hint="aguardando assinatura"
                        icon={ScanLine}
                        tone="info"
                        href={
                            permissoes.includes('documentos.visualizar')
                                ? '/documentos?status=DIGITALIZADO'
                                : undefined
                        }
                    />
                    <StatCard
                        label="Guarda permanente"
                        value={formatarNumero(
                            stats.por_destinacao.GUARDA_PERMANENTE ?? 0,
                        )}
                        hint="nunca podem ser eliminados"
                        icon={ShieldCheck}
                        tone="success"
                    />
                    <StatCard
                        label="Armazenamento"
                        value={formatarTamanho(stats.tamanho_total)}
                        hint="PDFs no storage privado"
                        icon={HardDrive}
                        tone="violet"
                    />
                </StatGrid>

                <div className="grid gap-6 lg:grid-cols-2">
                    <DistribuicaoStatus
                        porStatus={stats.por_status}
                        total={stats.total}
                    />
                    <TiposMaisFrequentes
                        porTipo={stats.por_tipo}
                        total={stats.total}
                    />
                </div>

                <div className="grid gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                    <section
                        className="bg-card rounded-2xl border shadow-sm"
                        aria-labelledby="titulo-recentes"
                    >
                        <div className="flex items-center justify-between gap-2 border-b px-5 py-4">
                            <div>
                                <h2
                                    id="titulo-recentes"
                                    className="font-semibold"
                                >
                                    Digitalizados recentemente
                                </h2>
                                <p className="text-muted-foreground text-xs">
                                    Os 5 últimos documentos do acervo
                                </p>
                            </div>
                            {permissoes.includes('documentos.visualizar') && (
                                <Button variant="ghost" size="sm" asChild>
                                    <Link href="/documentos">
                                        Ver todos
                                        <ArrowRight />
                                    </Link>
                                </Button>
                            )}
                        </div>
                        {ultimos_documentos.length === 0 ? (
                            <EmptyState
                                compact
                                icon={Inbox}
                                title="Nenhum documento ainda"
                                description="Os documentos digitalizados aparecerão aqui."
                                action={
                                    podeCriar ? (
                                        <Button asChild size="sm">
                                            <Link href="/documentos/upload">
                                                <Upload />
                                                Digitalizar o primeiro
                                            </Link>
                                        </Button>
                                    ) : undefined
                                }
                            />
                        ) : (
                            <ul className="divide-y">
                                {ultimos_documentos.map((doc) => (
                                    <li key={doc.id}>
                                        <Link
                                            href={`/documentos/${doc.id}`}
                                            className="hover:bg-accent/50 focus-visible:bg-accent/50 flex items-center gap-3 px-5 py-3 transition-colors outline-none"
                                        >
                                            <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                                                <FileText
                                                    className="size-4"
                                                    aria-hidden
                                                />
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-sm font-medium">
                                                    {doc.titulo}
                                                </p>
                                                <p className="text-muted-foreground truncate text-xs">
                                                    {doc.tipo_documental} ·{' '}
                                                    {formatarTempoRelativo(
                                                        doc.created_at,
                                                    )}
                                                </p>
                                            </div>
                                            <StatusPill
                                                grupo={statusDocumento}
                                                valor={doc.status}
                                                size="sm"
                                            />
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        )}
                    </section>

                    {atalhos.length > 0 && (
                        <section
                            className="bg-card rounded-2xl border p-5 shadow-sm"
                            aria-labelledby="titulo-atalhos"
                        >
                            <h2 id="titulo-atalhos" className="font-semibold">
                                Acesso rápido
                            </h2>
                            <p className="text-muted-foreground text-xs">
                                Dica:{' '}
                                <kbd className="bg-muted rounded px-1.5 py-0.5 font-mono text-[10px]">
                                    Ctrl K
                                </kbd>{' '}
                                abre a busca global.
                            </p>
                            <ul className="mt-4 grid grid-cols-2 gap-2">
                                {atalhos.map((item) => {
                                    const Icone = item.icon ?? FileText;

                                    return (
                                        <li key={toUrl(item.href)}>
                                            <Link
                                                href={item.href}
                                                className="group hover:border-primary/40 hover:bg-primary/5 focus-visible:ring-ring/40 flex h-full flex-col gap-2 rounded-xl border p-3 text-sm font-medium transition-all duration-300 outline-none hover:-translate-y-0.5 focus-visible:ring-[3px]"
                                            >
                                                <Icone
                                                    className="text-muted-foreground group-hover:text-primary size-5 transition-colors"
                                                    aria-hidden
                                                />
                                                {item.title}
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ul>
                        </section>
                    )}
                </div>
            </Page>
        </AppLayout>
    );
}

/* ------------------------------------------------------------------ */

function DistribuicaoStatus({
    porStatus,
    total,
}: {
    porStatus: Record<string, number>;
    total: number;
}) {
    const chaves = [
        ...ORDEM_STATUS.filter((s) => s in porStatus),
        ...Object.keys(porStatus).filter((s) => !ORDEM_STATUS.includes(s)),
    ];
    const itens = chaves.map((status) => ({
        status,
        qtd: porStatus[status] ?? 0,
        def: resolverStatus(statusDocumento, status),
    }));

    return (
        <section
            className="bg-card rounded-2xl border p-5 shadow-sm"
            aria-labelledby="titulo-status"
        >
            <h2 id="titulo-status" className="font-semibold">
                Documentos por status
            </h2>
            <p className="text-muted-foreground text-xs">
                Ciclo: pendente → digitalizado → assinado
            </p>

            {total === 0 ? (
                <p className="text-muted-foreground mt-6 text-sm">
                    Sem documentos para exibir.
                </p>
            ) : (
                <>
                    {/* Barra segmentada: 2px de respiro entre segmentos, pontas arredondadas. */}
                    <div
                        className="mt-5 flex h-3 gap-0.5"
                        role="img"
                        aria-label="Distribuição por status (detalhes na legenda abaixo)"
                    >
                        {itens
                            .filter((i) => i.qtd > 0)
                            .map((i) => (
                                <div
                                    key={i.status}
                                    className={`${PREENCHIMENTO[i.def.tom]} rounded-[4px] transition-all duration-500 first:rounded-l-full last:rounded-r-full hover:opacity-80`}
                                    style={{
                                        width: `${(i.qtd / total) * 100}%`,
                                    }}
                                    title={`${i.def.rotulo}: ${formatarNumero(i.qtd)} (${Math.round((i.qtd / total) * 100)}%)`}
                                />
                            ))}
                    </div>
                    <ul className="mt-5 grid grid-cols-2 gap-3">
                        {itens.map((i) => {
                            const Icone = i.def.icone ?? BadgeCheck;

                            return (
                                <li
                                    key={i.status}
                                    className="flex items-center gap-2.5 rounded-xl border p-3"
                                >
                                    <span
                                        className={`${PREENCHIMENTO[i.def.tom]} size-2.5 shrink-0 rounded-full`}
                                        aria-hidden
                                    />
                                    <Icone
                                        className="text-muted-foreground size-4 shrink-0"
                                        aria-hidden
                                    />
                                    <span className="min-w-0 flex-1 truncate text-sm">
                                        {i.def.rotulo}
                                    </span>
                                    <span className="text-sm font-semibold tabular-nums">
                                        {formatarNumero(i.qtd)}
                                    </span>
                                </li>
                            );
                        })}
                    </ul>
                </>
            )}
        </section>
    );
}

function TiposMaisFrequentes({
    porTipo,
    total,
}: {
    porTipo: Record<string, number>;
    total: number;
}) {
    const itens = Object.entries(porTipo);
    const maximo = Math.max(1, ...itens.map(([, qtd]) => qtd));

    return (
        <section
            className="bg-card rounded-2xl border p-5 shadow-sm"
            aria-labelledby="titulo-tipos"
        >
            <h2 id="titulo-tipos" className="font-semibold">
                Tipos documentais mais frequentes
            </h2>
            <p className="text-muted-foreground text-xs">Top 5 do acervo</p>

            {itens.length === 0 ? (
                <p className="text-muted-foreground mt-6 text-sm">
                    Sem documentos para exibir.
                </p>
            ) : (
                <ul className="mt-5 space-y-3.5">
                    {itens.map(([tipo, qtd]) => (
                        <li
                            key={tipo}
                            title={`${tipo}: ${pluralizar(qtd, 'documento', 'documentos')}`}
                        >
                            <div className="mb-1.5 flex items-baseline justify-between gap-3 text-sm">
                                <span className="truncate">{tipo}</span>
                                <span className="text-muted-foreground shrink-0 text-xs tabular-nums">
                                    <span className="text-foreground font-semibold">
                                        {formatarNumero(qtd)}
                                    </span>{' '}
                                    ·{' '}
                                    {total > 0
                                        ? Math.round((qtd / total) * 100)
                                        : 0}
                                    %
                                </span>
                            </div>
                            <div className="bg-muted h-2 overflow-hidden rounded-full">
                                <div
                                    className="bg-primary h-full rounded-full transition-all duration-700"
                                    style={{
                                        width: `${(qtd / maximo) * 100}%`,
                                    }}
                                />
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </section>
    );
}
