import {
    FilePlus2,
    FileSearch,
    FileText,
    Gavel,
    Globe,
    History,
    LayoutDashboard,
    MessageSquare,
    MessagesSquare,
    ShieldCheck,
    Table2,
    Trash2,
    Users,
} from 'lucide-react';
import { dashboard } from '@/routes';
import type { NavGroup, NavItem } from '@/types';

/**
 * Mapa de navegação da área autenticada.
 * Fonte única para a sidebar e para a busca global (Ctrl+K).
 * `permission` esconde o item de quem não tem o perfil adequado.
 */
export const gruposNavegacao: NavGroup[] = [
    {
        title: 'Visão geral',
        items: [{ title: 'Painel', href: dashboard(), icon: LayoutDashboard }],
    },
    {
        title: 'Acervo',
        items: [
            {
                title: 'Documentos',
                href: '/documentos',
                icon: FileText,
                permission: 'documentos.visualizar',
            },
            {
                title: 'Digitalizar documento',
                href: '/documentos/upload',
                icon: FilePlus2,
                permission: 'documentos.criar',
            },
            {
                title: 'Temporalidade (TTD)',
                href: '/ttd',
                icon: Table2,
                permission: 'ttd.gerenciar',
            },
        ],
    },
    {
        title: 'Gestão e transparência',
        items: [
            {
                title: 'Eliminação de papel',
                href: '/eliminacao',
                icon: Trash2,
                permission: 'eliminacao.gerenciar',
            },
            {
                title: 'Pedidos e-SIC',
                href: '/esic/admin',
                icon: MessageSquare,
                permission: 'esic.gerenciar',
            },
        ],
    },
    {
        title: 'Administração',
        items: [
            {
                title: 'Auditoria',
                href: '/auditoria',
                icon: History,
                permission: 'auditoria.visualizar',
            },
            {
                title: 'Usuários e perfis',
                href: '/usuarios',
                icon: Users,
                permission: 'usuarios.gerenciar',
            },
        ],
    },
];

/** Páginas públicas (sem login), exibidas no rodapé da sidebar e no login. */
export const linksPublicos: NavItem[] = [
    { title: 'Portal da Transparência', href: '/lai', icon: Globe },
    {
        title: 'Verificar autenticidade',
        href: '/lai#verificar',
        icon: ShieldCheck,
    },
    { title: 'Editais de eliminação', href: '/editais', icon: Gavel },
    { title: 'e-SIC (pedir informação)', href: '/esic', icon: MessagesSquare },
    { title: 'Acompanhar pedido', href: '/esic/acompanhar', icon: FileSearch },
];

export function filtrarPorPermissao(
    grupos: NavGroup[],
    permissoes: string[],
): NavGroup[] {
    return grupos
        .map((grupo) => ({
            ...grupo,
            items: grupo.items.filter(
                (item) =>
                    !item.permission || permissoes.includes(item.permission),
            ),
        }))
        .filter((grupo) => grupo.items.length > 0);
}
