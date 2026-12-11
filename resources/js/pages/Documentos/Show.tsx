import { Head, Link, router, usePage } from '@inertiajs/react';
import {
    Archive,
    CalendarClock,
    Download,
    Eye,
    FileText,
    Globe,
    Lock,
    PenLine,
    ScanLine,
    ShieldAlert,
    ShieldCheck,
    Table2,
    Trash2,
    type LucideIcon,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Callout } from '@/components/sis/callout';
import { ConfirmDialog } from '@/components/sis/confirm-dialog';
import { HashBlock } from '@/components/sis/hash-block';
import { Page, PageHeader } from '@/components/sis/page';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import {
    formatarData,
    formatarDataHora,
    formatarTamanho,
    pluralizar,
} from '@/lib/format';
import {
    destinacaoFinal,
    statusAssinatura,
    statusDocumento,
} from '@/lib/status';
import { cn } from '@/lib/utils';
import type { Auth, BreadcrumbItem } from '@/types';

interface TTD {
    id: number;
    tipo_documental: string;
    prazo_guarda_corrente: number;
    prazo_guarda_intermediaria: number;
    destinacao_final: 'GUARDA_PERMANENTE' | 'ELIMINACAO';
    base_legal: string | null;
    observacoes: string | null;
}

interface Documento {
    id: number;
    titulo: string;
    assunto: string | null;
    data_emissao_original_papel: string | null;
    localizacao_fisica_original: string | null;
    tipo_documental: string;
    tabela_temporalidade_id: number | null;
    tabela_temporalidade?: TTD | null;
    suporte_original: string;
    caminho_arquivo: string;
    hash_sha256: string;
    tamanho_arquivo: number;
    formato_arquivo: string;
    resolucao_dpi: number;
    data_hora_digitalizacao: string;
    operador_responsavel_cpf: string;
    operador_responsavel_nome: string;
    equipamento_scanner: string | null;
    destinacao_final: string;
    status: string;
    publico: boolean;
    publicado_em: string | null;
    created_at: string;
}

interface Assinatura {
    id: number;
    tipo: 'SIMULADA' | 'ICP_BRASIL';
    status: 'ASSINADA' | 'INVALIDA' | 'REVOGADA';
    algoritmo: string;
    hash_documento: string;
    certificado_titular: string | null;
    certificado_emissor: string | null;
    assinado_em: string | null;
    carimbo_tempo: string | null;
    detalhes?: {
        simulada?: boolean;
        aviso?: string;
        usuario_nome?: string;
    } | null;
}

interface Props {
    documento: Documento;
    assinatura?: Assinatura | null;
}

