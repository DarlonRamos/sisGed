import { Head, Link } from '@inertiajs/react';
import { FileWarning, Plus, Trash2 } from 'lucide-react';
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Eliminação de Papel',
        href: '/eliminacao',
    },
];

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    status: string;
    documentos_count: number;
    impugnacoes_pendentes_count: number;
    criado_por: string | null;
}

interface Props {
    editais: Edital[];
    elegiveis_count: number;
}

const STATUS_LABEL: Record<string, string> = {
    RASCUNHO: 'Rascunho',
    PUBLICADO: 'Publicado',
    ATA_REGISTRADA: 'Ata registrada',
    CONCLUIDO: 'Concluído',
    CANCELADO: 'Cancelado',
};

const STATUS_CLASS: Record<string, string> = {
    RASCUNHO: 'bg-slate-100 text-slate-700',
    PUBLICADO: 'bg-blue-100 text-blue-700',
    ATA_REGISTRADA: 'bg-amber-100 text-amber-700',
    CONCLUIDO: 'bg-emerald-100 text-emerald-700',
    CANCELADO: 'bg-red-100 text-red-700',
};

export default function Index({ editais, elegiveis_count }: Props) {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Eliminação de Papel" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <h1 className="text-3xl font-bold tracking-tight">
                            🗑️ Eliminação de Papel
                        </h1>
                        <p className="text-muted-foreground">
                            Workflow da Lei 8.159/1991 e da Resolução CONARQ
                            40/2014: edital, prazo de impugnação, ata da CPAD e
                            registro da destruição. A cópia digital é sempre
                            preservada.
                        </p>
                    </div>

                    <Button asChild>
                        <Link href="/eliminacao/create">
                            <Plus className="mr-2 h-4 w-4" />
                            Novo edital
                        </Link>
                    </Button>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Editais
                            </CardTitle>
                            <FileWarning className="text-muted-foreground h-4 w-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {editais.length}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Registrados no sistema
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Documentos elegíveis
                            </CardTitle>
                            <Trash2 className="h-4 w-4 text-emerald-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {elegiveis_count}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Guarda temporária vencida
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Editais de eliminação</CardTitle>
                        <CardDescription>
                            Só documentos de guarda temporária, com prazo
                            vencido, podem ser incluídos em um edital.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Edital</TableHead>
                                    <TableHead>Emissão</TableHead>
                                    <TableHead>Limite de impugnação</TableHead>
                                    <TableHead>Documentos</TableHead>
                                    <TableHead>Impugnações</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {editais.length === 0 && (
                                    <TableRow>
                                        <TableCell
                                            colSpan={6}
                                            className="text-muted-foreground py-8 text-center"
                                        >
                                            Nenhum edital criado. Use “Novo
                                            edital” para começar.
                                        </TableCell>
                                    </TableRow>
                                )}
                                {editais.map((edital) => (
                                    <TableRow key={edital.id}>
                                        <TableCell>
                                            <Link
                                                href={`/eliminacao/${edital.id}`}
                                                className="font-medium hover:underline"
                                            >
                                                {edital.numero}
                                            </Link>
                                            <div className="text-muted-foreground text-xs">
                                                {edital.criado_por ?? '—'}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {edital.data_emissao ?? '—'}
                                        </TableCell>
                                        <TableCell>
                                            {edital.data_limite_impugnacao ??
                                                '—'}
                                        </TableCell>
                                        <TableCell>
                                            {edital.documentos_count}
                                        </TableCell>
                                        <TableCell>
                                            {edital.impugnacoes_pendentes_count >
                                            0 ? (
                                                <Badge variant="destructive">
                                                    {
                                                        edital.impugnacoes_pendentes_count
                                                    }{' '}
                                                    pendente(s)
                                                </Badge>
                                            ) : (
                                                <span className="text-muted-foreground text-xs">
                                                    —
                                                </span>
                                            )}
                                        </TableCell>
                                        <TableCell>
                                            <span
                                                className={`inline-flex rounded-full px-2 py-1 text-xs font-medium ${
                                                    STATUS_CLASS[
                                                        edital.status
                                                    ] ?? ''
                                                }`}
                                            >
                                                {STATUS_LABEL[edital.status] ??
                                                    edital.status}
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
