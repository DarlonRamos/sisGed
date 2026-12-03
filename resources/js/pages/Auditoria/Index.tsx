import { Head, Link, router } from '@inertiajs/react';
import {
    Activity,
    Calendar,
    Download,
    Eye,
    FilePlus2,
    FileSearch,
    History,
    Search,
    ShieldCheck,
    User as UserIcon,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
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
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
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
import type { BreadcrumbItem } from '@/types';

interface Registro {
    id: number;
    acao: string;
    detalhes: Record<string, unknown> | null;
    ip_origem: string | null;
    user_agent: string | null;
    created_at: string;
    documento: { id: number; titulo: string } | null;
    usuario: { id: number; name: string; email: string } | null;
}

interface Usuario {
    id: number;
    name: string;
}

interface Filtros {
    busca?: string;
    acao?: string;
    usuario_id?: string;
    data_inicio?: string;
    data_fim?: string;
    ordem?: string;
}

interface Props {
    registros: {
        data: Registro[];
        current_page: number;
        last_page: number;
        per_page: number;
        total: number;
        links: Array<{ url: string | null; label: string; active: boolean }>;
    };
    acoes: Record<string, number>;
    usuarios: Usuario[];
    totalGeral: number;
    filtros: Filtros;
}

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Auditoria',
        href: '/auditoria',
    },
];

const acoesDisponiveis = [
    'CRIOU',
    'VISUALIZOU',
    'BAIXOU',
    'VERIFICOU',
    'ASSINOU',
    'REVOGOU',
    'ELIMINOU',
];

const acaoColors: Record<string, string> = {
    CRIOU: 'bg-blue-100 text-blue-800',
    VISUALIZOU: 'bg-purple-100 text-purple-800',
    BAIXOU: 'bg-green-100 text-green-800',
    VERIFICOU: 'bg-amber-100 text-amber-800',
    ASSINOU: 'bg-emerald-100 text-emerald-800',
    REVOGOU: 'bg-gray-100 text-gray-700',
    ELIMINOU: 'bg-red-100 text-red-800',
};