export default function Show({ documento, assinatura }: Props) {
    const { auth } = usePage().props as { auth?: Auth };
    const pode = (permissao: string) =>
        auth?.permissions?.includes(permissao) ?? false;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Documentos', href: '/documentos' },
        { title: documento.titulo, href: `/documentos/${documento.id}` },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={documento.titulo} />

            <Page size="full" className="max-w-7xl">
                <PageHeader
                    icon={FileText}
                    eyebrow={documento.tipo_documental}
                    title={documento.titulo}
                    description={documento.assunto || 'Sem assunto informado'}
                    actions={
                        <>
                            <Button variant="outline" asChild>
                                <Link
                                    href={`/documentos/${documento.id}/verificar`}
                                >
                                    <ShieldCheck />
                                    Verificar integridade
                                </Link>
                            </Button>
                            <Button variant="secondary" asChild>
                                <a
                                    href={`/documentos/${documento.id}/visualizar`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                >
                                    <Eye />
                                    Visualizar
                                </a>
                            </Button>
                            {pode('documentos.baixar') && (
                                <Button asChild>
                                    <a
                                        href={`/documentos/${documento.id}/download`}
                                    >
                                        <Download />
                                        Baixar PDF
                                    </a>
                                </Button>
                            )}
                        </>
                    }
                >
                    <div className="flex flex-wrap gap-2">
                        <StatusPill
                            grupo={statusDocumento}
                            valor={documento.status}
                        />
                        <StatusPill
                            grupo={destinacaoFinal}
                            valor={documento.destinacao_final}
                        />
                        {documento.publico && (
                            <StatusPill tom="success" icone={Globe}>
                                No Portal LAI
                            </StatusPill>
                        )}
                    </div>
                </PageHeader>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                    <div className="space-y-6">
                        <Secao
                            icone={Archive}
                            titulo="Documento físico original"
                        >
                            <Dados
                                itens={[
                                    [
                                        'Tipo documental',
                                        documento.tipo_documental,
                                    ],
                                    [
                                        'Data de emissão',
                                        formatarData(
                                            documento.data_emissao_original_papel,
                                        ),
                                    ],
                                    [
                                        'Suporte original',
                                        documento.suporte_original || '—',
                                    ],
                                    [
                                        'Localização física',
                                        documento.localizacao_fisica_original ||
                                            '—',
                                    ],
                                ]}
                            />
                        </Secao>

                        <Secao icone={ScanLine} titulo="Digitalização">
                            <Dados
                                itens={[
                                    [
                                        'Data e hora',
                                        formatarDataHora(
                                            documento.data_hora_digitalizacao,
                                        ),
                                    ],
                                    [
                                        'Operador responsável',
                                        <>
                                            {
                                                documento.operador_responsavel_nome
                                            }
                                            <span className="text-muted-foreground block font-mono text-xs">
                                                CPF{' '}
                                                {
                                                    documento.operador_responsavel_cpf
                                                }
                                            </span>
                                        </>,
                                    ],
                                    [
                                        'Equipamento',
                                        documento.equipamento_scanner || '—',
                                    ],
                                    [
                                        'Resolução',
                                        `${documento.resolucao_dpi} DPI`,
                                    ],
                                    ['Formato', documento.formato_arquivo],
                                    [
                                        'Tamanho',
                                        formatarTamanho(
                                            documento.tamanho_arquivo,
                                        ),
                                    ],
                                ]}
                            />
                        </Secao>

                        <Secao
                            icone={ShieldCheck}
                            titulo="Integridade do arquivo"
                            descricao="Hash SHA-256 calculado no momento da digitalização."
                        >
                            <div className="space-y-4">
                                <HashBlock value={documento.hash_sha256} />
                                <div>
                                    <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                                        Caminho no storage
                                    </p>
                                    <p className="font-mono text-xs break-all">
                                        {documento.caminho_arquivo}
                                    </p>
                                </div>
                            </div>
                        </Secao>

                        <CartaoTtd
                            ttd={documento.tabela_temporalidade}
                            podeEditar={pode('ttd.gerenciar')}
                        />
                    </div>

                    <aside className="space-y-6 lg:sticky lg:top-20">
                        <CartaoPublicacao
                            documento={documento}
                            podePublicar={pode('lai.publicar')}
                        />
                        <CartaoAssinatura
                            documento={documento}
                            assinatura={assinatura ?? null}
                            podeAssinar={pode('documentos.assinar')}
                        />
                    </aside>
                </div>
            </Page>
        </AppLayout>
    );
}

/* ------------------------------------------------------------------ */

function Secao({
    icone: Icone,
    titulo,
    descricao,
    children,
    acoes,
    className,
}: {
    icone: LucideIcon;
    titulo: string;
    descricao?: ReactNode;
    children: ReactNode;
    acoes?: ReactNode;
    className?: string;
}) {
    return (
        <section
            className={cn('bg-card rounded-2xl border shadow-sm', className)}
        >
            <header className="flex items-start gap-3 border-b px-5 py-4">
                <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <Icone className="size-4.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                    <h2 className="font-semibold">{titulo}</h2>
                    {descricao && (
                        <p className="text-muted-foreground text-sm">
                            {descricao}
                        </p>
                    )}
                </div>
                {acoes}
            </header>
            <div className="p-5">{children}</div>
        </section>
    );
}

function Dados({ itens }: { itens: Array<[string, ReactNode]> }) {
    return (
        <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
            {itens.map(([rotulo, valor]) => (
                <div key={rotulo}>
                    <dt className="text-muted-foreground text-xs">{rotulo}</dt>
                    <dd className="mt-0.5 text-sm font-medium">{valor}</dd>
                </div>
            ))}
        </dl>
    );
}

/* ------------------------------------------------------------------ */

