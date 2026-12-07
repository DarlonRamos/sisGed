import { Head, Link, useForm } from '@inertiajs/react';
import { FileSearch, Search } from 'lucide-react';
import LaiLayout from '@/layouts/lai-layout';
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

export default function Index() {
    const { data, setData, post, processing, errors } = useForm<{
        nome_solicitante: string;
        email: string;
        cpf: string;
        telefone: string;
        tipo_pessoa: string;
        assunto: string;
        descricao: string;
    }>({
        nome_solicitante: '',
        email: '',
        cpf: '',
        telefone: '',
        tipo_pessoa: 'FISICA',
        assunto: '',
        descricao: '',
    });

    const enviar = (evento: React.FormEvent) => {
        evento.preventDefault();
        post('/esic');
    };

    return (
        <LaiLayout>
            <Head title="e-SIC - Pedido de acesso à informação" />

            <div className="mx-auto max-w-4xl space-y-6 px-4 py-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        e-SIC — Pedido de acesso à informação
                    </h1>
                    <p className="text-muted-foreground mt-2 max-w-3xl">
                        Formule seu pedido com base na Lei de Acesso à
                        Informação (Lei nº 12.527/2011). O prazo de resposta é
                        de 20 dias, prorrogável por mais 10.
                    </p>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <FileSearch className="h-5 w-5" />
                            Novo pedido
                        </CardTitle>
                        <CardDescription>
                            Pedidos com dados pessoais ou informações restritas
                            são tratados com sigilo (LGPD).
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={enviar}
                            className="grid gap-4 sm:grid-cols-2"
                        >
                            <div className="space-y-2">
                                <Label htmlFor="nome">
                                    Nome do solicitante
                                </Label>
                                <Input
                                    id="nome"
                                    value={data.nome_solicitante}
                                    onChange={(evento) =>
                                        setData(
                                            'nome_solicitante',
                                            evento.target.value,
                                        )
                                    }
                                />
                                {errors.nome_solicitante && (
                                    <p className="text-sm text-red-600">
                                        {errors.nome_solicitante}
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
                                <Label htmlFor="telefone">
                                    Telefone (opcional)
                                </Label>
                                <Input
                                    id="telefone"
                                    value={data.telefone}
                                    onChange={(evento) =>
                                        setData('telefone', evento.target.value)
                                    }
                                />
                                {errors.telefone && (
                                    <p className="text-sm text-red-600">
                                        {errors.telefone}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Label>Tipo de pessoa</Label>
                                <Select
                                    value={data.tipo_pessoa}
                                    onValueChange={(valor) =>
                                        setData('tipo_pessoa', valor)
                                    }
                                >
                                    <SelectTrigger>
                                        <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="FISICA">
                                            Pessoa física
                                        </SelectItem>
                                        <SelectItem value="JURIDICA">
                                            Pessoa jurídica
                                        </SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="assunto">Assunto</Label>
                                <Input
                                    id="assunto"
                                    value={data.assunto}
                                    onChange={(evento) =>
                                        setData('assunto', evento.target.value)
                                    }
                                />
                                {errors.assunto && (
                                    <p className="text-sm text-red-600">
                                        {errors.assunto}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-2 sm:col-span-2">
                                <Label htmlFor="descricao">
                                    Descrição do pedido
                                </Label>
                                <Textarea
                                    id="descricao"
                                    rows={6}
                                    value={data.descricao}
                                    onChange={(evento) =>
                                        setData(
                                            'descricao',
                                            evento.target.value,
                                        )
                                    }
                                    placeholder="Descreva com clareza a informação desejada."
                                />
                                {errors.descricao && (
                                    <p className="text-sm text-red-600">
                                        {errors.descricao}
                                    </p>
                                )}
                            </div>

                            <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
                                <Button type="submit" disabled={processing}>
                                    {processing
                                        ? 'Enviando...'
                                        : 'Registrar pedido'}
                                </Button>
                                <Button variant="outline" asChild>
                                    <Link href="/esic/acompanhar">
                                        <Search className="mr-2 h-4 w-4" />
                                        Acompanhar pedido
                                    </Link>
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </LaiLayout>
    );
}
