import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    CalendarClock,
    Clock,
    Lock,
    MessageSquareReply,
    Search,
    ShieldAlert,
    XCircle,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { Callout } from '@/components/sis/callout';
import { Field } from '@/components/sis/form';
import { StatusPill } from '@/components/sis/status-pill';
import { Timeline } from '@/components/sis/timeline';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import LaiLayout from '@/layouts/lai-layout';
import {
    eventoPedidoEsic,
    resolverStatus,
    sigiloPedido,
    statusPedidoEsic,
} from '@/lib/status';

interface Evento {
    id: number;
    tipo: string;
    descricao: string | null;
    usuario: string | null;
    quando: string | null;
}

interface Pedido {
    protocolo: string;
    assunto: string;
    descricao: string;
    status: string;
    sigilo: string;
    contem_dados_pessoais: boolean;
    data_pedido: string | null;
    prazo_resposta: string | null;
    prorrogado: boolean;
    prazo_prorrogado: string | null;
    prazo_vigente: string | null;
    esta_vencido: boolean;
    resposta: string | null;
    motivo_negativa: string | null;
    respondido_em: string | null;
    eventos: Evento[];
}

export default function Acompanhar({ pedido }: { pedido: Pedido | null }) {
    const { data, setData, post, processing, errors, clearErrors } = useForm({
        protocolo: '',
        email: '',
    });

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        post('/esic/acompanhar', { preserveScroll: true });
    };

    return (
        <LaiLayout>
            <Head title="Acompanhar pedido e-SIC" />

            <div className="animate-in-up mx-auto max-w-3xl space-y-6 px-4 py-8 sm:py-12">
                <div>
                    <Link
                        href="/esic"
                        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
                    >
                        <ArrowLeft className="size-4" aria-hidden />
                        Voltar ao e-SIC
                    </Link>
                    <h1 className="mt-3 text-3xl font-bold tracking-tight">
                        Acompanhar pedido
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Informe o protocolo e o e-mail usados no pedido.
                    </p>
                </div>

                <form
                    onSubmit={enviar}
                    noValidate
                    className="bg-card rounded-2xl border p-5 shadow-sm"
                >
                    <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
                        <Field
                            label="Protocolo"
                            required
                            error={errors.protocolo}
                        >
                            <Input
                                value={data.protocolo}
                                onChange={(e) => {
                                    setData(
                                        'protocolo',
                                        e.target.value.toUpperCase(),
                                    );
                                    clearErrors('protocolo');
                                }}
                                placeholder="SIC-2026-000001"
                                autoComplete="off"
                                spellCheck={false}
                                maxLength={30}
                                className="font-mono"
                            />
                        </Field>
                        <Field label="E-mail" required error={errors.email}>
                            <Input
                                type="email"
                                autoComplete="email"
                                value={data.email}
                                onChange={(e) => {
                                    setData('email', e.target.value);
                                    clearErrors('email');
                                }}
                            />
                        </Field>
                        <Button
                            type="submit"
                            className="sm:mt-[1.625rem]"
                            loading={processing}
                            loadingText="Consultando…"
                            disabled={
                                !data.protocolo.trim() || !data.email.trim()
                            }
                        >
                            <Search />
                            Consultar
                        </Button>
                    </div>
                </form>

                {pedido && <DetalhePedido pedido={pedido} />}
            </div>
        </LaiLayout>
    );
}

function DetalhePedido({ pedido }: { pedido: Pedido }) {
    return (
        <article
            className="bg-card animate-in-up space-y-6 rounded-2xl border p-5 shadow-sm sm:p-6"
            aria-labelledby="titulo-pedido"
        >
            <header className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                    <p className="text-muted-foreground font-mono text-xs">
                        {pedido.protocolo}
                    </p>
                    <h2 id="titulo-pedido" className="text-lg font-semibold">
                        {pedido.assunto}
                    </h2>
                </div>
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
                </div>
            </header>

            <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                <Info
                    rotulo="Data do pedido"
                    valor={pedido.data_pedido ?? '—'}
                    icone={Clock}
                />
                <Info
                    rotulo={
                        pedido.prorrogado
                            ? 'Prazo (prorrogado)'
                            : 'Prazo de resposta'
                    }
                    valor={pedido.prazo_vigente ?? '—'}
                    icone={CalendarClock}
                    destaque={pedido.esta_vencido}
                />
                <Info
                    rotulo="Sigilo"
                    valor={resolverStatus(sigiloPedido, pedido.sigilo).rotulo}
                    icone={Lock}
                />
                <Info
                    rotulo="Dados pessoais (LGPD)"
                    valor={pedido.contem_dados_pessoais ? 'Sim' : 'Não'}
                    icone={ShieldAlert}
                />
            </dl>

            <div>
                <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                    Seu pedido
                </p>
                <p className="bg-muted/40 rounded-xl p-4 text-sm whitespace-pre-line">
                    {pedido.descricao}
                </p>
            </div>

            {pedido.resposta && (
                <Callout
                    tone="success"
                    icon={MessageSquareReply}
                    title="Resposta"
                >
                    <p className="whitespace-pre-line">{pedido.resposta}</p>
                    {pedido.respondido_em && (
                        <p className="mt-2 text-xs opacity-80">
                            Respondido em {pedido.respondido_em}
                        </p>
                    )}
                </Callout>
            )}

            {pedido.motivo_negativa && (
                <Callout
                    tone="danger"
                    icon={XCircle}
                    title="Motivo da negativa"
                >
                    <p className="whitespace-pre-line">
                        {pedido.motivo_negativa}
                    </p>
                </Callout>
            )}

            <section aria-labelledby="titulo-historico">
                <h3
                    id="titulo-historico"
                    className="mb-4 flex items-center gap-2 font-semibold"
                >
                    <Clock className="size-4" aria-hidden />
                    Histórico
                </h3>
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
        </article>
    );
}

function Info({
    rotulo,
    valor,
    icone: Icone,
    destaque,
}: {
    rotulo: string;
    valor: string;
    icone: typeof Clock;
    destaque?: boolean;
}) {
    return (
        <div className="rounded-xl border p-3">
            <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
                <Icone className="size-3.5" aria-hidden />
                {rotulo}
            </dt>
            <dd
                className={
                    destaque
                        ? 'text-destructive mt-0.5 font-semibold'
                        : 'mt-0.5 font-medium'
                }
            >
                {valor}
            </dd>
        </div>
    );
}
