import { Head, router, usePage } from '@inertiajs/react';
import { ShieldCheck, UserCog, Users } from 'lucide-react';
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

const breadcrumbs: BreadcrumbItem[] = [
    {
        title: 'Usuários',
        href: '/usuarios',
    },
];

interface Usuario {
    id: number;
    name: string;
    email: string;
    criado_em: string | null;
    perfil: string | null;
}

interface Props {
    usuarios: Usuario[];
    perfis: string[];
}

function LinhaUsuario({
    usuario,
    perfis,
    ehVoce,
}: {
    usuario: Usuario;
    perfis: string[];
    ehVoce: boolean;
}) {
    const [perfil, setPerfil] = useState(usuario.perfil ?? '');
    const [salvando, setSalvando] = useState(false);
    const alterou = perfil !== (usuario.perfil ?? '');

    const salvar = () => {
        if (!perfil || !alterou) {
            return;
        }

        setSalvando(true);
        router.patch(
            `/usuarios/${usuario.id}/perfil`,
            { perfil },
            {
                preserveScroll: true,
                onFinish: () => setSalvando(false),
            },
        );
    };

    return (
        <TableRow>
            <TableCell>
                <div className="font-medium">{usuario.name}</div>
                <div className="text-muted-foreground text-xs">
                    {usuario.email}
                </div>
            </TableCell>
            <TableCell>
                {usuario.perfil ? (
                    <Badge variant="secondary">{usuario.perfil}</Badge>
                ) : (
                    <Badge variant="outline">Sem perfil</Badge>
                )}
            </TableCell>
            <TableCell>
                <Select
                    value={perfil || undefined}
                    onValueChange={setPerfil}
                    disabled={ehVoce || salvando}
                >
                    <SelectTrigger className="w-[230px]">
                        <SelectValue placeholder="Escolha um perfil" />
                    </SelectTrigger>
                    <SelectContent>
                        {perfis.map((nome) => (
                            <SelectItem key={nome} value={nome}>
                                {nome}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            </TableCell>
            <TableCell className="text-right">
                <Button
                    size="sm"
                    onClick={salvar}
                    disabled={ehVoce || salvando || !alterou}
                >
                    {salvando ? 'Salvando...' : 'Salvar'}
                </Button>
            </TableCell>
        </TableRow>
    );
}

export default function Index({ usuarios, perfis }: Props) {
    const { auth } = usePage().props as {
        auth?: { user?: { id: number } };
    };
    const usuarioAtual = auth?.user?.id;

    const semPerfil = usuarios.filter((u) => !u.perfil).length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Usuários e Perfis" />

            <div className="flex h-full flex-1 flex-col gap-4 p-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        👥 Usuários e Perfis
                    </h1>
                    <p className="text-muted-foreground">
                        Defina o perfil de acesso de cada usuário. Cada usuário
                        tem um perfil.
                    </p>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Usuários
                            </CardTitle>
                            <Users className="text-muted-foreground h-4 w-4" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {usuarios.length}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Contas cadastradas
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Perfis disponíveis
                            </CardTitle>
                            <ShieldCheck className="h-4 w-4 text-blue-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {perfis.length}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Conforme a EDS
                            </p>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium">
                                Sem perfil
                            </CardTitle>
                            <UserCog className="h-4 w-4 text-amber-600" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold">
                                {semPerfil}
                            </div>
                            <p className="text-muted-foreground text-xs">
                                Precisam de atribuição
                            </p>
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle>Contas de acesso</CardTitle>
                        <CardDescription>
                            Você não pode alterar o seu próprio perfil, para
                            evitar perder o acesso administrativo.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Usuário</TableHead>
                                    <TableHead>Perfil atual</TableHead>
                                    <TableHead>Novo perfil</TableHead>
                                    <TableHead className="text-right">
                                        Ação
                                    </TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {usuarios.map((usuario) => (
                                    <LinhaUsuario
                                        key={usuario.id}
                                        usuario={usuario}
                                        perfis={perfis}
                                        ehVoce={usuario.id === usuarioAtual}
                                    />
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </AppLayout>
    );
}
