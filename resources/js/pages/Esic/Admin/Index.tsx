import { Head, Link, router } from '@inertiajs/react';
import { Search } from 'lucide-react';
import { useState } from 'react';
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
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [{ title: 'e-SIC', href: '/esic/admin' }];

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

interface Paginado {
    data: Pedido[];
    current_page: number;
    last_page: number;
    total: number;
    links: Array<{ url: string | null; label: string; active: boolean }>;
}

interface Props {
    pedidos: Paginado;
    filtros: { busca?: string; status?: string; situacao?: string };
    status_disponiveis: string[];
}

const STATUS_LABEL: Record<string, string> = {
    RECEBIDO: 'Recebido',
    EM_ANALISE: 'Em análise',
    RESPONDIDO: 'Respondido',
    NEGADO: 'Negado',
    CANCELADO: 'Cancelado',
};

export default function Index({ pedidos, filtros, status_disponiveis }: Props) {
    const [busca, setBusca] = useState(filtros.busca ?? '');
    const [status, setStatus] = useState(filtros.status ?? 'todos');
    const [situacao, setSituacao] = useState(filtros.situacao ?? 'todos');

    const filtrar = (evento?: React.FormEvent) => {
        evento?.preventDefault();
        router.get(
            '/esic/admin',
            {
                busca: busca || undefined,
                status: status === 'todos' ? undefined : status,
                situacao: situacao === 'todos' ? undefined : situacao,
            },
            { preserveState: true, replace: true },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="e-SIC - Gestão de pedidos" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        📨 e-SIC — Pedidos de acesso
                    </h1>
                    <p className="text-muted-foreground">
                        Acompanhe os pedidos da Lei de Acesso à Informação. O
                        prazo é de 20 dias, prorrogável por mais 10.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Filtros</CardTitle>
                        <CardDescription>
                            Busque por protocolo, nome, e-mail ou assunto.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={filtrar}
                            className="grid gap-3 md:grid-cols-4"
                        >
                            <Input
                                placeholder="Buscar..."
                                value={busca}
                                onChange={(evento) =>
                                    setBusca(evento.target.value)
                                }
                            />
                            <Select value={status} onValueChange={setStatus}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todos">
                                        Todos os status
                                    </SelectItem>
                                    {status_disponiveis.map((item) => (
                                        <SelectItem key={item} value={item}>
                                            {STATUS_LABEL[item] ?? item}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={situacao}
                                onValueChange={setSituacao}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder="Situação" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="todos">
                                        Todas as situações
                                    </SelectItem>
                                    <SelectItem value="vencidos">
                                        Somente vencidos
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            <Button type="submit">
                                <Search className="mr-2 h-4 w-4" />
                                Filtrar
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Pedidos ({pedidos.total})</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Protocolo</TableHead>
                                    <TableHead>Solicitante</TableHead>
                                    <TableHead>Assunto</TableHead>
                                    <TableHead>Recebido</TableHead>
                                    <TableHead>Prazo</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {pedidos.data.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="text-muted-foreground py-8 text-center"
                                        >
                                            Nenhum pedido encontrado.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {pedidos.data.map((pedido) => (
                                    <TableRow key={pedido.id}>
                                        <TableCell>
                                            <Link
                                                href={`/esic/admin/${pedido.id}`}
                                                className="font-mono text-sm font-medium hover:underline"
                                            >
                                                {pedido.protocolo}
                                            </Link>
                                        </TableCell>
                                        <TableCell>
                                            <div>{pedido.nome_solicitante}</div>
                                            <div className="text-muted-foreground text-xs">
                                                {pedido.email}
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-[260px] truncate">
                                            {pedido.assunto}
                                        </TableCell>
                                        <TableCell>
                                            {pedido.data_pedido ?? '—'}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={
                                                    pedido.esta_vencido
                                                        ? 'font-medium text-red-600'
                                                        : ''
                                                }
                                            >
                                                {pedido.prazo_vigente ?? '—'}
                                            </span>
                                        </TableCell>
                                        <TableCell>
                                            <div className="flex flex-wrap gap-1">
                                                <Badge variant="secondary">
                                                    {STATUS_LABEL[
                                                        pedido.status
                                                    ] ?? pedido.status}
                                                </Badge>
                                                {pedido.sigilo ===
                                                    'RESTRITO' && (
                                                    <Badge variant="outline">
                                                        Sigilo
                                                    </Badge>
                                                )}
                                                {pedido.contem_dados_pessoais && (
                                                    <Badge variant="outline">
                                                        LGPD
                                                    </Badge>
                                                )}
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>

                        {pedidos.last_page > 1 && (
                            <div className="mt-4 flex items-center justify-center gap-1">
                                {pedidos.links.map((link, index) => (
                                    <Link
                                        key={index}
                                        href={link.url || '#'}
                                        className={`rounded border px-3 py-1 text-sm ${
                                            link.active
                                                ? 'bg-primary text-primary-foreground'
                                                : 'hover:bg-accent'
                                        } ${!link.url ? 'pointer-events-none opacity-50' : ''}`}
                                        dangerouslySetInnerHTML={{
                                            __html: link.label,
                                        }}
                                    />
                                ))}
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