function CartaoTtd({
    ttd,
    podeEditar,
}: {
    ttd: TTD | null | undefined;
    podeEditar: boolean;
}) {
    if (!ttd) {
        return (
            <Callout
                tone="warning"
                icon={Table2}
                title="Sem tabela de temporalidade vinculada"
            >
                Este documento não possui uma TTD associada. Isso pode ter
                ocorrido antes da implementação do vínculo.
            </Callout>
        );
    }

    const total = ttd.prazo_guarda_corrente + ttd.prazo_guarda_intermediaria;
    const pctCorrente =
        total > 0 ? (ttd.prazo_guarda_corrente / total) * 100 : 50;

    return (
        <Secao
            icone={CalendarClock}
            titulo="Ciclo de vida (TTD)"
            descricao={ttd.tipo_documental}
            acoes={
                podeEditar ? (
                    <Button variant="ghost" size="sm" asChild>
                        <Link href={`/ttd/${ttd.id}/edit`}>Ver TTD</Link>
                    </Button>
                ) : undefined
            }
        >
            <div className="space-y-4">
                <div>
                    <div
                        className="mb-2 flex h-3 overflow-hidden rounded-full"
                        aria-hidden
                    >
                        <div
                            className="bg-primary"
                            style={{ width: `${pctCorrente * 0.8}%` }}
                        />
                        <div
                            className="bg-violet-400"
                            style={{ width: `${(100 - pctCorrente) * 0.8}%` }}
                        />
                        <div
                            className={cn(
                                'flex-1',
                                ttd.destinacao_final === 'GUARDA_PERMANENTE'
                                    ? 'bg-emerald-500'
                                    : 'bg-[repeating-linear-gradient(45deg,var(--color-rose-400),var(--color-rose-400)_4px,var(--color-rose-300)_4px,var(--color-rose-300)_8px)]',
                            )}
                        />
                    </div>
                    <dl className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                            <dt className="text-muted-foreground flex items-center gap-1.5">
                                <span className="bg-primary size-2 rounded-full" />{' '}
                                Corrente
                            </dt>
                            <dd className="font-semibold">
                                {pluralizar(
                                    ttd.prazo_guarda_corrente,
                                    'ano',
                                    'anos',
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-violet-400" />{' '}
                                Intermediária
                            </dt>
                            <dd className="font-semibold">
                                {pluralizar(
                                    ttd.prazo_guarda_intermediaria,
                                    'ano',
                                    'anos',
                                )}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground">Depois</dt>
                            <dd>
                                <StatusPill
                                    grupo={destinacaoFinal}
                                    valor={ttd.destinacao_final}
                                    size="sm"
                                />
                            </dd>
                        </div>
                    </dl>
                </div>
                <p className="bg-muted/50 rounded-xl p-3 text-sm">
                    Guarda total de{' '}
                    <strong>{pluralizar(total, 'ano', 'anos')}</strong>.{' '}
                    {ttd.destinacao_final === 'GUARDA_PERMANENTE'
                        ? 'Depois disso o papel é mantido em guarda permanente.'
                        : 'Depois disso o papel pode ser eliminado mediante edital.'}
                </p>
                {ttd.base_legal && (
                    <p className="text-muted-foreground text-xs">
                        <span className="font-medium">Base legal:</span>{' '}
                        {ttd.base_legal}
                    </p>
                )}
            </div>
        </Secao>
    );
}

/* ------------------------------------------------------------------ */

function CartaoPublicacao({
    documento,
    podePublicar,
}: {
    documento: Documento;
    podePublicar: boolean;
}) {
    const [processando, setProcessando] = useState(false);
    const [confirmar, setConfirmar] = useState(false);

    // Trava de publicação (mesma regra do backend).
    const elegivel =
        documento.destinacao_final === 'GUARDA_PERMANENTE' ||
        documento.status === 'ASSINADO';

    const alternar = () => {
        router.patch(
            `/documentos/${documento.id}/publicacao`,
            { publico: !documento.publico },
            {
                preserveScroll: true,
                onStart: () => setProcessando(true),
                onFinish: () => {
                    setProcessando(false);
                    setConfirmar(false);
                },
            },
        );
    };

    return (
        <section
            className={cn(
                'bg-card rounded-2xl border p-5 shadow-sm transition-colors',
                documento.publico &&
                    'border-emerald-500/30 bg-emerald-500/[0.03]',
            )}
            aria-labelledby="titulo-publicacao"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span
                        className={cn(
                            'flex size-9 items-center justify-center rounded-lg',
                            documento.publico
                                ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                                : 'bg-muted text-muted-foreground',
                        )}
                    >
                        <Globe className="size-4.5" aria-hidden />
                    </span>
                    <div>
                        <h2 id="titulo-publicacao" className="font-semibold">
                            Portal LAI
                        </h2>
                        <p className="text-muted-foreground text-xs">
                            Transparência ativa
                        </p>
                    </div>
                </div>
                <StatusPill
                    tom={documento.publico ? 'success' : 'neutral'}
                    size="sm"
                >
                    {documento.publico ? 'Publicado' : 'Não publicado'}
                </StatusPill>
            </div>

            <div className="mt-4 text-sm">
                {documento.publico ? (
                    <p className="text-muted-foreground">
                        Publicado em{' '}
                        <strong className="text-foreground">
                            {formatarDataHora(documento.publicado_em)}
                        </strong>
                        . O cidadão pode baixar a cópia autenticada (PDF,
                        espelho de metadados e hash).
                    </p>
                ) : elegivel ? (
                    <p className="text-muted-foreground">
                        Este documento atende à regra de publicação e pode ser
                        exposto no Portal LAI.
                    </p>
                ) : (
                    <p className="rounded-xl bg-amber-500/10 p-3 text-amber-900 dark:text-amber-200">
                        <strong>Publicação bloqueada.</strong> Só documentos de
                        guarda permanente ou assinados podem ser publicados.
                    </p>
                )}
            </div>

            {podePublicar && (
                <Button
                    className="mt-4 w-full"
                    variant={documento.publico ? 'outline' : 'default'}
                    disabled={!documento.publico && !elegivel}
                    loading={processando && !confirmar}
                    onClick={() =>
                        documento.publico ? setConfirmar(true) : alternar()
                    }
                >
                    {documento.publico ? <Lock /> : <Globe />}
                    {documento.publico
                        ? 'Despublicar'
                        : 'Publicar no Portal LAI'}
                </Button>
            )}

            <ConfirmDialog
                open={confirmar}
                onOpenChange={setConfirmar}
                title="Despublicar documento?"
                description="O documento deixa de aparecer no Portal da Transparência imediatamente. Links já compartilhados param de funcionar."
                confirmLabel="Despublicar"
                tone="destructive"
                icon={Lock}
                loading={processando}
                onConfirm={alternar}
            />
        </section>
    );
}

/* ------------------------------------------------------------------ */

function CartaoAssinatura({
    documento,
    assinatura,
    podeAssinar,
}: {
    documento: Documento;
    assinatura: Assinatura | null;
    podeAssinar: boolean;
}) {
    const [processando, setProcessando] = useState<
        null | 'assinar' | 'revogar' | 'verificar'
    >(null);
    const [dialogo, setDialogo] = useState<null | 'assinar' | 'revogar'>(null);
    const ativa = assinatura?.status === 'ASSINADA';

    const executar = (acao: 'assinar' | 'revogar' | 'verificar') => {
        const url = {
            assinar: `/documentos/${documento.id}/assinar`,
            revogar: `/documentos/${documento.id}/assinatura/revogar`,
            verificar: `/documentos/${documento.id}/assinatura/verificar`,
        }[acao];

        router.post(url, acao === 'assinar' ? { tipo: 'SIMULADA' } : {}, {
            preserveScroll: true,
            onStart: () => setProcessando(acao),
            onFinish: () => {
                setProcessando(null);
                setDialogo(null);
            },
        });
    };

    const rotuloTipo =
        assinatura?.tipo === 'ICP_BRASIL' ? 'ICP-Brasil' : 'Simulada';

    return (
        <section
            className={cn(
                'bg-card rounded-2xl border p-5 shadow-sm',
                ativa &&
                    assinatura?.tipo === 'ICP_BRASIL' &&
                    'border-emerald-500/30',
                ativa &&
                    assinatura?.tipo === 'SIMULADA' &&
                    'border-amber-500/30',
            )}
            aria-labelledby="titulo-assinatura"
        >
            <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                    <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                        <PenLine className="size-4.5" aria-hidden />
                    </span>
                    <div>
                        <h2 id="titulo-assinatura" className="font-semibold">
                            Assinatura digital
                        </h2>
                        <p className="text-muted-foreground text-xs">
                            Validade jurídica (ICP-Brasil)
                        </p>
                    </div>
                </div>
                {assinatura ? (
                    ativa ? (
                        <StatusPill
                            tom={
                                assinatura.tipo === 'ICP_BRASIL'
                                    ? 'success'
                                    : 'warning'
                            }
                            size="sm"
                        >
                            {rotuloTipo}
                        </StatusPill>
                    ) : (
                        <StatusPill
                            grupo={statusAssinatura}
                            valor={assinatura.status}
                            size="sm"
                        />
                    )
                ) : (
                    <StatusPill tom="neutral" size="sm">
                        Sem assinatura
                    </StatusPill>
                )}
            </div>

            <div className="mt-4 space-y-4 text-sm">
                {ativa && assinatura ? (
                    <>
                        {assinatura.tipo === 'SIMULADA' && (
                            <p className="rounded-xl bg-amber-500/10 p-3 text-amber-900 dark:text-amber-200">
                                <strong>Sem validade jurídica.</strong>{' '}
                                Assinatura de demonstração: não altera o status
                                nem libera a publicação.
                            </p>
                        )}
                        <dl className="grid grid-cols-2 gap-3">
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Titular
                                </dt>
                                <dd className="font-medium">
                                    {assinatura.certificado_titular || '—'}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Assinado em
                                </dt>
                                <dd className="font-medium">
                                    {formatarDataHora(assinatura.assinado_em)}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Algoritmo
                                </dt>
                                <dd className="font-medium">
                                    {assinatura.algoritmo}
                                </dd>
                            </div>
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    Emissor
                                </dt>
                                <dd className="font-medium">
                                    {assinatura.certificado_emissor || '—'}
                                </dd>
                            </div>
                        </dl>
                        <HashBlock
                            label="Hash assinado"
                            value={assinatura.hash_documento}
                        />
                        {podeAssinar && (
                            <div className="flex flex-wrap gap-2">
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => executar('verificar')}
                                    loading={processando === 'verificar'}
                                    disabled={processando !== null}
                                >
                                    <ShieldCheck />
                                    Verificar
                                </Button>
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    className="text-destructive hover:text-destructive"
                                    onClick={() => setDialogo('revogar')}
                                    disabled={processando !== null}
                                >
                                    <Trash2 />
                                    Remover
                                </Button>
                            </div>
                        )}
                    </>
                ) : (
                    <>
                        {assinatura && (
                            <p className="text-muted-foreground flex items-start gap-2">
                                <ShieldAlert
                                    className="text-destructive mt-0.5 size-4 shrink-0"
                                    aria-hidden
                                />
                                A assinatura anterior está{' '}
                                {assinatura.status === 'INVALIDA'
                                    ? 'inválida (o arquivo foi alterado após a assinatura)'
                                    : 'revogada'}
                                .
                            </p>
                        )}
                        <p className="text-muted-foreground">
                            A assinatura ICP-Brasil exige um certificado A1
                            (.pfx) ou A3 (token), ainda não configurado neste
                            ambiente. Por enquanto é possível registrar uma
                            assinatura <strong>simulada</strong>, apenas para
                            demonstrar o fluxo.
                        </p>
                        {podeAssinar && (
                            <Button
                                className="w-full"
                                onClick={() => setDialogo('assinar')}
                                disabled={processando !== null}
                            >
                                <PenLine />
                                Registrar assinatura simulada
                            </Button>
                        )}
                    </>
                )}
            </div>

            <ConfirmDialog
                open={dialogo === 'assinar'}
                onOpenChange={(aberto) => !aberto && setDialogo(null)}
                title="Registrar assinatura simulada?"
                description="Ela não tem validade jurídica e não libera a publicação no Portal LAI."
                confirmLabel="Registrar"
                icon={PenLine}
                loading={processando === 'assinar'}
                onConfirm={() => executar('assinar')}
            />
            <ConfirmDialog
                open={dialogo === 'revogar'}
                onOpenChange={(aberto) => !aberto && setDialogo(null)}
                title="Remover a assinatura?"
                description="A assinatura deste documento será revogada. A operação fica registrada na trilha de auditoria."
                confirmLabel="Remover assinatura"
                tone="destructive"
                loading={processando === 'revogar'}
                onConfirm={() => executar('revogar')}
            />
        </section>
    );
}
