import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CheckCircle2,
    Gavel,
    Megaphone,
    Trash2,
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Textarea } from '@/components/ui/textarea';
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

const STATUS_LABEL: Record<string, string> = {
    RASCUNHO: 'Rascunho',
    PUBLICADO: 'Publicado',
    ATA_REGISTRADA: 'Ata registrada',
    CONCLUIDO: 'Concluído',
    CANCELADO: 'Cancelado',
};

function LinhaImpugnacao({ impugnacao }: { impugnacao: Impugnacao }) {
    const { data, setData, post, processing, reset, errors } = useForm<{
        resultado: string;
        resposta: string;
    }>({
        resultado: 'INDEFERIDA',
        resposta: '',
    });

    const julgar = (evento: React.FormEvent) => {
        evento.preventDefault();
        post(`/eliminacao/impugnacoes/${impugnacao.id}/julgar`, {
            preserveScroll: true,
            onSuccess: () => reset('resposta'),
        });
    };

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                        <CardTitle className="text-base">
                            {impugnacao.nome}
                        </CardTitle>
                        <CardDescription>
                            {impugnacao.email}
                            {impugnacao.cpf ? ` · CPF ${impugnacao.cpf}` : ''}
                        </CardDescription>
                    </div>
                    <Badge
                        variant={
                            impugnacao.status === 'PENDENTE'
                                ? 'destructive'
                                : 'secondary'
                        }
                    >
                        {impugnacao.status}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-3">
                {impugnacao.documento && (
                    <p className="text-sm">
                        <span className="text-muted-foreground">
                            Documento questionado:{' '}
                        </span>
                        {impugnacao.documento}
                    </p>
                )}
                <p className="text-sm whitespace-pre-line">
                    {impugnacao.justificativa}
                </p>

                {impugnacao.status === 'PENDENTE' ? (
                    <form
                        onSubmit={julgar}
                        className="space-y-3 rounded-md border p-3"
                    >
                        <div className="space-y-2">
                            <Label>Resultado do julgamento</Label>
                            <Select
                                value={data.resultado}
                                onValueChange={(valor) =>
                                    setData('resultado', valor)
                                }
                            >
                                <SelectTrigger>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="INDEFERIDA">
                                        Indeferir (mantém no edital)
                                    </SelectItem>
                                    <SelectItem value="DEFERIDA">
                                        Deferir (retira do edital)
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor={`resposta-${impugnacao.id}`}>
                                Resposta
                            </Label>
                            <Textarea
                                id={`resposta-${impugnacao.id}`}
                                rows={3}
                                value={data.resposta}
                                onChange={(evento) =>
                                    setData('resposta', evento.target.value)
                                }
                            />
                            {errors.resposta && (
                                <p className="text-sm text-red-600">
                                    {errors.resposta}
                                </p>
                            )}
                        </div>
                        <Button
                            type="submit"
                            size="sm"
                            disabled={processing || !data.resposta}
                        >
                            <Gavel className="mr-2 h-4 w-4" />
                            Julgar impugnação
                        </Button>
                    </form>
                ) : (
                    <div className="bg-muted/50 rounded-md p-3 text-sm">
                        <p className="font-medium">
                            Resposta ({impugnacao.respondido_por ?? 'sistema'})
                        </p>
                        <p className="whitespace-pre-line">
                            {impugnacao.resposta}
                        </p>
                        <p className="text-muted-foreground mt-1 text-xs">
                            {impugnacao.respondido_em}
                        </p>
                    </div>
                )}
            </CardContent>
        </Card>
    );
}