export default function Index({
    registros,
    acoes,
    usuarios,
    totalGeral,
    filtros,
}: Props) {
    const [busca, setBusca] = useState(filtros.busca || '');
    const [acao, setAcao] = useState(filtros.acao || 'todas');
    const [usuarioId, setUsuarioId] = useState(filtros.usuario_id || 'todos');
    const [dataInicio, setDataInicio] = useState(filtros.data_inicio || '');
    const [dataFim, setDataFim] = useState(filtros.data_fim || '');
    const [ordem, setOrdem] = useState(filtros.ordem || 'desc');
    const [mostrarFiltros, setMostrarFiltros] = useState(false);
    const [detalhe, setDetalhe] = useState<Registro | null>(null);

    const aplicarFiltros = useCallback(
        (overrides = {}) => {
            const params = {
                busca: busca || undefined,
                acao: acao !== 'todas' ? acao : undefined,
                usuario_id: usuarioId !== 'todos' ? usuarioId : undefined,
                data_inicio: dataInicio || undefined,
                data_fim: dataFim || undefined,
                ordem,
                ...overrides,
            };

            router.get('/auditoria', params, {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [busca, acao, usuarioId, dataInicio, dataFim, ordem],
    );

    // Debounce da busca (500ms)
    useEffect(() => {
        const timer = setTimeout(() => {
            if (busca !== filtros.busca) {
                aplicarFiltros({ busca: busca || undefined });
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [busca]);

    const limparFiltros = () => {
        setBusca('');
        setAcao('todas');
        setUsuarioId('todos');
        setDataInicio('');
        setDataFim('');
        setOrdem('desc');
        router.get('/auditoria', {}, { preserveState: false, replace: true });
    };

    const filtrosAtivos = [
        busca,
        acao !== 'todas' ? acao : '',
        usuarioId !== 'todos' ? usuarioId : '',
        dataInicio,
        dataFim,
    ].filter(Boolean).length;

    const formatarData = (data: string) => {
        return new Date(data).toLocaleDateString('pt-BR', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit',
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Auditoria" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        🛡️ Trilha de Auditoria
                    </h1>
                    <p className="text-muted-foreground">
                        Histórico imutável de ações realizadas sobre os
                        documentos
                    </p>
                </div>

                {/* Cards de Estatísticas */}
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Total de Registros
                            </CardTitle>
                            <Activity className="text-muted-foreground h-4 w-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {totalGeral}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Eventos registrados
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Criações
                            </CardTitle>
                            <FilePlus2 className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-blue-600">
                                {acoes.CRIOU || 0}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Documentos digitalizados
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Visualizações
                            </CardTitle>
                            <Eye className="h-4 w-4 text-purple-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-purple-600">
                                {acoes.VISUALIZOU || 0}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Acessos aos documentos
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Downloads
                            </CardTitle>
                            <Download className="h-4 w-4 text-green-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-green-600">
                                {acoes.BAIXOU || 0}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Arquivos baixados
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Filtros */}
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle className="text-base">
                                    Filtros
                                </CardTitle>
                                <CardDescription>
                                    {filtrosAtivos > 0
                                        ? `${filtrosAtivos} filtro(s) ativo(s)`
                                        : 'Nenhum filtro aplicado'}
                                </CardDescription>
                            </div>
                            <div className="flex gap-2">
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
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                        setMostrarFiltros(!mostrarFiltros)
                                    }
                                >
                                    <Search className="mr-2 h-4 w-4" />
                                    {mostrarFiltros ? 'Ocultar' : 'Mostrar'}
                                </Button>
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        {/* Busca sempre visível */}
                        <div className="relative">
                            <Search className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                            <Input
                                placeholder="Buscar por documento, usuário ou IP..."
                                value={busca}
                                onChange={(e) => setBusca(e.target.value)}
                                className="pl-10"
                            />
                        </div>

                        {/* Filtros avançados */}
                        {mostrarFiltros && (
                            <>
                                <div className="grid gap-4 md:grid-cols-3">
                                    {/* Ação */}
                                    <div className="grid gap-2">
                                        <Label>Ação</Label>
                                        <Select
                                            value={acao}
                                            onValueChange={(value) => {
                                                setAcao(value);
                                                aplicarFiltros({
                                                    acao:
                                                        value !== 'todas'
                                                            ? value
                                                            : undefined,
                                                });
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="todas">
                                                    Todas
                                                </SelectItem>
                                                {acoesDisponiveis.map(
                                                    (opcao) => (
                                                        <SelectItem
                                                            key={opcao}
                                                            value={opcao}
                                                        >
                                                            {opcao}
                                                        </SelectItem>
                                                    ),
                                                )}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Usuário */}
                                    <div className="grid gap-2">
                                        <Label>Usuário</Label>
                                        <Select
                                            value={usuarioId}
                                            onValueChange={(value) => {
                                                setUsuarioId(value);
                                                aplicarFiltros({
                                                    usuario_id:
                                                        value !== 'todos'
                                                            ? value
                                                            : undefined,
                                                });
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="todos">
                                                    Todos
                                                </SelectItem>
                                                {usuarios.map((usuario) => (
                                                    <SelectItem
                                                        key={usuario.id}
                                                        value={String(
                                                            usuario.id,
                                                        )}
                                                    >
                                                        {usuario.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>

                                    {/* Ordenação */}
                                    <div className="grid gap-2">
                                        <Label>Ordenar por</Label>
                                        <Select
                                            value={ordem}
                                            onValueChange={(value) => {
                                                setOrdem(value);
                                                aplicarFiltros({
                                                    ordem: value,
                                                });
                                            }}
                                        >
                                            <SelectTrigger>
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="desc">
                                                    Mais recentes
                                                </SelectItem>
                                                <SelectItem value="asc">
                                                    Mais antigos
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>

                                {/* Datas */}
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label>Data Inicial</Label>
                                        <div className="relative">
                                            <Calendar className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                            <Input
                                                type="date"
                                                value={dataInicio}
                                                onChange={(e) => {
                                                    setDataInicio(
                                                        e.target.value,
                                                    );
                                                    aplicarFiltros({
                                                        data_inicio:
                                                            e.target.value ||
                                                            undefined,
                                                    });
                                                }}
                                                className="pl-10"
                                            />
                                        </div>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>Data Final</Label>
                                        <div className="relative">
                                            <Calendar className="text-muted-foreground absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2" />
                                            <Input
                                                type="date"
                                                value={dataFim}
                                                onChange={(e) => {
                                                    setDataFim(e.target.value);
                                                    aplicarFiltros({
                                                        data_fim:
                                                            e.target.value ||
                                                            undefined,
                                                    });
                                                }}
                                                className="pl-10"
                                            />
                                        </div>
                                    </div>
                                </div>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Tabela */}
                <Card>
                    <CardContent className="pt-6">
                        {registros.data.length === 0 ? (
                            <div className="flex flex-col items-center justify-center py-12 text-center">
                                <History className="text-muted-foreground mb-4 h-12 w-12" />
                                <h3 className="mb-2 text-lg font-semibold">
                                    {filtrosAtivos > 0
                                        ? 'Nenhum registro encontrado com esses filtros'
                                        : 'Nenhum registro de auditoria'}
                                </h3>
                                <p className="text-muted-foreground mb-4">
                                    {filtrosAtivos > 0
                                        ? 'Tente ajustar ou limpar os filtros'
                                        : 'As ações sobre os documentos aparecerão aqui'}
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
                            </div>
                        ) : (
                            <>
                                <div className="rounded-md border">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead>Data/Hora</TableHead>
                                                <TableHead>Ação</TableHead>
                                                <TableHead>Documento</TableHead>
                                                <TableHead>Usuário</TableHead>
                                                <TableHead>IP</TableHead>
                                                <TableHead className="text-right">
                                                    Detalhes
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {registros.data.map((registro) => (
                                                <TableRow key={registro.id}>
                                                    <TableCell className="whitespace-nowrap">
                                                        {formatarData(
                                                            registro.created_at,
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            className={
                                                                acaoColors[
                                                                    registro
                                                                        .acao
                                                                ] ||
                                                                'bg-gray-100 text-gray-800'
                                                            }
                                                        >
                                                            {registro.acao}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        {registro.documento ? (
                                                            <Link
                                                                href={`/documentos/${registro.documento.id}`}
                                                                className="font-medium hover:underline"
                                                            >
                                                                {
                                                                    registro
                                                                        .documento
                                                                        .titulo
                                                                }
                                                            </Link>
                                                        ) : (
                                                            <span className="text-muted-foreground">
                                                                —
                                                            </span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            <UserIcon className="text-muted-foreground h-4 w-4" />
                                                            <div className="min-w-0">
                                                                <div className="truncate font-medium">
                                                                    {registro
                                                                        .usuario
                                                                        ?.name ||
                                                                        'Sistema'}
                                                                </div>
                                                                {registro
                                                                    .usuario
                                                                    ?.email && (
                                                                    <div className="text-muted-foreground truncate text-xs">
                                                                        {
                                                                            registro
                                                                                .usuario
                                                                                .email
                                                                        }
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-mono text-xs">
                                                        {registro.ip_origem ||
                                                            '—'}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            onClick={() =>
                                                                setDetalhe(
                                                                    registro,
                                                                )
                                                            }
                                                        >
                                                            <FileSearch className="h-4 w-4" />
                                                        </Button>
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                        </TableBody>
                                    </Table>
                                </div>

                                {/* Paginação */}
                                {registros.last_page > 1 && (
                                    <div className="mt-4 flex items-center justify-between">
                                        <div className="text-muted-foreground text-sm">
                                            Mostrando {registros.data.length} de{' '}
                                            {registros.total} registros
                                        </div>
                                        <div className="flex gap-1">
                                            {registros.links.map(
                                                (link, index) => (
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
                                                ),
                                            )}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* Dialog de detalhes */}
            <Dialog
                open={detalhe !== null}
                onOpenChange={(aberto) => {
                    if (!aberto) {
                        setDetalhe(null);
                    }
                }}
            >
                <DialogContent className="sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2">
                            <ShieldCheck className="h-5 w-5" />
                            Detalhes do registro
                        </DialogTitle>
                        <DialogDescription>
                            {detalhe
                                ? `${detalhe.acao} em ${formatarData(detalhe.created_at)}`
                                : ''}
                        </DialogDescription>
                    </DialogHeader>

                    {detalhe && (
                        <div className="space-y-4 text-sm">
                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-xs uppercase">
                                    Documento
                                </span>
                                <span className="font-medium">
                                    {detalhe.documento?.titulo || '—'}
                                </span>
                            </div>

                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-xs uppercase">
                                    Usuário
                                </span>
                                <span className="font-medium">
                                    {detalhe.usuario?.name || 'Sistema'}
                                    {detalhe.usuario?.email
                                        ? ` (${detalhe.usuario.email})`
                                        : ''}
                                </span>
                            </div>

                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-xs uppercase">
                                    IP de origem
                                </span>
                                <span className="font-mono">
                                    {detalhe.ip_origem || '—'}
                                </span>
                            </div>

                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-xs uppercase">
                                    Navegador (user agent)
                                </span>
                                <span className="font-mono text-xs break-all">
                                    {detalhe.user_agent || '—'}
                                </span>
                            </div>

                            <div className="grid gap-1">
                                <span className="text-muted-foreground text-xs uppercase">
                                    Detalhes adicionais
                                </span>
                                <pre className="bg-muted max-h-64 overflow-auto rounded-md p-3 text-xs">
                                    {detalhe.detalhes
                                        ? JSON.stringify(
                                              detalhe.detalhes,
                                              null,
                                              2,
                                          )
                                        : 'Sem detalhes adicionais'}
                                </pre>
                            </div>
                        </div>
                    )}
                </DialogContent>
            </Dialog>
        </AppLayout>
    );
}
