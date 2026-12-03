import { Head, Link, router } from '@inertiajs/react';
import {
    Calendar,
    Check,
    Copy,
    Download,
    FileText,
    Filter,
    Globe,
    HardDrive,
    Search,
    ShieldCheck,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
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
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

interface DocumentoPublico {
    id: number;
    titulo: string;
    assunto: string | null;
    tipo_documental: string;
    data_emissao_original_papel: string | null;
    data_hora_digitalizacao: string;
    destinacao_final: string;
    status: string;
    formato_arquivo: string;
    resolucao_dpi: number;
    tamanho_arquivo: number;
    hash_sha256: string;
    publicado_em: string | null;
}

interface Filtros {
    busca?: string;
    tipo_documental?: string;
}

interface Props {
    documentos: {
        data: DocumentoPublico[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    tiposDocumentais: string[];
    filtros: Filtros;
}

export default function Index({
    documentos,
    tiposDocumentais,
    filtros,
}: Props) {
    const [busca, setBusca] = useState(filtros.busca || '');
    const [tipoDocumental, setTipoDocumental] = useState(
        filtros.tipo_documental || 'todos',
    );
    const [hashCopiado, setHashCopiado] = useState<string | null>(null);

    const aplicarFiltros = useCallback(
        (overrides = {}) => {
            const params = {
                busca: busca || undefined,
                tipo_documental:
                    tipoDocumental !== 'todos' ? tipoDocumental : undefined,
                ...overrides,
            };

            router.get('/lai', params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [busca, tipoDocumental],
    );

    // Debounce da busca (400ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            if (busca !== filtros.busca) {
                aplicarFiltros({ busca: busca || undefined });
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [busca]);

    const limparFiltros = () => {
        setBusca('');
        setTipoDocumental('todos');
        router.get('/lai', {}, { preserveState: false, replace: true });
    };

    const filtrosAtivos = [
        busca,
        tipoDocumental !== 'todos' ? tipoDocumental : '',
    ].filter(Boolean).length;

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
        });
    };

    const copiarHash = async (hash: string) => {
        try {
            await navigator.clipboard.writeText(hash);
            setHashCopiado(hash);

            setTimeout(() => setHashCopiado(null), 2000);
        } catch {
            // clipboard indisponível: ignora silenciosamente
        }
    };

    return (
        <LaiLayout>
            <Head title="Consulta Pública de Documentos" />

            <div className="mx-auto max-w-6xl px-4 py-8">
                {/* Hero */}
                <div className="mb-8 text-center">
                    <Badge variant="outline" className="mb-3">
                        <Globe className="mr-1 h-3 w-3" />
                        Lei de Acesso à Informação
                    </Badge>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Consulta Pública de Documentos
                    </h1>
                    <p className="text-muted-foreground mx-auto mt-2 max-w-2xl">
                        Consulte os documentos digitalizados disponíveis para
                        transparência ativa e baixe a cópia autenticada com o
                        espelho de metadados e o hash SHA-256.
                    </p>
                </div>

                {/* Busca e filtros */}
                <Card className="mb-6">
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Buscar documentos
                                </CardTitle>
                                <CardDescription>
                                    {filtrosAtivos > 0
                                        ? `${filtrosAtivos} filtro(s) ativo(s)`
                                        : 'Digite um termo ou selecione um tipo documental'}
                                </CardDescription>
                            </div>
                            {filtrosAtivos > 0 && (
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={limparFiltros}
                                >
                                    <X className="mr-2 h-4 w-4" />
                                    Limpar
                                </Button>
                            )}
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid gap-4 md:grid-cols-[1fr_260px]">
                            <div className="relative">
                                <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                <Input
                                    placeholder="Buscar por título, assunto, tipo ou hash..."
                                    value={busca}
                                    onChange={(e) => setBusca(e.target.value)}
                                    className="pl-10"
                                    aria-label="Buscar documentos"
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="tipo" className="sr-only">
                                    Tipo documental
                                </Label>
                                <Select
                                    value={tipoDocumental}
                                    onValueChange={(value) => {
                                        setTipoDocumental(value);
                                        aplicarFiltros({
                                            tipo_documental:
                                                value !== 'todos'
                                                    ? value
                                                    : undefined,
                                        });
                                    }}
                                >
                                    <SelectTrigger id="tipo">
                                        <Filter className="mr-2 h-4 w-4" />
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="todos">
                                            Todos os tipos
                                        </SelectItem>
                                        {tiposDocumentais.map((tipo) => (
                                            <SelectItem key={tipo} value={tipo}>
                                                {tipo}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Resultados */}
                {documentos.data.length === 0 ? (
                    <Card>
                        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                            <FileText className="text-muted-foreground mb-4 h-12 w-12" />
                            <h2 className="mb-2 text-lg font-semibold">
                                {filtrosAtivos > 0
                                    ? 'Nenhum documento encontrado'
                                    : 'Nenhum documento publicado'}
                            </h2>
                            <p className="text-muted-foreground mb-4 max-w-md">
                                {filtrosAtivos > 0
                                    ? 'Tente outro termo ou remova os filtros.'
                                    : 'Ainda não há documentos disponíveis no Portal da Transparência.'}
                            </p>
                            {filtrosAtivos > 0 && (
                                <Button
                                    variant="outline"
                                    onClick={limparFiltros}
                                >
                                    <X className="mr-2 h-4 w-4" />
                                    Limpar filtros
                                </Button>
                            )}
                        </CardContent>
                    </Card>
                ) : (
                    <>
                        <p className="text-muted-foreground mb-3 text-sm">
                            {documentos.total} documento(s) encontrado(s)
                        </p>

                        <div className="grid gap-4 md:grid-cols-2">
                            {documentos.data.map((documento) => (
                                <Card
                                    key={documento.id}
                                    className="flex flex-col"
                                >
                                    <CardHeader>
                                        <div className="mb-2 flex items-start justify-between gap-2">
                                            <Badge variant="outline">
                                                {documento.tipo_documental}
                                            </Badge>
                                            <Badge className="bg-green-100 text-green-800 dark:bg-green-950 dark:text-green-300">
                                                Público
                                            </Badge>
                                        </div>
                                        <CardTitle className="text-lg">
                                            {documento.titulo}
                                        </CardTitle>
                                        <CardDescription>
                                            {documento.assunto ||
                                                'Sem assunto informado'}
                                        </CardDescription>
                                    </CardHeader>

                                    <CardContent className="flex flex-1 flex-col gap-3">
                                        <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                            <span className="flex items-center gap-1">
                                                <Calendar className="h-4 w-4" />
                                                {formatarData(
                                                    documento.data_hora_digitalizacao,
                                                )}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <HardDrive className="h-4 w-4" />
                                                {formatarTamanho(
                                                    documento.tamanho_arquivo,
                                                )}
                                            </span>
                                            <span className="flex items-center gap-1">
                                                <ShieldCheck className="h-4 w-4" />
                                                {documento.formato_arquivo}
                                            </span>
                                        </div>

                                        <div>
                                            <p className="text-muted-foreground mb-1 text-xs uppercase">
                                                Hash SHA-256
                                            </p>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    copiarHash(
                                                        documento.hash_sha256,
                                                    )
                                                }
                                                className="bg-muted hover:bg-muted/80 flex w-full items-center justify-between gap-2 rounded-md p-2 text-left font-mono text-xs break-all"
                                                title="Clique para copiar o hash completo"
                                            >
                                                <span>
                                                    {documento.hash_sha256}
                                                </span>
                                                {hashCopiado ===
                                                documento.hash_sha256 ? (
                                                    <Check className="h-4 w-4 flex-shrink-0 text-green-600" />
                                                ) : (
                                                    <Copy className="text-muted-foreground h-4 w-4 flex-shrink-0" />
                                                )}
                                            </button>
                                        </div>

                                        <a
                                            href={`/lai/${documento.id}/download`}
                                            className="mt-auto"
                                        >
                                            <Button className="w-full">
                                                <Download className="mr-2 h-4 w-4" />
                                                Baixar cópia autenticada
                                            </Button>
                                        </a>
                                        <p className="text-muted-foreground text-center text-[11px]">
                                            ZIP: PDF + espelho de metadados +
                                            hash SHA-256
                                        </p>

                                        <div className="text-muted-foreground text-xs">
                                            Publicado em{' '}
                                            {formatarData(
                                                documento.publicado_em,
                                            )}
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Paginação */}
                        {documentos.last_page > 1 && (
                            <div className="mt-6 flex items-center justify-center gap-1">
                                {documentos.links.map((link, index) => (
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
                    </>
                )}
            </div>
        </LaiLayout>
    );
}
