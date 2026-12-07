import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, Clock, FileText, Search } from 'lucide-react';
import LaiLayout from '@/layouts/lai-layout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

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

const STATUS_LABEL: Record<string, string> = {
    RECEBIDO: 'Recebido',
    EM_ANALISE: 'Em análise',
    RESPONDIDO: 'Respondido',
    NEGADO: 'Negado',
    CANCELADO: 'Cancelado',
};

export default function Acompanhar({ pedido }: { pedido: Pedido | null }) {
    const { data, setData, post, processing, errors } = useForm<{
        protocolo: string;
        email: string;
    }>({
        protocolo: '',
        email: '',
    });

    const enviar = (evento: React.FormEvent) => {
        evento.preventDefault();
        post('/esic/acompanhar', { preserveScroll: true });
    };

    return (
        <LaiLayout>
            <Head title="Acompanhar pedido e-SIC" />

            <div className="mx-auto max-w-3xl space-y-6 px-4 py-8">
                <div>
                    <Link
                        href="/esic"
                        className="text-muted-foreground inline-flex items-center text-sm hover:underline"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Voltar ao e-SIC
                    </Link>
                    <h1 className="mt-3 text-3xl font-bold tracking-tight">
                        Acompanhar pedido
                    </h1>
                    <p className="text-muted-foreground mt-2">
                        Informe o protocolo e o e-mail usados no pedido.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Search className="h-5 w-5" />
                            Consultar
                        </CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={enviar}
                            className="grid gap-3 sm:grid-cols-2"
                        >
                            <div className="space-y-2">
                                <Label htmlFor="protocolo">Protocolo</Label>
                                <Input
                                    id="protocolo"
                                    value={data.protocolo}
                                    onChange={(evento) =>
                                        setData(
                                            'protocolo',
                                            evento.target.value,
                                        )
                                    }
                                    placeholder="SIC-2026-000001"
                                />
                                {errors.protocolo && (
                                    <p className="text-sm text-red-600">
                                        {errors.protocolo}
                                    </p>
                                )}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="email">E-mail</Label>
                                <Input
                                    id="email"
                                    type="email"
                                    value={data.email}
                                    onChange={(evento) =>
                                        setData('email', evento.target.value)
                                    }
                                />
                                {errors.email && (
                                    <p className="text-sm text-red-600">
                                        {errors.email}
                                    </p>
                                )}
                            </div>
                            <div className="sm:col-span-2">
                                <Button type="submit" disabled={processing}>
                                    {processing
                                        ? 'Consultando...'
                                        : 'Consultar'}
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>

                {pedido && (
                    <Card>
                        <CardHeader>
                            <div className="flex flex-wrap items-start justify-between gap-2">
                                <div>
                                    <CardTitle>{pedido.protocolo}</CardTitle>
                                    <CardDescription>
                                        {pedido.assunto}
                                    </CardDescription>
                                </div>
                                <div className="flex gap-2">
                                    <Badge variant="secondary">
                                        {STATUS_LABEL[pedido.status] ??
                                            pedido.status}
                                    </Badge>
                                    {pedido.esta_vencido && (
                                        <Badge variant="destructive">
                                            Prazo vencido
                                        </Badge>
                                    )}
                                </div>
                            </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-2 text-sm sm:grid-cols-2">
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Data do pedido
                                    </span>
                                    {pedido.data_pedido ?? '—'}
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Prazo de resposta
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
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Sigilo
                                    </span>
                                    {pedido.sigilo}
                                </div>
                                <div>
                                    <span className="text-muted-foreground block text-xs">
                                        Dados pessoais (LGPD)
                                    </span>
                                    {pedido.contem_dados_pessoais
                                        ? 'Sim'
                                        : 'Não'}
                                </div>
                            </div>

                            <div>
                                <span className="text-muted-foreground block text-xs">
                                    Descrição
                                </span>
                                <p className="text-sm whitespace-pre-line">
                                    {pedido.descricao}
                                </p>
                            </div>

                            {pedido.resposta && (
                                <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                                    <p className="flex items-center gap-2 font-medium">
                                        <FileText className="h-4 w-4" />
                                        Resposta
                                    </p>
                                    <p className="mt-1 text-sm whitespace-pre-line">
                                        {pedido.resposta}
                                    </p>
                                    <p className="mt-1 text-xs">
                                        {pedido.respondido_em}
                                    </p>
                                </div>
                            )}

                            {pedido.motivo_negativa && (
                                <div className="rounded-md border border-red-200 bg-red-50 p-3 text-red-900">
                                    <p className="font-medium">
                                        Motivo da negativa
                                    </p>
                                    <p className="mt-1 text-sm whitespace-pre-line">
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
                )}
            </div>
        </LaiLayout>
    );
}
