import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, FileCheck2 } from 'lucide-react';
import AppLayout from '@/layouts/app-layout';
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
import { Textarea } from '@/components/ui/textarea';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Eliminação de Papel', href: '/eliminacao' },
    { title: 'Novo edital', href: '/eliminacao/create' },
];

interface Documento {
    id: number;
    titulo: string;
    tipo_documental: string;
    data_emissao_original_papel: string | null;
    data_limite_guarda: string;
    hash_sha256: string;
}

interface Props {
    documentos: Documento[];
    prazo_padrao: number;
}

export default function Create({ documentos, prazo_padrao }: Props) {
    const { data, setData, post, processing, errors } = useForm<{
        documento_ids: number[];
        prazo_impugnacao_dias: number;
        descricao: string;
    }>({
        documento_ids: [],
        prazo_impugnacao_dias: prazo_padrao,
        descricao: '',
    });

    const alternar = (id: number) => {
        setData(
            'documento_ids',
            data.documento_ids.includes(id)
                ? data.documento_ids.filter((item) => item !== id)
                : [...data.documento_ids, id],
        );
    };

    const enviar = (evento: React.FormEvent) => {
        evento.preventDefault();
        post('/eliminacao');
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Novo edital de eliminação" />

            <form
                onSubmit={enviar}
                className="flex h-full flex-1 flex-col gap-4 p-4"
            >
                <div>
                    <Button variant="ghost" size="sm" asChild>
                        <Link href="/eliminacao">
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Voltar
                        </Link>
                    </Button>
                    <h1 className="mt-2 text-3xl font-bold tracking-tight">
                        📝 Novo edital de eliminação
                    </h1>
                    <p className="text-muted-foreground">
                        Selecione documentos de guarda temporária cujo prazo já
                        venceu. Documentos de guarda permanente nunca aparecem
                        aqui.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Documentos elegíveis</CardTitle>
                        <CardDescription>
                            {documentos.length === 0
                                ? 'Nenhum documento com prazo de guarda vencido no momento.'
                                : `${documentos.length} documento(s) podem ser incluídos.`}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        {documentos.length === 0 && (
                            <p className="text-muted-foreground text-sm">
                                Quando o prazo de guarda de um documento de
                                guarda temporária vencer, ele aparecerá nesta
                                lista.
                            </p>
                        )}

                        {documentos.map((documento) => {
                            const marcado = data.documento_ids.includes(
                                documento.id,
                            );

                            return (
                                <label
                                    key={documento.id}
                                    className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
                                        marcado
                                            ? 'border-primary bg-primary/5'
                                            : 'hover:bg-muted/50'
                                    }`}
                                >
                                    <input
                                        type="checkbox"
                                        className="mt-1 h-4 w-4"
                                        checked={marcado}
                                        onChange={() => alternar(documento.id)}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="font-medium">
                                            {documento.titulo}
                                        </div>
                                        <div className="text-muted-foreground text-xs">
                                            {documento.tipo_documental} ·
                                            emissão{' '}
                                            {documento.data_emissao_original_papel ??
                                                'não informada'}{' '}
                                            · prazo de guarda até{' '}
                                            {documento.data_limite_guarda}
                                        </div>
                                        <div className="text-muted-foreground mt-1 truncate font-mono text-[11px]">
                                            SHA-256: {documento.hash_sha256}
                                        </div>
                                    </div>
                                    <FileCheck2 className="mt-1 h-4 w-4 text-emerald-600" />
                                </label>
                            );
                        })}

                        {errors.documento_ids && (
                            <p className="text-sm text-red-600">
                                {errors.documento_ids}
                            </p>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>Dados do edital</CardTitle>
                        <CardDescription>
                            O prazo de impugnação é de no mínimo 30 dias
                            (Resolução CONARQ 40/2014).
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                            <Label htmlFor="prazo">
                                Prazo de impugnação (dias)
                            </Label>
                            <Input
                                id="prazo"
                                type="number"
                                min={30}
                                max={60}
                                value={data.prazo_impugnacao_dias}
                                onChange={(evento) =>
                                    setData(
                                        'prazo_impugnacao_dias',
                                        Number(evento.target.value),
                                    )
                                }
                            />
                            {errors.prazo_impugnacao_dias && (
                                <p className="text-sm text-red-600">
                                    {errors.prazo_impugnacao_dias}
                                </p>
                            )}
                        </div>

                        <div className="space-y-2 md:col-span-2">
                            <Label htmlFor="descricao">
                                Descrição / observações (opcional)
                            </Label>
                            <Textarea
                                id="descricao"
                                rows={4}
                                value={data.descricao}
                                onChange={(evento) =>
                                    setData('descricao', evento.target.value)
                                }
                                placeholder="Ex.: lote de processos administrativos de 2015."
                            />
                            {errors.descricao && (
                                <p className="text-sm text-red-600">
                                    {errors.descricao}
                                </p>
                            )}
                        </div>
                    </CardContent>
                </Card>

                <div className="flex justify-end gap-2">
                    <Button variant="outline" asChild>
                        <Link href="/eliminacao">Cancelar</Link>
                    </Button>
                    <Button
                        type="submit"
                        disabled={processing || data.documento_ids.length === 0}
                    >
                        {processing ? 'Criando...' : 'Criar edital em rascunho'}
                    </Button>
                </div>
            </form>
        </AppLayout>
    );
}
