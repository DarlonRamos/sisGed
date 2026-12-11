import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Building2,
    CalendarClock,
    CalendarPlus,
    Clock,
    Globe,
    Lock,
    Mail,
    MessageSquareReply,
    Phone,
    Send,
    ShieldAlert,
    User,
    XCircle,
    type LucideIcon,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Callout } from '@/components/sis/callout';
import { ConfirmDialog } from '@/components/sis/confirm-dialog';
import { Field } from '@/components/sis/form';
import { Page, PageHeader } from '@/components/sis/page';
import { StatusPill } from '@/components/sis/status-pill';
import { Timeline } from '@/components/sis/timeline';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import {
    eventoPedidoEsic,
    resolverStatus,
    sigiloPedido,
    statusPedidoEsic,
} from '@/lib/status';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

interface Evento {
    id: number;
    tipo: string;
    descricao: string | null;
    usuario: string | null;
    quando: string | null;
}

interface Pedido {
    id: number;
    protocolo: string;
    nome_solicitante: string;
    email: string;
    cpf: string | null;
    telefone: string | null;
    tipo_pessoa: string;
    assunto: string;
    descricao: string;
    data_pedido: string | null;
    prazo_resposta: string | null;
    prorrogado: boolean;
    prazo_prorrogado: string | null;
    justificativa_prorrogacao: string | null;
    prazo_vigente: string | null;
    esta_vencido: boolean;
    status: string;
    sigilo: string;
    contem_dados_pessoais: boolean;
    resposta: string | null;
    motivo_negativa: string | null;
    respondido_em: string | null;
    respondido_por: string | null;
    eventos: Evento[];
}

interface Props {
    pedido: Pedido;
    pode_responder: boolean;
}

