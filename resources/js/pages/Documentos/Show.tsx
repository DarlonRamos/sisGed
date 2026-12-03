import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Download,
    ShieldCheck,
    FileText,
    Calendar,
    Globe,
    HardDrive,
    Eye,
    Lock,
    Table2,
    Clock,
    PenLine,
    Trash2,
} from 'lucide-react';
import { useState } from 'react';
import AppLayout from '@/layouts/app-layout';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import type { BreadcrumbItem } from '@/types';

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
    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Documentos', href: '/documentos' },
        { title: documento.titulo, href: `/documentos/${documento.id}` },
    ];

    const formatarTamanho = (bytes: number) => {
        if (bytes < 1024) return bytes + ' B';
        if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(2) + ' KB';
        return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
    };

    const formatarData = (data: string | null) => {
        if (!data) return '-';
        return new Date(data).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    const statusColors: Record<string, string> = {
        PENDENTE: 'bg-yellow-100 text-yellow-800',
        DIGITALIZADO: 'bg-blue-100 text-blue-800',
        ASSINADO: 'bg-green-100 text-green-800',
        ELIMINADO: 'bg-red-100 text-red-800',
    };

    const ttd = documento.tabela_temporalidade;

    // Trava de publicação (mesma regra do backend)
    const podePublicar =
        documento.destinacao_final === 'GUARDA_PERMANENTE' ||
        documento.status === 'ASSINADO';

    const [processandoPublicacao, setProcessandoPublicacao] = useState(false);

    const alternarPublicacao = () => {
        setProcessandoPublicacao(true);

        router.patch(
            `/documentos/${documento.id}/publicacao`,
            { publico: !documento.publico },
            {
                preserveScroll: true,
                onFinish: () => setProcessandoPublicacao(false),
            },
        );
    };

    const [processandoAssinatura, setProcessandoAssinatura] = useState(false);
    const assinaturaAtiva = assinatura?.status === 'ASSINADA';

    const assinarSimulada = () => {
        const confirmado = window.confirm(
            'Registrar uma assinatura SIMULADA?\n\nEla não tem validade jurídica e NÃO libera a publicação no Portal LAI.',
        );

        if (!confirmado) {
            return;
        }

        setProcessandoAssinatura(true);
        router.post(
            `/documentos/${documento.id}/assinar`,
            { tipo: 'SIMULADA' },
            {
                preserveScroll: true,
                onFinish: () => setProcessandoAssinatura(false),
            },
        );
    };

    const revogarAssinatura = () => {
        if (!window.confirm('Remover a assinatura deste documento?')) {
            return;
        }

        setProcessandoAssinatura(true);
        router.post(
            `/documentos/${documento.id}/assinatura/revogar`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setProcessandoAssinatura(false),
            },
        );
    };

    const verificarAssinatura = () => {
        setProcessandoAssinatura(true);
        router.post(
            `/documentos/${documento.id}/assinatura/verificar`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setProcessandoAssinatura(false),
            },
        );
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={documento.titulo} />

            <div className="mx-auto flex h-full max-w-5xl flex-1 flex-col gap-4 p-4">
                {/* Header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                        <Link href="/documentos">
                            <Button variant="outline" size="sm">
                                <ArrowLeft className="h-4 w-4" />
                            </Button>
                        </Link>
                        <div>
                            <h1 className="text-2xl font-bold tracking-tight">
                                {documento.titulo}
                            </h1>
                            <p className="text-muted-foreground">
                                {documento.assunto || 'Sem assunto'}
                            </p>
                        </div>
                    </div>
                    <Badge className={statusColors[documento.status] || ''}>
                        {documento.status}
                    </Badge>
                </div>

                {/* Ações */}
                <div className="flex flex-wrap gap-2">
                    <a href={`/documentos/${documento.id}/download`}>
                        <Button>
                            <Download className="mr-2 h-4 w-4" />
                            Baixar PDF
                        </Button>
                    </a>
                    <a
                        href={`/documentos/${documento.id}/visualizar`}
                        target="_blank"
                        rel="noopener noreferrer"
                    >
                        <Button variant="secondary">
                            <Eye className="mr-2 h-4 w-4" />
                            Visualizar PDF
                        </Button>
                    </a>
                    <Link href={`/documentos/${documento.id}/verificar`}>
                        <Button variant="outline">
                            <ShieldCheck className="mr-2 h-4 w-4" />
                            Verificar Integridade
                        </Button>
                    </Link>
                </div>

                {/* Card: Publicação no Portal LAI */}
                <Card
                    className={
                        documento.publico
                            ? 'border-green-200 bg-green-50/50 dark:border-green-900 dark:bg-green-950/20'
                            : undefined
                    }
                >
                    <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <Globe className="h-5 w-5" />
                                    Portal LAI
                                </CardTitle>
                                <CardDescription>
                                    Transparência ativa — cópia autenticada
                                    disponível ao cidadão
                                </CardDescription>
                            </div>
                            {documento.publico ? (
                                <Badge className="bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                                    🌐 Publicado
                                </Badge>
                            ) : (
                                <Badge variant="secondary">Não publicado</Badge>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {documento.publico ? (
                            <p className="text-sm">
                                Publicado em{' '}
                                <strong>
                                    {formatarData(documento.publicado_em)}
                                </strong>
                                . O cidadão pode baixar a cópia autenticada (PDF
                                + espelho de metadados + hash SHA-256).
                            </p>
                        ) : podePublicar ? (
                            <p className="text-muted-foreground text-sm">
                                Este documento atende à regra de publicação
                                (destinação GUARDA_PERMANENTE ou status
                                ASSINADO) e pode ser exposto no Portal LAI.
                            </p>
                        ) : (
                            <p className="text-sm text-yellow-700 dark:text-yellow-400">
                                <strong>Publicação bloqueada.</strong> Só é
                                permitido publicar documentos com destinação{' '}
                                <strong>GUARDA_PERMANENTE</strong> ou status{' '}
                                <strong>ASSINADO</strong>. Este documento é{' '}
                                {documento.destinacao_final ===
                                'GUARDA_TEMPORARIA'
                                    ? 'de guarda temporária'
                                    : documento.destinacao_final}{' '}
                                e está com status {documento.status}.
                            </p>
                        )}

                        <Button
                            onClick={alternarPublicacao}
                            disabled={
                                processandoPublicacao ||
                                (!documento.publico && !podePublicar)
                            }
                            variant={documento.publico ? 'outline' : 'default'}
                        >
                            {processandoPublicacao ? (
                                <Spinner className="mr-2 h-4 w-4" />
                            ) : documento.publico ? (
                                <Lock className="mr-2 h-4 w-4" />
                            ) : (
                                <Globe className="mr-2 h-4 w-4" />
                            )}
                            {documento.publico
                                ? 'Despublicar'
                                : 'Publicar no Portal LAI'}
                        </Button>
                    </CardContent>
                </Card>

                {/* Card: Assinatura Digital */}
                <Card
                    className={
                        assinaturaAtiva
                            ? assinatura?.tipo === 'ICP_BRASIL'
                                ? 'border-emerald-200 bg-emerald-50/50 dark:border-emerald-900 dark:bg-emerald-950/20'
                                : 'border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20'
                            : undefined
                    }
                >
                    <CardHeader>
                        <div className="flex items-start justify-between gap-4">
                            <div>
                                <CardTitle className="flex items-center gap-2">
                                    <PenLine className="h-5 w-5" />
                                    Assinatura Digital
                                </CardTitle>
                                <CardDescription>
                                    ICP-Brasil — validade jurídica do documento
                                </CardDescription>
                            </div>
                            {assinatura ? (
                                <Badge
                                    className={
                                        assinatura.status === 'INVALIDA'
                                            ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300'
                                            : assinatura.status === 'REVOGADA'
                                              ? 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300'
                                              : assinatura.tipo === 'ICP_BRASIL'
                                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                                    }
                                >
                                    {assinatura.status === 'INVALIDA'
                                        ? 'Inválida'
                                        : assinatura.status === 'REVOGADA'
                                          ? 'Revogada'
                                          : assinatura.tipo === 'ICP_BRASIL'
                                            ? 'ICP-Brasil'
                                            : 'Simulada'}
                                </Badge>
                            ) : (
                                <Badge variant="secondary">
                                    Sem assinatura
                                </Badge>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {assinaturaAtiva && assinatura ? (
                            <>
                                {assinatura.tipo === 'SIMULADA' && (
                                    <p className="rounded-md bg-amber-100/60 p-3 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
                                        <strong>Sem validade jurídica.</strong>{' '}
                                        Assinatura de demonstração: não altera o
                                        status do documento nem libera a
                                        publicação no Portal LAI.
                                    </p>
                                )}

                                <div className="grid gap-4 md:grid-cols-2">
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Titular
                                        </p>
                                        <p className="font-medium">
                                            {assinatura.certificado_titular ||
                                                '—'}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Data da assinatura
                                        </p>
                                        <p className="font-medium">
                                            {formatarData(
                                                assinatura.assinado_em,
                                            )}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Algoritmo
                                        </p>
                                        <p className="font-medium">
                                            {assinatura.algoritmo}
                                        </p>
                                    </div>
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Emissor do certificado
                                        </p>
                                        <p className="font-medium">
                                            {assinatura.certificado_emissor ||
                                                '—'}
                                        </p>
                                    </div>
                                </div>

                                <div>
                                    <p className="text-muted-foreground mb-2 text-sm">
                                        Hash assinado (SHA-256)
                                    </p>
                                    <code className="bg-muted block rounded-md p-3 text-xs break-all">
                                        {assinatura.hash_documento}
                                    </code>
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <Button
                                        onClick={verificarAssinatura}
                                        disabled={processandoAssinatura}
                                        variant="outline"
                                    >
                                        {processandoAssinatura ? (
                                            <Spinner className="mr-2 h-4 w-4" />
                                        ) : (
                                            <ShieldCheck className="mr-2 h-4 w-4" />
                                        )}
                                        Verificar assinatura
                                    </Button>
                                    <Button
                                        onClick={revogarAssinatura}
                                        disabled={processandoAssinatura}
                                        variant="ghost"
                                    >
                                        <Trash2 className="mr-2 h-4 w-4" />
                                        Remover assinatura
                                    </Button>
                                </div>
                            </>
                        ) : (
                            <>
                                {assinatura && (
                                    <p className="text-muted-foreground text-sm">
                                        A assinatura anterior está{' '}
                                        {assinatura.status === 'INVALIDA'
                                            ? 'inválida (o arquivo foi alterado após a assinatura)'
                                            : 'revogada'}
                                        .
                                    </p>
                                )}
                                <p className="text-muted-foreground text-sm">
                                    A assinatura ICP-Brasil exige um certificado
                                    digital A1 (.pfx) ou A3 (token), que ainda
                                    não está configurado neste ambiente. Por
                                    enquanto é possível registrar uma assinatura{' '}
                                    <strong>simulada</strong>, apenas para
                                    demonstrar o fluxo.
                                </p>
                                <Button
                                    onClick={assinarSimulada}
                                    disabled={processandoAssinatura}
                                >
                                    {processandoAssinatura ? (
                                        <Spinner className="mr-2 h-4 w-4" />
                                    ) : (
                                        <PenLine className="mr-2 h-4 w-4" />
                                    )}
                                    Registrar assinatura simulada
                                </Button>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Card: TTD Vinculada */}
                {ttd ? (
                    <Card className="border-blue-200 bg-blue-50/50 dark:border-blue-900 dark:bg-blue-950/20">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Table2 className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                                Tabela de Temporalidade Vinculada
                            </CardTitle>
                            <CardDescription>
                                Ciclo de vida do documento segundo a TTD
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="grid gap-4 md:grid-cols-2">
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Tipo Documental
                                    </p>
                                    <p className="font-semibold">
                                        {ttd.tipo_documental}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Destinação Final
                                    </p>
                                    {ttd.destinacao_final ===
                                    'GUARDA_PERMANENTE' ? (
                                        <Badge className="bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                                            🛡️ Guarda Permanente
                                        </Badge>
                                    ) : (
                                        <Badge className="bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300">
                                            🗑️ Eliminação
                                        </Badge>
                                    )}
                                </div>
                            </div>

                            <Separator />

                            <div className="grid gap-4 md:grid-cols-2">
                                <div className="flex items-center gap-3">
                                    <Clock className="h-8 w-8 text-blue-600" />
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Prazo Corrente
                                        </p>
                                        <p className="font-semibold">
                                            {ttd.prazo_guarda_corrente} ano(s)
                                        </p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-3">
                                    <Clock className="h-8 w-8 text-blue-600" />
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Prazo Intermediário
                                        </p>
                                        <p className="font-semibold">
                                            {ttd.prazo_guarda_intermediaria}{' '}
                                            ano(s)
                                        </p>
                                    </div>
                                </div>
                            </div>

                            {ttd.base_legal && (
                                <>
                                    <Separator />
                                    <div>
                                        <p className="text-muted-foreground text-sm">
                                            Base Legal
                                        </p>
                                        <p className="text-sm font-medium">
                                            {ttd.base_legal}
                                        </p>
                                    </div>
                                </>
                            )}

                            <Separator />

                            <div className="rounded-md bg-blue-100/50 p-3 dark:bg-blue-950/40">
                                <p className="text-sm text-blue-900 dark:text-blue-100">
                                    <strong>Prazo total de guarda:</strong>{' '}
                                    {ttd.prazo_guarda_corrente +
                                        ttd.prazo_guarda_intermediaria}{' '}
                                    ano(s)
                                    {ttd.destinacao_final ===
                                        'GUARDA_PERMANENTE' && (
                                        <span className="ml-2">
                                            → Após esse prazo, mantém-se em
                                            guarda permanente para sempre.
                                        </span>
                                    )}
                                    {ttd.destinacao_final === 'ELIMINACAO' && (
                                        <span className="ml-2">
                                            → Após esse prazo, pode ser
                                            eliminado mediante edital.
                                        </span>
                                    )}
                                </p>
                            </div>

                            <div className="flex justify-end">
                                <Link href={`/ttd/${ttd.id}/edit`}>
                                    <Button variant="outline" size="sm">
                                        <Table2 className="mr-2 h-4 w-4" />
                                        Ver TTD completa
                                    </Button>
                                </Link>
                            </div>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="border-yellow-200 bg-yellow-50/50 dark:border-yellow-900 dark:bg-yellow-950/20">
                        <CardContent className="py-6">
                            <div className="flex items-start gap-3">
                                <Table2 className="mt-0.5 h-5 w-5 flex-shrink-0 text-yellow-700 dark:text-yellow-500" />
                                <div>
                                    <p className="font-semibold text-yellow-800 dark:text-yellow-300">
                                        Sem Tabela de Temporalidade vinculada
                                    </p>
                                    <p className="text-sm text-yellow-700 dark:text-yellow-400">
                                        Este documento não possui uma TTD
                                        associada. Isso pode ter ocorrido antes
                                        da implementação do vínculo.
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                )}

                <div className="grid gap-4 md:grid-cols-2">
                    {/* Informações do Documento */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <FileText className="h-5 w-5" />
                                Informações do Documento
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Tipo Documental
                                </p>
                                <p className="font-medium">
                                    {documento.tipo_documental}
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Data de Emissão Original
                                </p>
                                <p className="font-medium">
                                    {formatarData(
                                        documento.data_emissao_original_papel,
                                    )}
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Localização Física Original
                                </p>
                                <p className="font-medium">
                                    {documento.localizacao_fisica_original ||
                                        '-'}
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Destinação Final
                                </p>
                                <Badge
                                    variant={
                                        documento.destinacao_final ===
                                        'GUARDA_PERMANENTE'
                                            ? 'default'
                                            : 'secondary'
                                    }
                                >
                                    {documento.destinacao_final ===
                                    'GUARDA_PERMANENTE'
                                        ? '🛡️ Guarda Permanente'
                                        : '📦 Guarda Temporária'}
                                </Badge>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Dados da Digitalização */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Calendar className="h-5 w-5" />
                                Dados da Digitalização
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Data/Hora
                                </p>
                                <p className="font-medium">
                                    {formatarData(
                                        documento.data_hora_digitalizacao,
                                    )}
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Operador Responsável
                                </p>
                                <p className="font-medium">
                                    {documento.operador_responsavel_nome}
                                </p>
                                <p className="text-muted-foreground text-sm">
                                    {documento.operador_responsavel_cpf}
                                </p>
                            </div>
                            <Separator />
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Equipamento Scanner
                                </p>
                                <p className="font-medium">
                                    {documento.equipamento_scanner || '-'}
                                </p>
                            </div>
                            <Separator />
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Resolução
                                    </p>
                                    <p className="font-medium">
                                        {documento.resolucao_dpi} DPI
                                    </p>
                                </div>
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Formato
                                    </p>
                                    <p className="font-medium">
                                        {documento.formato_arquivo}
                                    </p>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Hash de Integridade */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5" />
                            Integridade do Arquivo
                        </CardTitle>
                        <CardDescription>
                            Hash SHA-256 calculado no momento da digitalização
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div>
                            <p className="text-muted-foreground mb-2 text-sm">
                                Hash SHA-256
                            </p>
                            <code className="bg-muted block rounded-md p-3 text-xs break-all">
                                {documento.hash_sha256}
                            </code>
                        </div>
                        <Separator />
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Tamanho do Arquivo
                                </p>
                                <p className="flex items-center gap-2 font-medium">
                                    <HardDrive className="h-4 w-4" />
                                    {formatarTamanho(documento.tamanho_arquivo)}
                                </p>
                            </div>
                            <div>
                                <p className="text-muted-foreground text-sm">
                                    Caminho no Storage
                                </p>
                                <p className="text-xs font-medium break-all">
                                    {documento.caminho_arquivo}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
