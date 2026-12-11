import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    AlertCircle,
    ArrowLeft,
    CalendarClock,
    CalendarDays,
    CheckCircle2,
    ExternalLink,
    FileStack,
    Flame,
    Gavel,
    Hourglass,
    Megaphone,
    MessageSquareWarning,
    ScrollText,
    ThumbsDown,
    ThumbsUp,
} from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Callout } from '@/components/sis/callout';
import { ConfirmDialog } from '@/components/sis/confirm-dialog';
import { DataTable, type Coluna } from '@/components/sis/data-table';
import { EmptyState } from '@/components/sis/empty-state';
import { Field, FieldGrid } from '@/components/sis/form';
import { Page, PageHeader } from '@/components/sis/page';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Stepper } from '@/components/sis/stepper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { abreviarHash } from '@/lib/format';
import { statusEdital, statusImpugnacao } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    descricao: string | null;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    prazo_impugnacao_dias: number;
    status: string;
    publicado_em: string | null;
    criado_por: string | null;
    ata_conteudo: string | null;
    ata_registrada_em: string | null;
    cpad_membros: string | null;
    responsavel_ata_nome: string | null;
    destruicao_realizada_em: string | null;
    destruicao_metodo: string | null;
    destruicao_responsavel: string | null;
    destruicao_observacoes: string | null;
}

interface Documento {
    id: number;
    titulo: string;
    tipo_documental: string;
    hash_sha256: string;
    prazo_guarda_total_anos: number;
    data_limite_guarda: string | null;
    destruido: boolean;
    destruido_em: string | null;
}

interface Impugnacao {
    id: number;
    nome: string;
    email: string;
    cpf: string | null;
    documento: string | null;
    documento_id: number | null;
    justificativa: string;
    status: string;
    resposta: string | null;
    respondido_em: string | null;
    respondido_por: string | null;
}

interface Props {
    edital: Edital;
    documentos: Documento[];
    impugnacoes: Impugnacao[];
    pode_publicar: boolean;
    pode_registrar_ata: boolean;
    pode_registrar_destruicao: boolean;
    impugnacoes_pendentes: number;
    hoje: string;
}

const ETAPAS = [
    'Rascunho',
    'Publicação e impugnações',
    'Ata da CPAD',
    'Destruição do papel',
];
const ETAPA_POR_STATUS: Record<string, number> = {
    RASCUNHO: 0,
    PUBLICADO: 1,
    ATA_REGISTRADA: 3,
    CONCLUIDO: 4,
};