export default function Show({ pedido, pode_responder }: Props) {
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Pedidos e-SIC', href: '/esic/admin' },
        { title: pedido.protocolo, href: `/esic/admin/${pedido.id}` },
    ];

    const podeProrrogar =
        pode_responder &&
        !pedido.prorrogado &&
        ['RECEBIDO', 'EM_ANALISE'].includes(pedido.status);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`e-SIC ${pedido.protocolo}`} />

            <Page size="full" className="max-w-7xl">
                <PageHeader
                    icon={MessageSquareReply}
                    eyebrow={
                        <span className="font-mono">{pedido.protocolo}</span>
                    }
                    title={pedido.assunto}
                    description={`Recebido em ${pedido.data_pedido ?? '—'}`}
                    actions={
                        <Button variant="ghost" asChild>
                            <Link href="/esic/admin">
                                <ArrowLeft />
                                Voltar
                            </Link>
                        </Button>
                    }
                >
                    <div className="flex flex-wrap gap-2">
                        <StatusPill
                            grupo={statusPedidoEsic}
                            valor={pedido.status}
                        />
                        {pedido.esta_vencido && (
                            <StatusPill tom="danger" icone={AlertTriangle}>
                                Prazo vencido
                            </StatusPill>
                        )}
                        <StatusPill
                            grupo={sigiloPedido}
                            valor={pedido.sigilo}
                        />
                        {pedido.contem_dados_pessoais && (
                            <StatusPill tom="violet" icone={ShieldAlert}>
                                Dados pessoais (LGPD)
                            </StatusPill>
                        )}
                    </div>
                </PageHeader>

                {pedido.esta_vencido && pode_responder && (
                    <Callout
                        tone="danger"
                        icon={CalendarClock}
                        title="Prazo legal vencido"
                    >
                        O prazo de resposta terminou em {pedido.prazo_vigente}.
                        A LAI prevê responsabilização pelo atraso; responda ou
                        negue fundamentadamente o quanto antes.
                    </Callout>
                )}

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
                    <div className="space-y-6">
                        <section className="bg-card space-y-5 rounded-2xl border p-5 shadow-sm sm:p-6">
                            <h2 className="font-semibold">Solicitante</h2>
                            <dl className="grid gap-4 text-sm sm:grid-cols-2">
                                <Dado
                                    icone={
                                        pedido.tipo_pessoa === 'JURIDICA'
                                            ? Building2
                                            : User
                                    }
                                    rotulo={
                                        pedido.tipo_pessoa === 'JURIDICA'
                                            ? 'Pessoa jurídica'
                                            : 'Pessoa física'
                                    }
                                    valor={pedido.nome_solicitante}
                                />
                                <Dado
                                    icone={Mail}
                                    rotulo="E-mail"
                                    valor={
                                        <a
                                            href={`mailto:${pedido.email}`}
                                            className="text-primary hover:underline"
                                        >
                                            {pedido.email}
                                        </a>
                                    }
                                />
                                {pedido.telefone && (
                                    <Dado
                                        icone={Phone}
                                        rotulo="Telefone"
                                        valor={pedido.telefone}
                                    />
                                )}
                                {pedido.cpf && (
                                    <Dado
                                        icone={User}
                                        rotulo="CPF"
                                        valor={
                                            <span className="font-mono">
                                                {pedido.cpf}
                                            </span>
                                        }
                                    />
                                )}
                                <Dado
                                    icone={Clock}
                                    rotulo="Prazo original"
                                    valor={pedido.prazo_resposta ?? '—'}
                                />
                                <Dado
                                    icone={CalendarClock}
                                    rotulo={
                                        pedido.prorrogado
                                            ? 'Prazo vigente (prorrogado)'
                                            : 'Prazo vigente'
                                    }
                                    valor={
                                        <span
                                            className={cn(
                                                pedido.esta_vencido &&
                                                    'text-destructive font-semibold',
                                            )}
                                        >
                                            {pedido.prazo_vigente ?? '—'}
                                        </span>
                                    }
                                />
                            </dl>

                            <div>
                                <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                                    Pedido
                                </p>
                                <p className="bg-muted/40 rounded-xl p-4 text-sm whitespace-pre-line">
                                    {pedido.descricao}
                                </p>
                            </div>

                            {pedido.justificativa_prorrogacao && (
                                <Callout
                                    tone="warning"
                                    icon={CalendarPlus}
                                    title="Prazo prorrogado"
                                >
                                    {pedido.justificativa_prorrogacao}
                                </Callout>
                            )}
                            {pedido.resposta && (
                                <Callout
                                    tone="success"
                                    icon={MessageSquareReply}
                                    title="Resposta enviada"
                                >
                                    <p className="whitespace-pre-line">
                                        {pedido.resposta}
                                    </p>
                                    <p className="mt-2 text-xs opacity-80">
                                        {pedido.respondido_em} ·{' '}
                                        {pedido.respondido_por}
                                    </p>
                                </Callout>
                            )}
                            {pedido.motivo_negativa && (
                                <Callout
                                    tone="danger"
                                    icon={XCircle}
                                    title="Pedido negado"
                                >
                                    <p className="whitespace-pre-line">
                                        {pedido.motivo_negativa}
                                    </p>
                                </Callout>
                            )}
                        </section>

                        <section
                            className="bg-card rounded-2xl border p-5 shadow-sm sm:p-6"
                            aria-labelledby="titulo-historico"
                        >
                            <h2
                                id="titulo-historico"
                                className="mb-5 flex items-center gap-2 font-semibold"
                            >
                                <Clock className="size-4" aria-hidden />
                                Histórico
                            </h2>
                            <Timeline
                                items={pedido.eventos.map((evento) => {
                                    const def = resolverStatus(
                                        eventoPedidoEsic,
                                        evento.tipo,
                                    );

                                    return {
                                        id: evento.id,
                                        title: def.rotulo,
                                        icon: def.icone,
                                        tone: def.tom,
                                        description: evento.descricao,
                                        meta: [evento.quando, evento.usuario]
                                            .filter(Boolean)
                                            .join(' · '),
                                    };
                                })}
                            />
                        </section>
                    </div>

                    <aside className="space-y-6 lg:sticky lg:top-20">
                        <Classificacao pedido={pedido} />
                        {pode_responder && (
                            <Tramitacao
                                pedido={pedido}
                                podeProrrogar={podeProrrogar}
                            />
                        )}
                    </aside>
                </div>
            </Page>
        </AppLayout>
    );
}

