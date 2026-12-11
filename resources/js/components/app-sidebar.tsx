import { Link, usePage } from '@inertiajs/react';
import { ExternalLink } from 'lucide-react';

import AppLogoIcon from '@/components/app-logo-icon';
import { NavMain } from '@/components/nav-main';
import {
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarSeparator,
} from '@/components/ui/sidebar';
import {
    filtrarPorPermissao,
    gruposNavegacao,
    linksPublicos,
} from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import { dashboard } from '@/routes';
import type { Auth } from '@/types';

export function AppSidebar() {
    const { name, auth } = usePage().props as {
        name: string;
        auth?: Auth;
    };

    const grupos = filtrarPorPermissao(
        gruposNavegacao,
        auth?.permissions ?? [],
    );

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader className="pb-2">
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton
                            size="lg"
                            asChild
                            className="hover:bg-sidebar-accent/60 rounded-xl"
                        >
                            <Link href={dashboard()} prefetch>
                                <div className="bg-card ring-sidebar-border flex size-9 shrink-0 items-center justify-center rounded-xl p-1 shadow-sm ring-1">
                                    <AppLogoIcon className="size-full" />
                                </div>
                                <div className="min-w-0 flex-1 text-left leading-tight group-data-[collapsible=icon]:hidden">
                                    <span className="block truncate text-sm font-bold tracking-tight">
                                        {name}
                                    </span>
                                    <span className="text-muted-foreground block truncate text-[11px]">
                                        Gestão de Documentos
                                    </span>
                                </div>
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent className="gap-1">
                <NavMain groups={grupos} />

                <SidebarSeparator className="mx-3 my-2 group-data-[collapsible=icon]:hidden" />

                <SidebarGroup className="mt-auto py-1 group-data-[collapsible=icon]:hidden">
                    <SidebarGroupLabel className="text-muted-foreground/80 text-[11px] font-semibold tracking-wider uppercase">
                        Área pública
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-0.5">
                            {linksPublicos.slice(0, 3).map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton
                                        asChild
                                        size="sm"
                                        className="text-muted-foreground hover:text-foreground"
                                    >
                                        <a
                                            href={toUrl(item.href)}
                                            target="_blank"
                                            rel="noopener"
                                        >
                                            {item.icon && <item.icon />}
                                            <span>{item.title}</span>
                                            <ExternalLink
                                                aria-label="(abre em nova aba)"
                                                className="ml-auto size-3 opacity-50"
                                            />
                                        </a>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
        </Sidebar>
    );
}
