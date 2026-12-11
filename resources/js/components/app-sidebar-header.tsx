import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Breadcrumbs } from '@/components/breadcrumbs';
import { CommandPalette } from '@/components/sis/command-palette';
import { ThemeToggle } from '@/components/sis/theme-toggle';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { SidebarTrigger } from '@/components/ui/sidebar';
import { UserMenu } from '@/components/user-menu';
import type { BreadcrumbItem as BreadcrumbItemType } from '@/types';

export function AppSidebarHeader({
    breadcrumbs = [],
}: Readonly<{
    breadcrumbs?: BreadcrumbItemType[];
}>) {
    const [buscaAberta, setBuscaAberta] = useState(false);
    const [ehMac, setEhMac] = useState(false);

    // Ctrl+K / ⌘K abre a busca global de qualquer tela.
    useEffect(() => {
        setEhMac(/Mac|iPhone|iPad/.test(navigator.platform));

        const aoPressionar = (evento: KeyboardEvent) => {
            if (
                (evento.metaKey || evento.ctrlKey) &&
                evento.key.toLowerCase() === 'k'
            ) {
                evento.preventDefault();
                setBuscaAberta((aberta) => !aberta);
            }
        };

        window.addEventListener('keydown', aoPressionar);

        return () => window.removeEventListener('keydown', aoPressionar);
    }, []);

    return (
        <header className="bg-background/80 supports-[backdrop-filter]:bg-background/60 border-border/60 sticky top-0 z-20 flex h-16 shrink-0 items-center gap-2 border-b px-4 backdrop-blur-xl md:rounded-t-xl">
            {/* Único SidebarTrigger: fica fora do Sidebar para continuar
                acessível com o menu recolhido. */}
            <SidebarTrigger
                className="-ml-1 size-9"
                aria-label="Alternar menu lateral"
            />

            <Separator orientation="vertical" className="mr-1 !h-5" />

            <div className="min-w-0 flex-1 overflow-hidden">
                <Breadcrumbs breadcrumbs={breadcrumbs} />
            </div>

            <Button
                variant="outline"
                onClick={() => setBuscaAberta(true)}
                className="text-muted-foreground hover:text-foreground hidden h-9 w-64 justify-start gap-2 rounded-lg px-3 font-normal md:flex lg:w-72"
                aria-keyshortcuts={ehMac ? 'Meta+K' : 'Control+K'}
            >
                <Search className="size-4" />
                <span className="flex-1 text-left">Buscar…</span>
                <kbd className="bg-muted pointer-events-none rounded border px-1.5 font-mono text-[11px]">
                    {ehMac ? '⌘' : 'Ctrl'} K
                </kbd>
            </Button>
            <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => setBuscaAberta(true)}
                aria-label="Buscar"
            >
                <Search className="size-[18px]" />
            </Button>

            <ThemeToggle />

            <Separator orientation="vertical" className="mx-1 !h-5" />

            <UserMenu />

            <CommandPalette open={buscaAberta} onOpenChange={setBuscaAberta} />
        </header>
    );
}
