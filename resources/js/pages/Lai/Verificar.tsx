import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Calendar,
    CheckCircle2,
    Download,
    FileText,
    Globe,
    Search,
    ShieldCheck,
    Upload,
    XCircle,
} from 'lucide-react';
import { FormEvent, useRef, useState } from 'react';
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
import { Separator } from '@/components/ui/separator';

interface Documento {
    id: number;
    titulo: string;
    assunto: string | null;
    tipo_documental: string;
    data_hora_digitalizacao: string;
    destinacao_final: string;
    status: string;
    formato_arquivo: string;
    tamanho_arquivo: number;
    hash_sha256: string;
    publicado_em: string | null;
}

interface Resultado {
    confere: boolean;
    hash_calculado: string;
    nome_arquivo: string;
    tamanho_arquivo: number;
}

interface Props {
    hash: string;
    encontrado: boolean;
    documento: Documento | null;
    resultado: Resultado | null;
}

export default function Verificar({
    hash,
    encontrado,
    documento,
    resultado,
}: Props) {
    const fileInput = useRef<HTMLInputElement>(null);
    const [arquivoNome, setArquivoNome] = useState<string | null>(null);

    const { data, setData, post, processing, errors } = useForm<{
        arquivo: File | null;
    }>({ arquivo: null });

    const enviar = (event: FormEvent) => {
        event.preventDefault();
        post(`/lai/verificar/${hash}`, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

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

    return (
        <LaiLayout>
            <Head title="Verificação de Autenticidade" />

            <div className="mx-auto max-w-3xl px-4 py-8">
                <Link
                    href="/lai"
                    className="text-muted-foreground hover:text-foreground mb-6 inline-flex items-center gap-1 text-sm"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Voltar ao Portal da Transparência
                </Link>

                <div className="mb-6 text-center">
                    <Badge variant="outline" className="mb-3">
                        <ShieldCheck className="mr-1 h-3 w-3" />
                        Verificação de autenticidade
                    </Badge>
                    <h1 className="text-2xl font-bold tracking-tight">
                        Confira se o arquivo é o original
                    </h1>
                    <p className="text-muted-foreground mx-auto mt-2 max-w-xl text-sm">
                        Envie o PDF que você baixou. O Portal calcula o hash
                        SHA-256 do arquivo e compara com o hash registrado.
                    </p>
                </div>

                {/* Resultado da verificação */}
                {resultado &&
                    (resultado.confere ? (
                        <Card className="mb-6 border-green-300 bg-green-50 dark:border-green-900 dark:bg-green-950/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-green-800 dark:text-green-300">
                                    <CheckCircle2 className="h-5 w-5" />
                                    Documento íntegro — hash confere
                                </CardTitle>
                                <CardDescription className="text-green-700 dark:text-green-400">
                                    O arquivo{' '}
                                    <strong>{resultado.nome_arquivo}</strong> é
                                    idêntico ao documento original registrado
                                    neste Portal.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <p className="text-xs font-semibold uppercase">
                                    Hash calculado
                                </p>
                                <p className="bg-background/60 rounded-md p-2 font-mono text-xs break-all">
                                    {resultado.hash_calculado}
                                </p>
                            </CardContent>
                        </Card>
                    ) : (
                        <Card className="mb-6 border-red-300 bg-red-50 dark:border-red-900 dark:bg-red-950/30">
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2 text-red-800 dark:text-red-300">
                                    <XCircle className="h-5 w-5" />
                                    Hash não confere
                                </CardTitle>
                                <CardDescription className="text-red-700 dark:text-red-400">
                                    O arquivo{' '}
                                    <strong>
                                        {resultado.nome_arquivo}
                                    </strong>{' '}
                                    não corresponde ao documento original. Ele
                                    pode ter sido alterado ou ser outro
                                    documento.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-2">
                                <p className="text-xs font-semibold uppercase">
                                    Hash calculado
                                </p>
                                <p className="bg-background/60 rounded-md p-2 font-mono text-xs break-all">
                                    {resultado.hash_calculado}
                                </p>
                                <p className="text-xs font-semibold uppercase">
                                    Hash esperado
                                </p>
                                <p className="bg-background/60 rounded-md p-2 font-mono text-xs break-all">
                                    {hash}
                                </p>
                            </CardContent>
                        </Card>
                    ))}

                {/* Documento localizado */}
                {encontrado && documento ? (
                    <Card className="mb-6">
                        <CardHeader>
                            <div className="mb-2 flex items-start justify-between gap-2">
                                <Badge variant="outline">
                                    <Globe className="mr-1 h-3 w-3" />
                                    {documento.tipo_documental}
                                </Badge>
                                <Badge className="bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                                    Documento público
                                </Badge>
                            </div>
                            <CardTitle>{documento.titulo}</CardTitle>
                            <CardDescription>
                                {documento.assunto || 'Sem assunto informado'}
                            </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="text-muted-foreground grid gap-2 text-sm sm:grid-cols-2">
                                <span className="flex items-center gap-2">
                                    <Calendar className="h-4 w-4" />
                                    Digitalizado em{' '}
                                    {formatarData(
                                        documento.data_hora_digitalizacao,
                                    )}
                                </span>
                                <span className="flex items-center gap-2">
                                    <FileText className="h-4 w-4" />
                                    {documento.formato_arquivo} ·{' '}
                                    {formatarTamanho(documento.tamanho_arquivo)}
                                </span>
                            </div>

                            <div>
                                <p className="text-muted-foreground mb-1 text-xs uppercase">
                                    Hash SHA-256 registrado
                                </p>
                                <p className="bg-muted rounded-md p-2 font-mono text-xs break-all">
                                    {documento.hash_sha256}
                                </p>
                            </div>

                            <Separator />

                            <a href={`/lai/${documento.id}/download`}>
                                <Button variant="outline" className="w-full">
                                    <Download className="mr-2 h-4 w-4" />
                                    Baixar novamente a cópia autenticada
                                </Button>
                            </a>
                        </CardContent>
                    </Card>
                ) : (
                    <Card className="mb-6 border-yellow-300 bg-yellow-50 dark:border-yellow-900 dark:bg-yellow-950/30">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-yellow-800 dark:text-yellow-300">
                                <AlertTriangle className="h-5 w-5" />
                                Hash não localizado no Portal
                            </CardTitle>
                            <CardDescription className="text-yellow-700 dark:text-yellow-400">
                                Não existe documento público com este hash.
                                Ainda assim, você pode conferir se o arquivo
                                corresponde ao hash informado na URL.
                            </CardDescription>
                        </CardHeader>
                    </Card>
                )}

                {/* Formulário de envio */}
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Search className="h-5 w-5" />
                            Enviar o PDF para conferência
                        </CardTitle>
                        <CardDescription>
                            O arquivo é processado e descartado: não fica
                            armazenado no Portal.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={enviar} className="space-y-4">
                            <input
                                ref={fileInput}
                                type="file"
                                accept="application/pdf,.pdf"
                                className="hidden"
                                onChange={(event) => {
                                    const arquivo =
                                        event.target.files?.[0] ?? null;
                                    setData('arquivo', arquivo);
                                    setArquivoNome(arquivo?.name ?? null);
                                }}
                            />

                            <button
                                type="button"
                                onClick={() => fileInput.current?.click()}
                                className="hover:bg-accent flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-8 text-center transition-colors"
                            >
                                <Upload className="text-muted-foreground h-8 w-8" />
                                {arquivoNome ? (
                                    <>
                                        <span className="text-sm font-medium">
                                            {arquivoNome}
                                        </span>
                                        <span className="text-muted-foreground text-xs">
                                            Clique para trocar o arquivo
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span className="text-sm font-medium">
                                            Selecione o PDF
                                        </span>
                                        <span className="text-muted-foreground text-xs">
                                            Máximo de 50 MB
                                        </span>
                                    </>
                                )}
                            </button>

                            {errors.arquivo && (
                                <p className="text-sm text-red-600">
                                    {errors.arquivo}
                                </p>
                            )}

                            <Button
                                type="submit"
                                className="w-full"
                                disabled={processing || !data.arquivo}
                            >
                                <ShieldCheck className="mr-2 h-4 w-4" />
                                {processing
                                    ? 'Verificando...'
                                    : 'Verificar integridade'}
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                <p className="text-muted-foreground mt-6 text-center text-xs">
                    A conferência é feita pelo hash SHA-256, o mesmo algoritmo
                    usado no espelho de metadados exigido pelo Decreto nº
                    10.278/2020.
                </p>
            </div>
        </LaiLayout>
    );
}