export default function Show({
    edital,
    documentos,
    impugnacoes,
    pode_publicar,
    pode_registrar_ata,
    pode_registrar_destruicao,
    impugnacoes_pendentes,
}: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Eliminação de papel', href: '/eliminacao' },
        { title: edital.numero, href: `/eliminacao/${edital.id}` },
    ];

    // Publicado com prazo encerrado e sem pendências: a etapa atual já é a ata.
    const etapa =
        edital.status === 'PUBLICADO' && pode_registrar_ata
            ? 2
            : ETAPA_POR_STATUS[edital.status];
    const destruidos = documentos.filter((d) => d.destruido).length;

    const colunas: Coluna<Documento>[] = [
        {
            key: 'titulo',
            header: 'Documento',
            primary: true,
            sortable: true,
            sortValue: (d) => d.titulo,
            cell: (d) => (
                <div className="min-w-0">
                    <Link
                        href={`/documentos/${d.id}`}
                        className="hover:text-primary line-clamp-1 font-medium transition-colors"
                    >
                        {d.titulo}
                    </Link>
                    <p className="text-muted-foreground text-xs">
                        {d.tipo_documental}
                    </p>
                </div>
            ),
        },
        {
            key: 'prazo',
            header: 'Prazo de guarda',
            sortable: true,
            sortValue: (d) => d.prazo_guarda_total_anos,
            cell: (d) => (
                <span className="text-sm">
                    {d.prazo_guarda_total_anos} anos
                    <span className="text-muted-foreground block text-xs">
                        até {d.data_limite_guarda ?? '—'}
                    </span>
                </span>
            ),
        },
        {
            key: 'hash',
            header: 'Hash SHA-256',
            hideOnMobile: true,
            cell: (d) => (
                <code
                    className="text-muted-foreground font-mono text-xs"
                    title={d.hash_sha256}
                >
                    {abreviarHash(d.hash_sha256)}
                </code>
            ),
        },
        {
            key: 'situacao',
            header: 'Papel',
            cell: (d) =>
                d.destruido ? (
                    <StatusPill tom="danger" icone={Flame} size="sm">
                        Destruído em {d.destruido_em}
                    </StatusPill>
                ) : (
                    <StatusPill tom="neutral" icone={Hourglass} size="sm">
                        Aguardando
                    </StatusPill>
                ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edital ${edital.numero}`} />

            <Page>
                <PageHeader
                    icon={Gavel}
                    eyebrow={edital.numero}
                    title={edital.titulo}
                    description={
                        edital.criado_por
                            ? `Criado por ${edital.criado_por}`
                            : undefined
                    }
                    actions={
                        <>
                            {edital.status !== 'RASCUNHO' && (
                                <Button variant="outline" asChild>
                                    <a
                                        href={`/editais/${edital.id}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                    >
                                        <ExternalLink />
                                        Página pública
                                    </a>
                                </Button>
                            )}
                            <Button variant="ghost" asChild>
                                <Link href="/eliminacao">
                                    <ArrowLeft />
                                    Voltar
                                </Link>
                            </Button>
                        </>
                    }
                >
                    <StatusPill grupo={statusEdital} valor={edital.status} />
                </PageHeader>

                {etapa !== undefined && (
                    <div className="bg-card overflow-x-auto rounded-2xl border p-4 shadow-sm">
                        <Stepper
                            steps={ETAPAS}
                            current={etapa}
                            className="min-w-[36rem]"
                        />
                    </div>
                )}

                <StatGrid>
                    <StatCard
                        label="Emissão"
                        value={edital.data_emissao ?? '—'}
                        icon={CalendarDays}
                    />
                    <StatCard
                        label="Limite de impugnação"
                        value={edital.data_limite_impugnacao ?? '—'}
                        hint={`${edital.prazo_impugnacao_dias} dias de prazo`}
                        icon={CalendarClock}
                        tone="warning"
                    />
                    <StatCard
                        label="Documentos"
                        value={documentos.length}
                        hint={
                            destruidos > 0
                                ? `${destruidos} com papel destruído`
                                : undefined
                        }
                        icon={FileStack}
                        tone="primary"
                    />
                    <StatCard
                        label="Impugnações pendentes"
                        value={impugnacoes_pendentes}
                        hint={`${impugnacoes.length} no total`}
                        icon={MessageSquareWarning}
                        tone={impugnacoes_pendentes > 0 ? 'danger' : 'success'}
                    />
                </StatGrid>

                {edital.descricao && (
                    <Callout tone="info" title="Observações">
                        <p className="whitespace-pre-line">
                            {edital.descricao}
                        </p>
                    </Callout>
                )}

                {edital.status === 'RASCUNHO' && (
                    <EtapaPublicar edital={edital} pode={pode_publicar} />
                )}
                {edital.status === 'PUBLICADO' && (
                    <EtapaAta
                        edital={edital}
                        pode={pode_registrar_ata}
                        pendentes={impugnacoes_pendentes}
                    />
                )}
                {edital.status === 'ATA_REGISTRADA' && (
                    <EtapaDestruicao
                        edital={edital}
                        pode={pode_registrar_destruicao}
                        total={documentos.length}
                    />
                )}

                {edital.ata_registrada_em && <RegistroAta edital={edital} />}

                <section
                    className="space-y-3"
                    aria-labelledby="titulo-documentos"
                >
                    <div>
                        <h2 id="titulo-documentos" className="font-semibold">
                            Documentos do edital
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            O hash registrado é uma fotografia do documento no
                            momento da inclusão.
                        </p>
                    </div>
                    <DataTable
                        caption="Documentos do edital"
                        data={documentos}
                        columns={colunas}
                        getRowId={(d) => d.id}
                        itemLabel="documentos"
                        rowClassName={(d) =>
                            d.destruido ? 'opacity-70' : undefined
                        }
                    />
                </section>

                <section
                    className="space-y-3"
                    aria-labelledby="titulo-impugnacoes"
                >
                    <div>
                        <h2 id="titulo-impugnacoes" className="font-semibold">
                            Impugnações ({impugnacoes.length})
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            Qualquer cidadão pode impugnar o edital durante o
                            prazo legal.
                        </p>
                    </div>
                    {impugnacoes.length === 0 ? (
                        <EmptyState
                            compact
                            icon={MessageSquareWarning}
                            title="Nenhuma impugnação registrada"
                        />
                    ) : (
                        <div className="grid gap-4 xl:grid-cols-2">
                            {impugnacoes.map((impugnacao) => (
                                <CartaoImpugnacao
                                    key={impugnacao.id}
                                    impugnacao={impugnacao}
                                />
                            ))}
                        </div>
                    )}
                </section>
            </Page>
        </AppLayout>
    );
}

