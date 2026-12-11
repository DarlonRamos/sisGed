import { Link, usePage } from '@inertiajs/react';
import {
    FileSearch,
    Gavel,
    Lock,
    Menu,
    MessageSquareText,
    SearchCheck,
    ShieldCheck,
} from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { ThemeToggle } from '@/components/sis/theme-toggle';
import { Button } from '@/components/ui/button';
import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
} from '@/components/ui/sheet';
import { cn } from '@/lib/utils';

const LINKS = [
    {
        href: '/lai',
        titulo: 'Documentos',
        icone: FileSearch,
        ativoEm: ['/lai'],
    },
    {
        href: '/editais',
        titulo: 'Editais',
        icone: Gavel,
        ativoEm: ['/editais'],
    },
    {
        href: '/esic',
        titulo: 'e-SIC',
        icone: MessageSquareText,
        ativoEm: ['/esic'],
    },
];

function estaAtivo(url: string, prefixos: string[]) {
    const caminho = url.split(/[?#]/)[0];

    return prefixos.some((p) => caminho === p || caminho.startsWith(`${p}/`));
}

/**
 * Layout público do Portal LAI.
 *
 * NUNCA usar <AppLayout> nestas páginas: elas não têm autenticação e não
 * devem exibir sidebar/menus internos (ver CONTEXTO_MESTRE §4).
 */
export default function LaiLayout({ children }: { children: ReactNode }) {
    const { url } = usePage();

    return (
        <div className="bg-background flex min-h-screen flex-col">
            <a
                href="#conteudo"
                className="bg-primary text-primary-foreground sr-only z-50 rounded-lg px-4 py-2 text-sm font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
            >
                Pular para o conteúdo
            </a>

            <header className="bg-background/80 sticky top-0 z-40 border-b backdrop-blur-lg">
                <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
                    <Link
                        href="/lai"
                        className="group focus-visible:ring-ring/40 flex items-center gap-3 rounded-lg outline-none focus-visible:ring-[3px]"
                    >
                        <span className="bg-primary/10 ring-primary/20 flex size-10 items-center justify-center rounded-xl p-1.5 ring-1 transition-transform duration-300 group-hover:scale-105">
                            <AppLogoIcon className="size-7" />
                        </span>
                        <span className="leading-tight">
                            <span className="block text-sm font-bold">
                                SisGED
                            </span>
                            <span className="text-muted-foreground block text-xs">
                                Portal da Transparência
                            </span>
                        </span>
                    </Link>

                    <nav
                        aria-label="Portal da transparência"
                        className="hidden items-center gap-1 md:flex"
                    >
                        {LINKS.map((link) => {
                            const ativo = estaAtivo(url, link.ativoEm);

                            return (
                                <Link
                                    key={link.href}
                                    href={link.href}
                                    aria-current={ativo ? 'page' : undefined}
                                    className={cn(
                                        'focus-visible:ring-ring/40 relative rounded-lg px-3 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px]',
                                        ativo
                                            ? 'text-primary bg-primary/10'
                                            : 'text-muted-foreground hover:text-foreground hover:bg-accent',
                                    )}
                                >
                                    {link.titulo}
                                </Link>
                            );
                        })}
                    </nav>

                    <div className="flex items-center gap-1.5">
                        <ThemeToggle />
                        <Button
                            variant="outline"
                            size="sm"
                            asChild
                            className="hidden sm:inline-flex"
                        >
                            <Link href="/login">
                                <Lock />
                                Área restrita
                            </Link>
                        </Button>

                        <Sheet>
                            <SheetTrigger asChild>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    className="md:hidden"
                                    aria-label="Abrir menu"
                                >
                                    <Menu />
                                </Button>
                            </SheetTrigger>
                            <SheetContent side="right" className="w-72">
                                <SheetHeader>
                                    <SheetTitle>
                                        Portal da Transparência
                                    </SheetTitle>
                                </SheetHeader>
                                <nav
                                    aria-label="Portal da transparência (móvel)"
                                    className="flex flex-col gap-1 px-4"
                                >
                                    {LINKS.map((link) => {
                                        const ativo = estaAtivo(
                                            url,
                                            link.ativoEm,
                                        );

                                        return (
                                            <Link
                                                key={link.href}
                                                href={link.href}
                                                aria-current={
                                                    ativo ? 'page' : undefined
                                                }
                                                className={cn(
                                                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors',
                                                    ativo
                                                        ? 'bg-primary/10 text-primary'
                                                        : 'hover:bg-accent',
                                                )}
                                            >
                                                <link.icone
                                                    className="size-4"
                                                    aria-hidden
                                                />
                                                {link.titulo}
                                            </Link>
                                        );
                                    })}
                                    <Link
                                        href="/esic/acompanhar"
                                        className="hover:bg-accent flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium"
                                    >
                                        <SearchCheck
                                            className="size-4"
                                            aria-hidden
                                        />
                                        Acompanhar pedido
                                    </Link>
                                    <Button asChild className="mt-4">
                                        <Link href="/login">
                                            <Lock />
                                            Área restrita
                                        </Link>
                                    </Button>
                                </nav>
                            </SheetContent>
                        </Sheet>
                    </div>
                </div>
            </header>

            <main id="conteudo" className="flex-1">
                {children}
            </main>

            <footer className="bg-muted/30 border-t">
                <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:grid-cols-3">
                    <div className="space-y-2">
                        <p className="flex items-center gap-2 font-semibold">
                            <ShieldCheck
                                className="text-primary size-4"
                                aria-hidden
                            />
                            SisGED
                        </p>
                        <p className="text-muted-foreground text-xs leading-relaxed">
                            Sistema de Gestão de Documentos Digitalizados.
                            Cópias com hash SHA-256 e trilha de auditoria.
                        </p>
                    </div>
                    <div className="space-y-2">
                        <p className="font-semibold">Serviços</p>
                        <ul className="text-muted-foreground space-y-1.5 text-xs">
                            <li>
                                <Link
                                    href="/lai"
                                    className="hover:text-foreground"
                                >
                                    Consultar documentos
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/lai#verificar"
                                    className="hover:text-foreground"
                                >
                                    Verificar autenticidade
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/esic"
                                    className="hover:text-foreground"
                                >
                                    Fazer pedido de informação
                                </Link>
                            </li>
                            <li>
                                <Link
                                    href="/esic/acompanhar"
                                    className="hover:text-foreground"
                                >
                                    Acompanhar pedido
                                </Link>
                            </li>
                        </ul>
                    </div>
                    <div className="space-y-2">
                        <p className="font-semibold">Base legal</p>
                        <ul className="text-muted-foreground space-y-1.5 text-xs">
                            <li>Lei nº 12.527/2011 (LAI)</li>
                            <li>Lei nº 13.709/2018 (LGPD)</li>
                            <li>Decreto nº 10.278/2020</li>
                            <li>Resolução CONARQ nº 40/2014</li>
                        </ul>
                    </div>
                </div>
            </footer>
        </div>
    );
}