function Dado({
    icone: Icone,
    rotulo,
    valor,
}: {
    icone: LucideIcon;
    rotulo: string;
    valor: React.ReactNode;
}) {
    return (
        <div className="flex gap-3">
            <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                <Icone className="size-4" aria-hidden />
            </span>
            <div className="min-w-0">
                <dt className="text-muted-foreground text-xs">{rotulo}</dt>
                <dd className="truncate font-medium">{valor}</dd>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */

function Classificacao({ pedido }: { pedido: Pedido }) {
    const { data, setData, patch, processing, isDirty } = useForm({
        sigilo: pedido.sigilo,
        contem_dados_pessoais: pedido.contem_dados_pessoais,
    });

    const salvar = (e: FormEvent) => {
        e.preventDefault();
        patch(`/esic/admin/${pedido.id}/classificar`, { preserveScroll: true });
    };

    return (
        <form
            onSubmit={salvar}
            className="bg-card space-y-4 rounded-2xl border p-5 shadow-sm"
        >
            <div className="flex items-center gap-3">
                <span className="bg-primary/10 text-primary flex size-9 items-center justify-center rounded-lg">
                    <ShieldAlert className="size-4.5" aria-hidden />
                </span>
                <div>
                    <h2 className="font-semibold">Sigilo e LGPD</h2>
                    <p className="text-muted-foreground text-xs">
                        Classificação da informação
                    </p>
                </div>
            </div>

            <fieldset>
                <legend className="sr-only">Classificação de sigilo</legend>
                <div className="grid grid-cols-2 gap-2">
                    {(
                        [
                            {
                                valor: 'PUBLICO',
                                rotulo: 'Público',
                                icone: Globe,
                            },
                            {
                                valor: 'RESTRITO',
                                rotulo: 'Restrito',
                                icone: Lock,
                            },
                        ] as const
                    ).map((op) => (
                        <label key={op.valor} className="cursor-pointer">
                            <input
                                type="radio"
                                name="sigilo"
                                className="peer sr-only"
                                checked={data.sigilo === op.valor}
                                onChange={() => setData('sigilo', op.valor)}
                            />
                            <span className="peer-checked:border-primary peer-checked:bg-primary/5 peer-checked:text-primary peer-focus-visible:ring-ring/40 hover:bg-accent flex items-center justify-center gap-2 rounded-lg border-2 px-3 py-2 text-sm font-medium transition-all peer-focus-visible:ring-[3px]">
                                <op.icone className="size-4" aria-hidden />
                                {op.rotulo}
                            </span>
                        </label>
                    ))}
                </div>
            </fieldset>

            <label className="hover:bg-accent/50 flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors">
                <Checkbox
                    className="mt-0.5"
                    checked={data.contem_dados_pessoais}
                    onCheckedChange={(v) =>
                        setData('contem_dados_pessoais', v === true)
                    }
                />
                <span>
                    <span className="block font-medium">
                        Contém dados pessoais
                    </span>
                    <span className="text-muted-foreground text-xs">
                        Tratamento conforme a LGPD (Lei nº 13.709/2018).
                    </span>
                </span>
            </label>

            <Button
                type="submit"
                variant="outline"
                className="w-full"
                loading={processing}
                loadingText="Salvando…"
                disabled={!isDirty}
            >
                Salvar classificação
            </Button>
        </form>
    );
}

/* ------------------------------------------------------------------ */

type Aba = 'responder' | 'negar' | 'prorrogar';

function Tramitacao({
    pedido,
    podeProrrogar,
}: {
    pedido: Pedido;
    podeProrrogar: boolean;
}) {
    const [aba, setAba] = useState<Aba>('responder');
    const [confirmarNegativa, setConfirmarNegativa] = useState(false);

    const resposta = useForm({ resposta: '' });
    const negativa = useForm({ motivo_negativa: '' });
    const prorrogacao = useForm({ justificativa: '' });

    const abas: Array<{
        id: Aba;
        rotulo: string;
        icone: LucideIcon;
        visivel: boolean;
    }> = [
        { id: 'responder', rotulo: 'Responder', icone: Send, visivel: true },
        { id: 'negar', rotulo: 'Negar', icone: XCircle, visivel: true },
        {
            id: 'prorrogar',
            rotulo: 'Prorrogar',
            icone: CalendarPlus,
            visivel: podeProrrogar,
        },
    ];

    return (
        <section
            className="bg-card overflow-hidden rounded-2xl border shadow-sm"
            aria-labelledby="titulo-tramitacao"
        >
            <div className="border-b p-5 pb-4">
                <h2 id="titulo-tramitacao" className="font-semibold">
                    Tramitação
                </h2>
                <p className="text-muted-foreground text-xs">
                    Encerre o pedido ou prorrogue o prazo (uma vez, por 10
                    dias).
                </p>
            </div>

            <div
                role="tablist"
                aria-label="Ações do pedido"
                className="bg-muted/40 flex gap-1 border-b p-1.5"
            >
                {abas
                    .filter((a) => a.visivel)
                    .map((a) => (
                        <button
                            key={a.id}
                            type="button"
                            role="tab"
                            id={`aba-${a.id}`}
                            aria-selected={aba === a.id}
                            aria-controls={`painel-${a.id}`}
                            onClick={() => setAba(a.id)}
                            className={cn(
                                'focus-visible:ring-ring/40 flex flex-1 items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-sm font-medium transition-all outline-none focus-visible:ring-[3px]',
                                aba === a.id
                                    ? 'bg-background text-foreground shadow-sm'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            <a.icone className="size-3.5" aria-hidden />
                            {a.rotulo}
                        </button>
                    ))}
            </div>

            <div className="p-5">
                {aba === 'responder' && (
                    <form
                        id="painel-responder"
                        role="tabpanel"
                        aria-labelledby="aba-responder"
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            resposta.post(
                                `/esic/admin/${pedido.id}/responder`,
                                { preserveScroll: true },
                            );
                        }}
                    >
                        <Field
                            label="Resposta ao solicitante"
                            required
                            error={resposta.errors.resposta}
                        >
                            <Textarea
                                rows={7}
                                maxLength={20000}
                                value={resposta.data.resposta}
                                onChange={(e) =>
                                    resposta.setData('resposta', e.target.value)
                                }
                                placeholder="Informação solicitada, link ou orientação de onde encontrá-la."
                            />
                        </Field>
                        <Button
                            type="submit"
                            variant="success"
                            className="w-full"
                            loading={resposta.processing}
                            loadingText="Enviando…"
                            disabled={!resposta.data.resposta.trim()}
                        >
                            <Send />
                            Enviar resposta
                        </Button>
                    </form>
                )}

                {aba === 'negar' && (
                    <form
                        id="painel-negar"
                        role="tabpanel"
                        aria-labelledby="aba-negar"
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            setConfirmarNegativa(true);
                        }}
                    >
                        <Field
                            label="Motivo legal da negativa"
                            required
                            error={negativa.errors.motivo_negativa}
                            hint="Cite o fundamento (ex.: art. 23 da Lei nº 12.527/2011)."
                        >
                            <Textarea
                                rows={6}
                                maxLength={5000}
                                value={negativa.data.motivo_negativa}
                                onChange={(e) =>
                                    negativa.setData(
                                        'motivo_negativa',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Button
                            type="submit"
                            variant="destructive"
                            className="w-full"
                            disabled={!negativa.data.motivo_negativa.trim()}
                        >
                            <XCircle />
                            Negar pedido
                        </Button>
                        <ConfirmDialog
                            open={confirmarNegativa}
                            onOpenChange={setConfirmarNegativa}
                            title="Negar o pedido?"
                            description="O pedido será encerrado e o solicitante verá o motivo informado. Essa decisão pode ser objeto de recurso."
                            confirmLabel="Negar pedido"
                            tone="destructive"
                            loading={negativa.processing}
                            onConfirm={() =>
                                negativa.post(
                                    `/esic/admin/${pedido.id}/negar`,
                                    {
                                        preserveScroll: true,
                                        onFinish: () =>
                                            setConfirmarNegativa(false),
                                    },
                                )
                            }
                        />
                    </form>
                )}

                {aba === 'prorrogar' && podeProrrogar && (
                    <form
                        id="painel-prorrogar"
                        role="tabpanel"
                        aria-labelledby="aba-prorrogar"
                        className="space-y-4"
                        onSubmit={(e) => {
                            e.preventDefault();
                            prorrogacao.post(
                                `/esic/admin/${pedido.id}/prorrogar`,
                                { preserveScroll: true },
                            );
                        }}
                    >
                        <p className="text-muted-foreground text-sm">
                            Prorroga o prazo em 10 dias (art. 11, § 2º da LAI).
                            Só pode ser feito uma vez.
                        </p>
                        <Field
                            label="Justificativa"
                            required
                            error={prorrogacao.errors.justificativa}
                        >
                            <Textarea
                                rows={4}
                                maxLength={2000}
                                value={prorrogacao.data.justificativa}
                                onChange={(e) =>
                                    prorrogacao.setData(
                                        'justificativa',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Button
                            type="submit"
                            variant="outline"
                            className="w-full"
                            loading={prorrogacao.processing}
                            loadingText="Prorrogando…"
                            disabled={!prorrogacao.data.justificativa.trim()}
                        >
                            <CalendarPlus />
                            Prorrogar por 10 dias
                        </Button>
                    </form>
                )}
            </div>
        </section>
    );
}
