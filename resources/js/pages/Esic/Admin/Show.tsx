import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Clock,
    ShieldAlert,
    XCircle,
} from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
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

const STATUS_LABEL: Record<string, string> = {
    RECEBIDO: 'Recebido',
    EM_ANALISE: 'Em análise',
    RESPONDIDO: 'Respondido',
    NEGADO: 'Negado',
    CANCELADO: 'Cancelado',
};

export default function Show({ pedido, pode_responder }: Props) {
    const classificacao = useForm<{
        sigilo: string;
        contem_dados_pessoais: boolean;
    }>({
        sigilo: pedido.sigilo,
        contem_dados_pessoais: pedido.contem_dados_pessoais,
    });

    const prorrogacao = useForm<{ justificativa: string }>({
        justificativa: '',
    });

    const resposta = useForm<{ resposta: string }>({ resposta: '' });
    const negativa = useForm<{ motivo_negativa: string }>({
        motivo_negativa: '',
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'e-SIC', href: '/esic/admin' },
        { title: pedido.protocolo, href: `/esic/admin/${pedido.id}` },
    ];

    const podeProrrogar =
        pode_responder &&
        !pedido.prorrogado &&
        ['RECEBIDO', 'EM_ANALISE'].includes(pedido.status);

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`e-SIC ${pedido.protocolo}`} />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <Button variant="ghost" size="sm" asChild>
                            <Link href="/esic/admin">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Voltar
                            </Link>
                        </Button>
                        <h1 className="mt-2 font-mono text-3xl font-bold tracking-tight">
                            {pedido.protocolo}
                        </h1>
                        <p className="text-muted-foreground">
                            {pedido.assunto}
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Badge variant="secondary">
                            {STATUS_LABEL[pedido.status] ?? pedido.status}
                        </Badge>
                        {pedido.esta_vencido && (
                            <Badge variant="destructive">Prazo vencido</Badge>
                        )}
                        {pedido.sigilo === 'RESTRITO' && (
                            <Badge variant="outline">Sigilo</Badge>
                        )}
                        {pedido.contem_dados_pessoais && (
                            <Badge variant="outline">LGPD</Badge>
                        )}
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-3">
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle>Pedido</CardTitle>
                            <CardDescription>
                                Recebido em {pedido.data_pedido ?? '—'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4 text-sm">
                            <div className="grid gap-3 sm:grid-cols-2">
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Solicitante
                                    </span>
                                    {pedido.nome_solicitante} (
                                    {pedido.tipo_pessoa === 'JURIDICA'
                                        ? 'pessoa jurídica'
                                        : 'pessoa física'}
                                    )
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Contato
                                    </span>
                                    {pedido.email}
                                    {pedido.telefone
                                        ? ` · ${pedido.telefone}`
                                        : ''}
                                    {pedido.cpf ? ` · CPF ${pedido.cpf}` : ''}
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Prazo original
                                    </span>
                                    {pedido.prazo_resposta ?? '—'}
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Prazo vigente
                                    </span>
                                    <span
                                        className={
                                            pedido.esta_vencido
                                                ? 'font-medium text-red-600'
                                                : ''
                                        }
                                    >
                                        {pedido.prazo_vigente ?? '—'}
                                        {pedido.prorrogado
                                            ? ' (prorrogado)'
                                            : ''}
                                    </span>
                                </div>
                            </div>

                            <div>
                                <span className="text-muted-foreground block text-xs">
                                    Descrição
                                </span>
                                <p className="whitespace-pre-line">
                                    {pedido.descricao}
                                </p>
                            </div>

                            {pedido.resposta && (
                                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                                    <p className="flex items-center gap-2 font-medium">
                                        <CheckCircle2 className="h-4 w-4" />
                                        Resposta enviada
                                    </p>
                                    <p className="mt-1 whitespace-pre-line">
                                        {pedido.resposta}
                                    </p>
                                    <p className="mt-1 text-xs">
                                        {pedido.respondido_em} ·{' '}
                                        {pedido.respondido_por}
                                    </p>
                                </div>
                            )}

                            {pedido.motivo_negativa && (
                                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-red-900">
                                    <p className="flex items-center gap-2 font-medium">
                                        <XCircle className="h-4 w-4" />
                                        Negativa
                                    </p>
                                    <p className="mt-1 whitespace-pre-line">
                                        {pedido.motivo_negativa}
                                    </p>
                                </div>
                            )}

                            <div>
                                <p className="mb-2 flex items-center gap-2 font-medium">
                                    <Clock className="h-4 w-4" />
                                    Histórico
                                </p>
                                <ol className="border-l pl-4">
                                    {pedido.eventos.map((evento) => (
                                        <li
                                            key={evento.id}
                                            className="relative pb-4 text-sm last:pb-0"
                                        >
                                            <span className="bg-primary absolute top-1.5 -left-[21px] h-2 w-2 rounded-full" />
                                            <p className="font-medium">
                                                {evento.tipo}
                                            </p>
                                            <p className="text-muted-foreground whitespace-pre-line">
                                                {evento.descricao}
                                            </p>
                                            <p className="text-muted-foreground text-xs">
                                                {evento.quando}
                                                {evento.usuario
                                                    ? ` · ${evento.usuario}`
                                                    : ''}
                                            </p>
                                        </li>
                                    ))}
                                </ol>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="space-y-4">
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-base">
                                    <ShieldAlert className="h-4 w-4" />
                                    Sigilo e LGPD
                                </CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={(evento) => {
                                        evento.preventDefault();
                                        classificacao.patch(
                                            `/esic/admin/${pedido.id}/classificar`,
                                            { preserveScroll: true },
                                        );
                                    }}
                                    className="space-y-3"
                                >
                                    <div className="space-y-2">
                                        <Label>Classificação</Label>
                                        <Select
                                            value={classificacao.data.sigilo}
                                            onValueChange={(valor) =>
                                                classificacao.setData(
                                                    'sigilo',
                                                    valor,
                                                )
                                            }
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="PUBLICO">
                                                    Público
                                                </SelectItem>
                                                <SelectItem value="RESTRITO">
                                                    Restrito
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <label className="flex items-center gap-2 text-sm">
                                        <input
                                            type="checkbox"
                                            className="h-4 w-4"
                                            checked={
                                                classificacao.data
                                                    .contem_dados_pessoais
                                            }
                                            onChange={(evento) =>
                                                classificacao.setData(
                                                    'contem_dados_pessoais',
                                                    evento.target.checked,
                                                )
                                            }
                                        />
                                        Contém dados pessoais (LGPD)
                                    </label>
                                    <Button
                                        type="submit"
                                        size="sm"
                                        variant="outline"
                                        disabled={classificacao.processing}
                                    >
                                        Salvar classificação
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        {pode_responder && (
                            <>
                                {podeProrrogar && (
                                    <Card>
                                        <CardHeader>
                                            <CardTitle className="text-base">
                                                Prorrogar prazo
                                            </CardTitle>
                                            <CardDescription>
                                                Uma única prorrogação de 10
                                                dias.
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <form
                                                onSubmit={(evento) => {
                                                    evento.preventDefault();
                                                    prorrogacao.post(
                                                        `/esic/admin/${pedido.id}/prorrogar`,
                                                        {
                                                            preserveScroll: true,
                                                        },
                                                    );
                                                }}
                                                className="space-y-3"
                                            >
                                                <Textarea
                                                    rows={3}
                                                    placeholder="Justificativa da prorrogação"
                                                    value={
                                                        prorrogacao.data
                                                            .justificativa
                                                    }
                                                    onChange={(evento) =>
                                                        prorrogacao.setData(
                                                            'justificativa',
                                                            evento.target.value,
                                                        )
                                                    }
                                                />
                                                {prorrogacao.errors
                                                    .justificativa && (
                                                    <p className="text-sm text-red-600">
                                                        {
                                                            prorrogacao.errors
                                                                .justificativa
                                                        }
                                                    </p>
                                                )}
                                                <Button
                                                    type="submit"
                                                    size="sm"
                                                    disabled={
                                                        prorrogacao.processing
                                                    }
                                                >
                                                    Prorrogar por 10 dias
                                                </Button>
                                            </form>
                                        </CardContent>
                                    </Card>
                                )}

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            Responder
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <form
                                            onSubmit={(evento) => {
                                                evento.preventDefault();
                                                resposta.post(
                                                    `/esic/admin/${pedido.id}/responder`,
                                                    { preserveScroll: true },
                                                );
                                            }}
                                            className="space-y-3"
                                        >
                                            <Textarea
                                                rows={4}
                                                placeholder="Resposta ao solicitante"
                                                value={resposta.data.resposta}
                                                onChange={(evento) =>
                                                    resposta.setData(
                                                        'resposta',
                                                        evento.target.value,
                                                    )
                                                }
                                            />
                                            {resposta.errors.resposta && (
                                                <p className="text-sm text-red-600">
                                                    {resposta.errors.resposta}
                                                </p>
                                            )}
                                            <Button
                                                type="submit"
                                                size="sm"
                                                disabled={resposta.processing}
                                            >
                                                Enviar resposta
                                            </Button>
                                        </form>
                                    </CardContent>
                                </Card>

                                <Card>
                                    <CardHeader>
                                        <CardTitle className="text-base">
                                            Negar acesso
                                        </CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <form
                                            onSubmit={(evento) => {
                                                evento.preventDefault();
                                                negativa.post(
                                                    `/esic/admin/${pedido.id}/negar`,
                                                    { preserveScroll: true },
                                                );
                                            }}
                                            className="space-y-3"
                                        >
                                            <Textarea
                                                rows={4}
                                                placeholder="Motivo legal da negativa"
                                                value={
                                                    negativa.data
                                                        .motivo_negativa
                                                }
                                                onChange={(evento) =>
                                                    negativa.setData(
                                                        'motivo_negativa',
                                                        evento.target.value,
                                                    )
                                                }
                                            />
                                            {negativa.errors
                                                .motivo_negativa && (
                                                <p className="text-sm text-red-600">
                                                    {
                                                        negativa.errors
                                                            .motivo_negativa
                                                    }
                                                </p>
                                            )}
                                            <Button
                                                type="submit"
                                                size="sm"
                                                variant="destructive"
                                                disabled={negativa.processing}
                                            >
                                                Registrar negativa
                                            </Button>
                                        </form>
                                    </CardContent>
                                </Card>
                            </>
                        )}
                    </div>
                </div>
            </div>
        </AppLayout>
    );
}