/* ------------------------------------------------------------------ */
/* Etapas do fluxo                                                     */
/* ------------------------------------------------------------------ */

function CartaoEtapa({
    passo,
    icone: Icone,
    titulo,
    descricao,
    children,
    tom = 'primary',
}: {
    passo: number;
    icone: typeof Gavel;
    titulo: string;
    descricao: ReactNode;
    children: ReactNode;
    tom?: 'primary' | 'danger';
}) {
    return (
        <section
            className={cn(
                'bg-card animate-in-up rounded-2xl border-2 p-5 shadow-sm sm:p-6',
                tom === 'danger'
                    ? 'border-destructive/25'
                    : 'border-primary/25',
            )}
        >
            <div className="flex items-start gap-3">
                <span
                    className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl',
                        tom === 'danger'
                            ? 'bg-destructive/10 text-destructive'
                            : 'bg-primary/10 text-primary',
                    )}
                >
                    <Icone className="size-5" aria-hidden />
                </span>
                <div>
                    <p className="text-muted-foreground text-xs font-semibold tracking-wide uppercase">
                        Próximo passo · {passo}
                    </p>
                    <h2 className="text-lg font-semibold">{titulo}</h2>
                    <p className="text-muted-foreground text-sm">{descricao}</p>
                </div>
            </div>
            <div className="mt-5">{children}</div>
        </section>
    );
}

function EtapaPublicar({ edital, pode }: { edital: Edital; pode: boolean }) {
    const [confirmar, setConfirmar] = useState(false);
    const [enviando, setEnviando] = useState(false);

    const publicar = () =>
        router.post(`/eliminacao/${edital.id}/publicar`, undefined, {
            preserveScroll: true,
            onStart: () => setEnviando(true),
            onFinish: () => {
                setEnviando(false);
                setConfirmar(false);
            },
        });

    return (
        <CartaoEtapa
            passo={1}
            icone={Megaphone}
            titulo="Publicar o edital"
            descricao={`A publicação abre o prazo de ${edital.prazo_impugnacao_dias} dias para impugnações e torna o edital visível na área pública.`}
        >
            <Button onClick={() => setConfirmar(true)} disabled={!pode}>
                <Megaphone />
                Publicar edital
            </Button>
            {!pode && (
                <p className="text-muted-foreground mt-2 text-xs">
                    Você não tem permissão para publicar este edital.
                </p>
            )}
            <ConfirmDialog
                open={confirmar}
                onOpenChange={setConfirmar}
                title="Publicar o edital?"
                description={`O edital ficará público e o prazo de ${edital.prazo_impugnacao_dias} dias para impugnações começa a contar hoje. Não é possível voltar para rascunho.`}
                confirmLabel="Publicar"
                icon={Megaphone}
                loading={enviando}
                onConfirm={publicar}
            />
        </CartaoEtapa>
    );
}

