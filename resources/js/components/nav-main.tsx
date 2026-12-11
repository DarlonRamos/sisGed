import { Link } from '@inertiajs/react';
import {
    SidebarGroup,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { toUrl } from '@/lib/utils';
import type { NavGroup, NavItem } from '@/types';

/**
 * Item ativo = o de prefixo mais longo que casa com a URL atual.
 * Assim "/documentos/upload" ativa "Novo documento", e não "Documentos".
 */
export function resolverItemAtivo(
    itens: NavItem[],
    caminho: string,
): string | undefined {
    return itens
        .map((item) => toUrl(item.href))
        .filter((href) => caminho === href || caminho.startsWith(`${href}/`))
        .sort((a, b) => b.length - a.length)[0];
}

export function NavMain({ groups }: { groups: NavGroup[] }) {
    const { currentUrl } = useCurrentUrl();
    const ativo = resolverItemAtivo(
        groups.flatMap((grupo) => grupo.items),
        currentUrl,
    );

    return (
        <>
            {groups.map((grupo) => (
                <SidebarGroup key={grupo.title} className="py-1">
                    <SidebarGroupLabel className="text-muted-foreground/80 text-[11px] font-semibold tracking-wider uppercase">
                        {grupo.title}
                    </SidebarGroupLabel>
                    <SidebarMenu className="gap-0.5">
                        {grupo.items.map((item) => {
                            const href = toUrl(item.href);
                            const isActive = href === ativo;

                            return (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        isActive={isActive}
                                        tooltip={{ children: item.title }}
                                        className="data-[active=true]:bg-sidebar-accent data-[active=true]:text-sidebar-accent-foreground relative h-9 rounded-lg font-medium transition-all duration-200 data-[active=true]:font-semibold data-[active=true]:shadow-xs"
                                    >
                                        <Link
                                            href={item.href}
                                            prefetch
                                            aria-current={
                                                isActive ? 'page' : undefined
                                            }
                                        >
                                            {isActive && (
                                                <span
                                                    aria-hidden
                                                    className="bg-sidebar-primary absolute top-1/2 left-0 h-5 w-1 -translate-y-1/2 rounded-r-full group-data-[collapsible=icon]:hidden"
                                                />
                                            )}
                                            {item.icon && <item.icon />}
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            );
                        })}
                    </SidebarMenu>
                </SidebarGroup>
            ))}
        </>
    );
}
