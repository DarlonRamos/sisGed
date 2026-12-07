import { Link } from '@inertiajs/react';
import { Lock } from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { Button } from '@/components/ui/button';

/**
 * Layout público do Portal LAI.
 *
 * NUNCA usar <AppLayout> nestas páginas: elas não têm autenticação e não
 * devem exibir sidebar/menus internos (ver CONTEXTO_MESTRE §4).
 */
export default function LaiLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className="bg-background flex min-h-screen flex-col">
            <header className="bg-background/95 supports-[backdrop-filter]:bg-background/60 sticky top-0 z-40 border-b backdrop-blur">
                <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
                    <Link href="/lai" className="flex items-center gap-3">
                        <div className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-md">
                            <AppLogoIcon className="size-6" />
                        </div>
                        <div className="leading-tight">
                            <div className="text-sm font-semibold">SisGED</div>
                            <div className="text-muted-foreground text-xs">
                                Portal da Transparência
                            </div>
                        </div>
                    </Link>

                    <nav className="flex items-center gap-1">
                        <Link href="/lai">
                            <Button variant="ghost" size="sm">
                                Documentos
                            </Button>
                        </Link>
                        <Link href="/editais">
                            <Button variant="ghost" size="sm">
                                Editais
                            </Button>
                        </Link>
                        <Link href="/esic">
                            <Button variant="ghost" size="sm">
                                e-SIC
                            </Button>
                        </Link>
                        <Link href="/login">
                            <Button variant="outline" size="sm">
                                <Lock className="mr-2 h-4 w-4" />
                                Área restrita
                            </Button>
                        </Link>
                    </nav>
                </div>
            </header>

            <main className="flex-1">{children}</main>

            <footer className="border-t">
                <div className="text-muted-foreground mx-auto max-w-6xl space-y-1 px-4 py-6 text-xs">
                    <p>
                        <strong>SisGED</strong> — Sistema de Gestão de
                        Documentos Digitalizados
                    </p>
                    <p>
                        Acesso à informação em conformidade com a Lei nº
                        12.527/2011 (LAI) e o Decreto nº 10.278/2020.
                    </p>
                </div>
            </footer>
        </div>
    );
}