export default function Show({
    edital,
    documentos,
    impugnacoes,
    pode_publicar,
    pode_registrar_ata,
    pode_registrar_destruicao,
    impugnacoes_pendentes,
}: Props) {
    const ata = useForm<{
        cpad_membros: string;
        responsavel_ata_nome: string;
        ata_conteudo: string;
    }>({
        cpad_membros: edital.cpad_membros ?? '',
        responsavel_ata_nome: edital.responsavel_ata_nome ?? '',
        ata_conteudo: edital.ata_conteudo ?? '',
    });

    const destruicao = useForm<{
        metodo: string;
        responsavel: string;
        observacoes: string;
    }>({
        metodo: edital.destruicao_metodo ?? '',
        responsavel: edital.destruicao_responsavel ?? '',
        observacoes: edital.destruicao_observacoes ?? '',
    });

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Eliminação de Papel', href: '/eliminacao' },
        { title: edital.numero, href: `/eliminacao/${edital.id}` },
    ];

    const publicar = () => {
        router.post(`/eliminacao/${edital.id}/publicar`, undefined, {
            preserveScroll: true,
        });
    };

    const enviarAta = (evento: React.FormEvent) => {
        evento.preventDefault();
        ata.post(`/eliminacao/${edital.id}/ata`, { preserveScroll: true });
    };

    const enviarDestruicao = (evento: React.FormEvent) => {
        evento.preventDefault();
        destruicao.post(`/eliminacao/${edital.id}/destruicao`, {
            preserveScroll: true,
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Edital ${edital.numero}`} />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                        <Button variant="ghost" size="sm" asChild>
                            <Link href="/eliminacao">
                                <ArrowLeft className="mr-2 h-4 w-4" />
                                Voltar
                            </Link>
                        </Button>
                        <h1 className="mt-2 text-3xl font-bold tracking-tight">
                            {edital.numero}
                        </h1>
                        <p className="text-muted-foreground">{edital.titulo}</p>
                    </div>
                    <Badge className="text-sm">
                        {STATUS_LABEL[edital.status] ?? edital.status}
                    </Badge>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Emissão</CardDescription>
                        </CardHeader>
                        <CardContent className="font-medium">
                            {edital.data_emissao ?? '—'}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Limite de impugnação
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="font-medium">
                            {edital.data_limite_impugnacao ?? '—'}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Documentos</CardDescription>
                        </CardHeader>
                        <CardContent className="font-medium">
                            {documentos.length}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>
                                Impugnações pendentes
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="font-medium">
                            {impugnacoes_pendentes}
                        </CardContent>
                    </Card>
                </div>

                {edital.descricao && (
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>Observações</CardDescription>
                        </CardHeader>
                        <CardContent className="text-sm whitespace-pre-line">
                            {edital.descricao}
                        </CardContent>
                    </Card>
                )}

                {edital.status === 'RASCUNHO' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>1. Publicar o edital</CardTitle>
                            <CardDescription>
                                A publicação abre o prazo de{' '}
                                {edital.prazo_impugnacao_dias} dias para
                                impugnações. O edital fica visível na área
                                pública.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Button
                                onClick={publicar}
                                disabled={!pode_publicar}
                            >
                                <Megaphone className="mr-2 h-4 w-4" />
                                Publicar edital
                            </Button>
                        </CardContent>
                    </Card>
                )}

                {edital.status === 'PUBLICADO' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>2. Ata da CPAD</CardTitle>
                            <CardDescription>
                                A ata só pode ser registrada após o fim do prazo
                                de impugnação e com todas as impugnações
                                julgadas.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            {pode_registrar_ata ? (
                                <form
                                    onSubmit={enviarAta}
                                    className="grid gap-3 md:grid-cols-2"
                                >
                                    <div className="space-y-2">
                                        <Label htmlFor="cpad">
                                            Membros da CPAD
                                        </Label>
                                        <Textarea
                                            id="cpad"
                                            rows={3}
                                            value={ata.data.cpad_membros}
                                            onChange={(evento) =>
                                                ata.setData(
                                                    'cpad_membros',
                                                    evento.target.value,
                                                )
                                            }
                                            placeholder="Nome e cargo de cada membro"
                                        />
                                        {ata.errors.cpad_membros && (
                                            <p className="text-sm text-red-600">
                                                {ata.errors.cpad_membros}
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="responsavel_ata">
                                            Responsável pela ata
                                        </Label>
                                        <Input
                                            id="responsavel_ata"
                                            value={
                                                ata.data.responsavel_ata_nome
                                            }
                                            onChange={(evento) =>
                                                ata.setData(
                                                    'responsavel_ata_nome',
                                                    evento.target.value,
                                                )
                                            }
                                        />
                                        {ata.errors.responsavel_ata_nome && (
                                            <p className="text-sm text-red-600">
                                                {
                                                    ata.errors
                                                        .responsavel_ata_nome
                                                }
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2 md:col-span-2">
                                        <Label htmlFor="ata">
                                            Conteúdo da ata
                                        </Label>
                                        <Textarea
                                            id="ata"
                                            rows={5}
                                            value={ata.data.ata_conteudo}
                                            onChange={(evento) =>
                                                ata.setData(
                                                    'ata_conteudo',
                                                    evento.target.value,
                                                )
                                            }
                                        />
                                        {ata.errors.ata_conteudo && (
                                            <p className="text-sm text-red-600">
                                                {ata.errors.ata_conteudo}
                                            </p>
                                        )}
                                    </div>
                                    <div className="md:col-span-2">
                                        <Button
                                            type="submit"
                                            disabled={ata.processing}
                                        >
                                            Registrar ata da CPAD
                                        </Button>
                                    </div>
                                </form>
                            ) : (
                                <p className="text-muted-foreground text-sm">
                                    {impugnacoes_pendentes > 0
                                        ? 'Existem impugnações pendentes. Julgue todas abaixo.'
                                        : `Aguarde o fim do prazo de impugnação (${edital.data_limite_impugnacao ?? '—'}).`}
                                </p>
                            )}
                        </CardContent>
                    </Card>
                )}

                {edital.status === 'ATA_REGISTRADA' && (
                    <Card>
                        <CardHeader>
                            <CardTitle>3. Destruição física</CardTitle>
                            <CardDescription>
                                Registre a destruição do papel. A cópia digital
                                e o hash SHA-256 continuam preservados.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={enviarDestruicao}
                                className="grid gap-3 md:grid-cols-2"
                            >
                                <div className="space-y-2">
                                    <Label htmlFor="metodo">
                                        Método de destruição
                                    </Label>
                                    <Input
                                        id="metodo"
                                        value={destruicao.data.metodo}
                                        onChange={(evento) =>
                                            destruicao.setData(
                                                'metodo',
                                                evento.target.value,
                                            )
                                        }
                                        placeholder="Ex.: fragmentação"
                                    />
                                    {destruicao.errors.metodo && (
                                        <p className="text-sm text-red-600">
                                            {destruicao.errors.metodo}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="destruicao_responsavel">
                                        Responsável
                                    </Label>
                                    <Input
                                        id="destruicao_responsavel"
                                        value={destruicao.data.responsavel}
                                        onChange={(evento) =>
                                            destruicao.setData(
                                                'responsavel',
                                                evento.target.value,
                                            )
                                        }
                                    />
                                    {destruicao.errors.responsavel && (
                                        <p className="text-sm text-red-600">
                                            {destruicao.errors.responsavel}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2 md:col-span-2">
                                    <Label htmlFor="observacoes">
                                        Observações (opcional)
                                    </Label>
                                    <Textarea
                                        id="observacoes"
                                        rows={3}
                                        value={destruicao.data.observacoes}
                                        onChange={(evento) =>
                                            destruicao.setData(
                                                'observacoes',
                                                evento.target.value,
                                            )
                                        }
                                    />
                                </div>
                                <div className="md:col-span-2">
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        disabled={
                                            destruicao.processing ||
                                            !pode_registrar_destruicao
                                        }
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Registrar destruição física
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                )}

                {(edital.status === 'ATA_REGISTRADA' ||
                    edital.status === 'CONCLUIDO') &&
                    edital.ata_registrada_em && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                                    Ata da CPAD
                                </CardTitle>
                                <CardDescription>
                                    Registrada em {edital.ata_registrada_em} por{' '}
                                    {edital.responsavel_ata_nome}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-3 text-sm">
                                <p className="whitespace-pre-line">
                                    {edital.ata_conteudo}
                                </p>
                                <p className="text-muted-foreground">
                                    <strong>Membros:</strong>{' '}
                                    {edital.cpad_membros}
                                </p>
                                {edital.destruicao_realizada_em && (
                                    <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 text-emerald-900">
                                        <p className="font-medium">
                                            Destruição registrada em{' '}
                                            {edital.destruicao_realizada_em}
                                        </p>
                                        <p>
                                            Método: {edital.destruicao_metodo} ·
                                            Responsável:{' '}
                                            {edital.destruicao_responsavel}
                                        </p>
                                        {edital.destruicao_observacoes && (
                                            <p>
                                                {edital.destruicao_observacoes}
                                            </p>
                                        )}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}

                <Card>
                    <CardHeader>
                        <CardTitle>Documentos do edital</CardTitle>
                        <CardDescription>
                            O hash registrado é uma fotografia do documento no
                            momento da inclusão.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Documento</TableHead>
                                    <TableHead>Prazo de guarda</TableHead>
                                    <TableHead>Hash SHA-256</TableHead>
                                    <TableHead>Situação</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {documentos.map((documento) => (
                                    <TableRow key={documento.id}>
                                        <TableCell>
                                            <div className="font-medium">
                                                {documento.titulo}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {documento.tipo_documental}
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            {documento.prazo_guarda_total_anos}{' '}
                                            anos
                                            <div className="text-muted-foreground text-xs">
                                                até{' '}
                                                {documento.data_limite_guarda ??
                                                    '—'}
                                            </div>
                                        </TableCell>
                                        <TableCell className="max-w-[220px] truncate font-mono text-[11px]">
                                            {documento.hash_sha256}
                                        </TableCell>
                                        <TableCell>
                                            {documento.destruido ? (
                                                <Badge variant="secondary">
                                                    Papel destruído em{' '}
                                                    {documento.destruido_em}
                                                </Badge>
                                            ) : (
                                                <Badge variant="outline">
                                                    Aguardando
                                                </Badge>
                                            )}
                                        </TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>
                            Impugnações ({impugnacoes.length})
                        </CardTitle>
                        <CardDescription>
                            Qualquer cidadão pode impugnar o edital durante o
                            prazo legal.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {impugnacoes.length === 0 && (
                            <p className="text-muted-foreground text-sm">
                                Nenhuma impugnação registrada.
                            </p>
                        )}
                        {impugnacoes.map((impugnacao) => (
                            <LinhaImpugnacao
                                key={impugnacao.id}
                                impugnacao={impugnacao}
                            />
                        ))}
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