function EtapaAta({
    edital,
    pode,
    pendentes,
}: {
    edital: Edital;
    pode: boolean;
    pendentes: number;
}) {
    const { data, setData, post, processing, errors } = useForm({
        cpad_membros: edital.cpad_membros ?? '',
        responsavel_ata_nome: edital.responsavel_ata_nome ?? '',
        ata_conteudo: edital.ata_conteudo ?? '',
    });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        post(`/eliminacao/${edital.id}/ata`, { preserveScroll: true });
    };

    return (
        <CartaoEtapa
            passo={2}
            icone={ScrollText}
            titulo="Registrar a ata da CPAD"
            descricao="A ata só pode ser registrada após o fim do prazo de impugnação e com todas as impugnações julgadas."
        >
            {pode ? (
                <form onSubmit={enviar} noValidate className="space-y-5">
                    <FieldGrid>
                        <Field
                            label="Membros da CPAD"
                            required
                            error={errors.cpad_membros}
                            hint="Nome e cargo de cada membro."
                        >
                            <Textarea
                                rows={3}
                                maxLength={2000}
                                value={data.cpad_membros}
                                onChange={(e) =>
                                    setData('cpad_membros', e.target.value)
                                }
                            />
                        </Field>
                        <Field
                            label="Responsável pela ata"
                            required
                            error={errors.responsavel_ata_nome}
                        >
                            <Input
                                maxLength={255}
                                value={data.responsavel_ata_nome}
                                onChange={(e) =>
                                    setData(
                                        'responsavel_ata_nome',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </FieldGrid>
                    <Field
                        label="Conteúdo da ata"
                        required
                        error={errors.ata_conteudo}
                    >
                        <Textarea
                            rows={6}
                            maxLength={20000}
                            value={data.ata_conteudo}
                            onChange={(e) =>
                                setData('ata_conteudo', e.target.value)
                            }
                        />
                    </Field>
                    <Button
                        type="submit"
                        loading={processing}
                        loadingText="Registrando…"
                    >
                        <ScrollText />
                        Registrar ata da CPAD
                    </Button>
                </form>
            ) : pendentes > 0 ? (
                <Callout
                    tone="warning"
                    icon={AlertCircle}
                    title={`${pendentes} impugnação(ões) pendente(s)`}
                >
                    Julgue todas as impugnações abaixo antes de registrar a ata.
                </Callout>
            ) : (
                <Callout
                    tone="info"
                    icon={Hourglass}
                    title="Prazo de impugnação em andamento"
                >
                    Aguarde o fim do prazo (
                    {edital.data_limite_impugnacao ?? '—'}) para registrar a
                    ata.
                </Callout>
            )}
        </CartaoEtapa>
    );
}

function EtapaDestruicao({
    edital,
    pode,
    total,
}: {
    edital: Edital;
    pode: boolean;
    total: number;
}) {
    const [confirmar, setConfirmar] = useState(false);
    const { data, setData, post, processing, errors } = useForm({
        metodo: edital.destruicao_metodo ?? '',
        responsavel: edital.destruicao_responsavel ?? '',
        observacoes: edital.destruicao_observacoes ?? '',
    });

    const pronto = data.metodo.trim() && data.responsavel.trim();

    const enviar = () =>
        post(`/eliminacao/${edital.id}/destruicao`, {
            preserveScroll: true,
            onFinish: () => setConfirmar(false),
        });

    return (
        <CartaoEtapa
            passo={3}
            icone={Flame}
            tom="danger"
            titulo="Registrar a destruição física"
            descricao="Registre a destruição do papel. A cópia digital e o hash SHA-256 continuam preservados."
        >
            <form
                onSubmit={(e) => {
                    e.preventDefault();
                    setConfirmar(true);
                }}
                noValidate
                className="space-y-5"
            >
                <FieldGrid>
                    <Field
                        label="Método de destruição"
                        required
                        error={errors.metodo}
                    >
                        <Input
                            maxLength={255}
                            value={data.metodo}
                            placeholder="Ex.: fragmentação"
                            onChange={(e) => setData('metodo', e.target.value)}
                        />
                    </Field>
                    <Field
                        label="Responsável"
                        required
                        error={errors.responsavel}
                    >
                        <Input
                            maxLength={255}
                            value={data.responsavel}
                            onChange={(e) =>
                                setData('responsavel', e.target.value)
                            }
                        />
                    </Field>
                </FieldGrid>
                <Field
                    label="Observações"
                    hint="Opcional."
                    error={errors.observacoes}
                >
                    <Textarea
                        rows={3}
                        maxLength={2000}
                        value={data.observacoes}
                        onChange={(e) => setData('observacoes', e.target.value)}
                    />
                </Field>
                <Button
                    type="submit"
                    variant="destructive"
                    disabled={!pode || !pronto}
                >
                    <Flame />
                    Registrar destruição física
                </Button>
            </form>
            <ConfirmDialog
                open={confirmar}
                onOpenChange={setConfirmar}
                title="Confirmar a destruição do papel?"
                description={`Os originais em papel de ${total} documento(s) serão registrados como destruídos. Esta ação é definitiva e fica na trilha de auditoria.`}
                confirmLabel="Registrar destruição"
                tone="destructive"
                icon={Flame}
                loading={processing}
                onConfirm={enviar}
            />
        </CartaoEtapa>
    );
}

function RegistroAta({ edital }: { edital: Edital }) {
    return (
        <section className="bg-card space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6">
            <div className="flex items-start gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="size-5" aria-hidden />
                </span>
                <div>
                    <h2 className="font-semibold">Ata da CPAD</h2>
                    <p className="text-muted-foreground text-sm">
                        Registrada em {edital.ata_registrada_em} por{' '}
                        {edital.responsavel_ata_nome}
                    </p>
                </div>
            </div>
            <p className="bg-muted/40 rounded-xl p-4 text-sm whitespace-pre-line">
                {edital.ata_conteudo}
            </p>
            <p className="text-muted-foreground text-sm">
                <strong className="text-foreground">Membros:</strong>{' '}
                {edital.cpad_membros}
            </p>
            {edital.destruicao_realizada_em && (
                <Callout
                    tone="success"
                    icon={Flame}
                    title={`Destruição registrada em ${edital.destruicao_realizada_em}`}
                >
                    Método: {edital.destruicao_metodo} · Responsável:{' '}
                    {edital.destruicao_responsavel}
                    {edital.destruicao_observacoes && (
                        <p className="mt-1">{edital.destruicao_observacoes}</p>
                    )}
                </Callout>
            )}
        </section>
    );
}

/* ------------------------------------------------------------------ */
/* Impugnações                                                         */
/* ------------------------------------------------------------------ */

function CartaoImpugnacao({ impugnacao }: { impugnacao: Impugnacao }) {
    const { data, setData, post, processing, reset, errors } = useForm<{
        resultado: 'INDEFERIDA' | 'DEFERIDA';
        resposta: string;
    }>({
        resultado: 'INDEFERIDA',
        resposta: '',
    });

    const julgar = (e: FormEvent) => {
        e.preventDefault();
        post(`/eliminacao/impugnacoes/${impugnacao.id}/julgar`, {
            preserveScroll: true,
            onSuccess: () => reset('resposta'),
        });
    };

    const pendente = impugnacao.status === 'PENDENTE';

    return (
        <article
            className={cn(
                'bg-card space-y-4 rounded-2xl border p-5 shadow-sm',
                pendente && 'border-amber-500/40',
            )}
        >
            <header className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                    <h3 className="font-semibold">{impugnacao.nome}</h3>
                    <p className="text-muted-foreground truncate text-xs">
                        {impugnacao.email}
                        {impugnacao.cpf ? ` · CPF ${impugnacao.cpf}` : ''}
                    </p>
                </div>
                <StatusPill
                    grupo={statusImpugnacao}
                    valor={impugnacao.status}
                    size="sm"
                />
            </header>

            <div className="space-y-2 text-sm">
                <p>
                    <span className="text-muted-foreground">Questiona: </span>
                    <span className="font-medium">
                        {impugnacao.documento ?? 'todo o edital'}
                    </span>
                </p>
                <p className="bg-muted/40 rounded-xl p-3 whitespace-pre-line">
                    {impugnacao.justificativa}
                </p>
            </div>

            {pendente ? (
                <form
                    onSubmit={julgar}
                    noValidate
                    className="space-y-4 border-t pt-4"
                >
                    <fieldset>
                        <legend className="mb-2 text-sm font-medium">
                            Resultado do julgamento
                        </legend>
                        <div className="grid grid-cols-2 gap-2">
                            {(
                                [
                                    {
                                        valor: 'INDEFERIDA',
                                        rotulo: 'Indeferir',
                                        ajuda: 'mantém no edital',
                                        icone: ThumbsDown,
                                    },
                                    {
                                        valor: 'DEFERIDA',
                                        rotulo: 'Deferir',
                                        ajuda: 'retira do edital',
                                        icone: ThumbsUp,
                                    },
                                ] as const
                            ).map((op) => (
                                <label
                                    key={op.valor}
                                    className="cursor-pointer"
                                >
                                    <input
                                        type="radio"
                                        name={`resultado-${impugnacao.id}`}
                                        className="peer sr-only"
                                        checked={data.resultado === op.valor}
                                        onChange={() =>
                                            setData('resultado', op.valor)
                                        }
                                    />
                                    <span className="peer-checked:border-primary peer-checked:bg-primary/5 peer-focus-visible:ring-ring/40 hover:bg-accent flex items-center gap-2 rounded-lg border-2 px-3 py-2 text-sm transition-all peer-focus-visible:ring-[3px]">
                                        <op.icone
                                            className="size-4"
                                            aria-hidden
                                        />
                                        <span>
                                            <span className="block font-medium">
                                                {op.rotulo}
                                            </span>
                                            <span className="text-muted-foreground text-xs">
                                                {op.ajuda}
                                            </span>
                                        </span>
                                    </span>
                                </label>
                            ))}
                        </div>
                        {errors.resultado && (
                            <p className="text-destructive mt-1 text-xs">
                                {errors.resultado}
                            </p>
                        )}
                    </fieldset>
                    <Field
                        label="Resposta ao cidadão"
                        required
                        error={errors.resposta}
                    >
                        <Textarea
                            rows={3}
                            maxLength={5000}
                            value={data.resposta}
                            onChange={(e) =>
                                setData('resposta', e.target.value)
                            }
                        />
                    </Field>
                    <Button
                        type="submit"
                        size="sm"
                        loading={processing}
                        loadingText="Julgando…"
                        disabled={!data.resposta.trim()}
                    >
                        <Gavel />
                        Julgar impugnação
                    </Button>
                </form>
            ) : (
                <div className="border-t pt-4 text-sm">
                    <p className="font-medium">
                        Resposta{' '}
                        {impugnacao.respondido_por
                            ? `de ${impugnacao.respondido_por}`
                            : ''}
                    </p>
                    <p className="text-muted-foreground mt-1 whitespace-pre-line">
                        {impugnacao.resposta}
                    </p>
                    {impugnacao.respondido_em && (
                        <p className="text-muted-foreground mt-1 text-xs">
                            {impugnacao.respondido_em}
                        </p>
                    )}
                </div>
            )}
        </article>
    );
}
