import { Head, router, usePage } from '@inertiajs/react';
import { Check, ShieldAlert, ShieldCheck, UserCog, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AdvancedFilters } from '@/components/sis/advanced-filters';
import { DataTable, type Coluna } from '@/components/sis/data-table';
import { EmptyState } from '@/components/sis/empty-state';
import { Page, PageHeader } from '@/components/sis/page';
import { StatCard, StatGrid } from '@/components/sis/stat-card';
import { StatusPill } from '@/components/sis/status-pill';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { useInitials } from '@/hooks/use-initials';
import AppLayout from '@/layouts/app-layout';
import { formatarNumero } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Usuários', href: '/usuarios' },
];

interface Usuario {
    id: number;
    name: string;
    email: string;
    criado_em: string | null;
    perfil: string | null;
}

const SEM_PERFIL = '__sem_perfil';

/** Seletor de perfil com salvar inline e estado de carregamento por linha. */
function SeletorPerfil({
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

    if (ehVoce) {
        return (
            <span className="text-muted-foreground text-xs">
                Você não pode alterar o próprio perfil
            </span>
        );
    }

    return (
        <div className="flex items-center gap-2" data-no-row-click>
            <Select
                value={perfil || undefined}
                onValueChange={setPerfil}
                disabled={salvando}
            >
                <SelectTrigger
                    className="h-9 w-full sm:w-56"
                    aria-label={`Perfil de ${usuario.name}`}
                >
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
            <Button
                size="sm"
                className="h-9"
                variant={alterou ? 'default' : 'outline'}
                disabled={!alterou || !perfil}
                loading={salvando}
                aria-label={`Salvar perfil de ${usuario.name}`}
                onClick={() =>
                    router.patch(
                        `/usuarios/${usuario.id}/perfil`,
                        { perfil },
                        {
                            preserveScroll: true,
                            onStart: () => setSalvando(true),
                            onFinish: () => setSalvando(false),
                        },
                    )
                }
            >
                {!salvando && <Check />}
                <span className="hidden sm:inline">Salvar</span>
            </Button>
        </div>
    );
}

export default function Index({
    usuarios,
    perfis,
}: {
    usuarios: Usuario[];
    perfis: string[];
}) {
    const { auth } = usePage().props as { auth?: { user?: { id: number } } };
    const usuarioAtual = auth?.user?.id;
    const iniciais = useInitials();
    const [busca, setBusca] = useState('');
    const [perfilFiltro, setPerfilFiltro] = useState<string | undefined>();

    const contagem = useMemo(() => {
        const mapa: Record<string, number> = {};

        for (const u of usuarios) {
            const chave = u.perfil ?? SEM_PERFIL;
            mapa[chave] = (mapa[chave] ?? 0) + 1;
        }

        return mapa;
    }, [usuarios]);

    const filtrados = useMemo(() => {
        const termo = busca.trim().toLowerCase();

        return usuarios.filter(
            (u) =>
                (!perfilFiltro || (u.perfil ?? SEM_PERFIL) === perfilFiltro) &&
                (!termo ||
                    `${u.name} ${u.email}`.toLowerCase().includes(termo)),
        );
    }, [usuarios, busca, perfilFiltro]);

    const semPerfil = contagem[SEM_PERFIL] ?? 0;

    const colunas: Coluna<Usuario>[] = [
        {
            key: 'name',
            header: 'Usuário',
            primary: true,
            sortable: true,
            sortValue: (u) => u.name,
            cell: (u) => (
                <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="size-9 rounded-full">
                        <AvatarFallback className="bg-primary/10 text-primary rounded-full text-xs font-semibold">
                            {iniciais(u.name)}
                        </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2 font-semibold">
                            <span className="truncate">{u.name}</span>
                            {u.id === usuarioAtual && (
                                <StatusPill tom="primary" size="sm">
                                    Você
                                </StatusPill>
                            )}
                        </div>
                        <div className="text-muted-foreground truncate text-xs">
                            {u.email}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: 'perfil',
            header: 'Perfil atual',
            sortable: true,
            sortValue: (u) => u.perfil ?? 'zzz',
            cell: (u) =>
                u.perfil ? (
                    <StatusPill tom="info" icone={ShieldCheck}>
                        {u.perfil}
                    </StatusPill>
                ) : (
                    <StatusPill tom="warning" icone={ShieldAlert}>
                        Sem perfil
                    </StatusPill>
                ),
        },
        {
            key: 'criado_em',
            header: 'Cadastro',
            hideOnTablet: true,
            cell: (u) => (
                <span className="text-muted-foreground text-sm tabular-nums">
                    {u.criado_em ?? '—'}
                </span>
            ),
        },
        {
            key: 'alterar',
            header: 'Alterar perfil',
            hideOnMobile: false,
            cell: (u) => (
                <SeletorPerfil
                    usuario={u}
                    perfis={perfis}
                    ehVoce={u.id === usuarioAtual}
                />
            ),
        },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Usuários e perfis" />

            <Page>
                <PageHeader
                    icon={UserCog}
                    title="Usuários e perfis"
                    description="Defina o perfil de acesso de cada pessoa. Cada usuário tem exatamente um perfil."
                />

                <StatGrid className="xl:grid-cols-3">
                    <StatCard
                        label="Contas cadastradas"
                        value={formatarNumero(usuarios.length)}
                        icon={Users}
                        tone="primary"
                    />
                    <StatCard
                        label="Perfis disponíveis"
                        value={formatarNumero(perfis.length)}
                        icon={ShieldCheck}
                        tone="info"
                    />
                    <StatCard
                        label="Aguardando perfil"
                        value={formatarNumero(semPerfil)}
                        icon={ShieldAlert}
                        tone={semPerfil > 0 ? 'warning' : 'success'}
                        hint={
                            semPerfil > 0
                                ? 'Sem acesso ao acervo até receber um perfil'
                                : 'Todos com perfil definido'
                        }
                    />
                </StatGrid>

                <AdvancedFilters
                    search={{
                        value: busca,
                        onChange: setBusca,
                        placeholder: 'Buscar por nome ou e-mail…',
                        label: 'Buscar usuários',
                    }}
                    quick={{
                        label: 'Filtrar por perfil',
                        value: perfilFiltro,
                        onChange: setPerfilFiltro,
                        options: [
                            ...(semPerfil > 0
                                ? [
                                      {
                                          valor: SEM_PERFIL,
                                          rotulo: 'Sem perfil',
                                          tom: 'warning' as const,
                                          total: semPerfil,
                                      },
                                  ]
                                : []),
                            ...perfis.map((p) => ({
                                valor: p,
                                rotulo: p,
                                total: contagem[p] ?? 0,
                            })),
                        ],
                    }}
                    activeCount={(busca ? 1 : 0) + (perfilFiltro ? 1 : 0)}
                    onClear={() => {
                        setBusca('');
                        setPerfilFiltro(undefined);
                    }}
                />

                <DataTable
                    caption="Usuários do sistema"
                    data={filtrados}
                    columns={colunas}
                    getRowId={(u) => u.id}
                    rowClassName={(u) =>
                        !u.perfil ? 'bg-amber-500/[0.04]' : undefined
                    }
                    empty={
                        <EmptyState
                            icon={Users}
                            title="Nenhum usuário encontrado"
                            description="Revise a busca ou o filtro de perfil."
                        />
                    }
                />
            </Page>
        </AppLayout>
    );
}
