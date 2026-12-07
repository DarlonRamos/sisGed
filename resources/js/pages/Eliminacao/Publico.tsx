import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, FileWarning, Gavel } from 'lucide-react';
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
import { Textarea } from '@/components/ui/textarea';

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    descricao: string | null;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    status: string;
}

interface Documento {
    id: number;
    titulo: string;
    tipo_documental: string;
}

interface Props {
    edital: Edital;
    documentos: Documento[];
    aberto_para_impugnacao: boolean;
}

export default function Publico({
    edital,
    documentos,
    aberto_para_impugnacao,
}: Props) {
    const { data, setData, post, processing, errors, reset } = useForm<{
        nome: string;
        email: string;
        cpf: string;
        documento_digitalizado_id: string;
        justificativa: string;
    }>({
        nome: '',
        email: '',
        cpf: '',
        documento_digitalizado_id: '',
        justificativa: '',
    });

    const enviar = (evento: React.FormEvent) => {
        evento.preventDefault();
        post(`/editais/${edital.id}/impugnar`, {
            preserveScroll: true,
            onSuccess: () => reset(),
        });
    };

    return (
        <LaiLayout>
            <Head title={`Edital ${edital.numero}`} />

            <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
                <div>
                    <Link
                        href="/editais"
                        className="text-muted-foreground inline-flex items-center text-sm hover:underline"
                    >
                        <ArrowLeft className="mr-2 h-4 w-4" />
                        Todos os editais
                    </Link>
                    <div className="mt-3 flex flex-wrap items-start justify-between gap-2">
                        <h1 className="text-3xl font-bold tracking-tight">
                            {edital.numero}
                        </h1>
                        <Badge variant="secondary">{edital.status}</Badge>
                    </div>
                    <p className="text-muted-foreground mt-1">
                        {edital.titulo}
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Dados do edital</CardTitle>
                    </CardHeader>
                    <CardContent className="grid gap-2 text-sm sm:grid-cols-3">
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Emissão
                            </span>
                            {edital.data_emissao ?? '—'}
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Limite para impugnação
                            </span>
                            {edital.data_limite_impugnacao ?? '—'}
                        </div>
                        <div>
                            <span className="text-muted-foreground block text-xs">
                                Documentos
                            </span>
                            {documentos.length}
                        </div>
                        {edital.descricao && (
                            <div className="sm:col-span-3">
                                <span className="text-muted-foreground block text-xs">
                                    Observações
                                </span>
                                <span className="whitespace-pre-line">
                                    {edital.descricao}
                                </span>
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Documentos incluídos</CardTitle>
                        <CardDescription>
                            A eliminação atinge apenas o papel original; a cópia
                            digital permanece preservada.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ul className="divide-y">
                            {documentos.map((documento) => (
                                <li
                                    key={documento.id}
                                    className="flex items-center justify-between gap-3 py-2 text-sm"
                                >
                                    <span>{documento.titulo}</span>
                                    <span className="text-muted-foreground text-xs">
                                        {documento.tipo_documental}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>

                {aberto_para_impugnacao ? (
                    <Card>
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Gavel className="h-5 w-5" />
                                Apresentar impugnação
                            </CardTitle>
                            <CardDescription>
                                Prazo aberto até {edital.data_limite_impugnacao}
                                . A impugnação será julgada pela Comissão
                                Permanente de Avaliação de Documentos (CPAD).
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={enviar}
                                className="grid gap-3 sm:grid-cols-2"
                            >
                                <div className="space-y-2">
                                    <Label htmlFor="nome">Nome</Label>
                                    <Input
                                        id="nome"
                                        value={data.nome}
                                        onChange={(evento) =>
                                            setData('nome', evento.target.value)
                                        }
                                    />
                                    {errors.nome && (
                                        <p className="text-sm text-red-600">
                                            {errors.nome}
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
                                            setData(
                                                'email',
                                                evento.target.value,
                                            )
                                        }
                                    />
                                    {errors.email && (
                                        <p className="text-sm text-red-600">
                                            {errors.email}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="cpf">CPF (opcional)</Label>
                                    <Input
                                        id="cpf"
                                        value={data.cpf}
                                        onChange={(evento) =>
                                            setData('cpf', evento.target.value)
                                        }
                                    />
                                    {errors.cpf && (
                                        <p className="text-sm text-red-600">
                                            {errors.cpf}
                                        </p>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <Label>
                                        Documento questionado (opcional)
                                    </Label>
                                    <Select
                                        value={
                                            data.documento_digitalizado_id ||
                                            'todos'
                                        }
                                        onValueChange={(valor) =>
                                            setData(
                                                'documento_digitalizado_id',
                                                valor === 'todos' ? '' : valor,
                                            )
                                        }
                                    >
                                        <SelectTrigger>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="todos">
                                                Todo o edital
                                            </SelectItem>
                                            {documentos.map((documento) => (
                                                <SelectItem
                                                    key={documento.id}
                                                    value={String(documento.id)}
                                                >
                                                    {documento.titulo}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2 sm:col-span-2">
                                    <Label htmlFor="justificativa">
                                        Justificativa
                                    </Label>
                                    <Textarea
                                        id="justificativa"
                                        rows={5}
                                        value={data.justificativa}
                                        onChange={(evento) =>
                                            setData(
                                                'justificativa',
                                                evento.target.value,
                                            )
                                        }
                                    />
                                    {errors.justificativa && (
                                        <p className="text-sm text-red-600">
                                            {errors.justificativa}
                                        </p>
                                    )}
                                </div>
                                <div className="sm:col-span-2">
                                    <Button type="submit" disabled={processing}>
                                        {processing
                                            ? 'Enviando...'
                                            : 'Enviar impugnação'}
                                    </Button>
                                </div>
                            </form>
                        </CardContent>
                    </Card>
                ) : (
                    <Card>
                        <CardContent className="text-muted-foreground flex items-center gap-2 py-6 text-sm">
                            <FileWarning className="h-5 w-5" />
                            O prazo de impugnação deste edital não está aberto.
                        </CardContent>
                    </Card>
                )}
            </div>
        </LaiLayout>
    );
}
