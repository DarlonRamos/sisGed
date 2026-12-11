import { Head, Link, usePage } from '@inertiajs/react';
import {
    ArrowRight,
    Fingerprint,
    LayoutDashboard,
    LogIn,
    ScrollText,
    ShieldCheck,
    type LucideIcon,
} from 'lucide-react';
import AppLogoIcon from '@/components/app-logo-icon';
import { ThemeToggle } from '@/components/sis/theme-toggle';
import { Button } from '@/components/ui/button';
import { FundoAnimado } from '@/layouts/auth/auth-modern-layout';
import { linksPublicos } from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import type { Auth } from '@/types';

const DESTAQUES: Array<{ icone: LucideIcon; titulo: string; texto: string }> = [
    {
        icone: Fingerprint,
        titulo: 'Integridade comprovada',
        texto: 'Cada PDF recebe um hash SHA-256 no momento da digitalização, verificável a qualquer momento.',
    },
    {
        icone: ScrollText,
        titulo: 'Temporalidade e eliminação',
        texto: 'Prazos da TTD, editais públicos e ata da CPAD, conforme a Resolução CONARQ nº 40/2014.',
    },
    {
        icone: ShieldCheck,
        titulo: 'Transparência com LGPD',
        texto: 'Portal LAI, e-SIC e trilha de auditoria completa, com tratamento de dados pessoais.',
    },
];

export default function Welcome() {
    const { auth } = usePage().props as { auth?: Partial<Auth> };
    const usuario = auth?.user ?? null;

    return (
        <>
            <Head title="Bem-vindo" />

            <div className="bg-background relative flex min-h-screen flex-col overflow-hidden">
                <FundoAnimado />

                <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
                    <Link href="/" className="flex items-center gap-3">
                        <span className="bg-primary/10 ring-primary/20 flex size-10 items-center justify-center rounded-xl p-1.5 ring-1">
                            <AppLogoIcon className="size-7" />
                        </span>
                        <span className="font-bold">SisGed</span>
                    </Link>
                    <div className="flex items-center gap-2">
                        <ThemeToggle />
                        {usuario ? (
                            <Button asChild size="sm">
                                <Link href="/dashboard">Painel</Link>
                            </Button>
                        ) : (
                            <Button asChild size="sm" variant="outline">
                                <Link href="/login">Entrar</Link>
                            </Button>
                        )}
                    </div>
                </header>

                <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col justify-center px-4 py-12">
                    <section className="animate-in-up max-w-3xl">
                        <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                            Decreto nº 10.278/2020 · LAI · LGPD
                        </span>
                        <h1 className="mt-5 text-4xl font-bold tracking-tight text-balance sm:text-6xl">
                            Gestão de documentos digitalizados,{' '}
                            <span className="from-primary bg-gradient-to-r to-violet-500 bg-clip-text text-transparent">
                                com validade e transparência
                            </span>
                        </h1>
                        <p className="text-muted-foreground mt-5 max-w-2xl text-lg text-pretty">
                            Digitalize, classifique, assine e publique o acervo
                            do órgão, com integridade comprovada e ciclo de vida
                            controlado da cópia digital ao papel.
                        </p>
                        <div className="mt-8 flex flex-wrap gap-3">
                            {usuario ? (
                                <Button asChild size="lg">
                                    <Link href="/dashboard">
                                        <LayoutDashboard />
                                        Ir para o painel,{' '}
                                        {usuario.name.split(' ')[0]}
                                    </Link>
                                </Button>
                            ) : (
                                <Button asChild size="lg">
                                    <Link href="/login">
                                        <LogIn />
                                        Entrar no sistema
                                    </Link>
                                </Button>
                            )}
                            <Button asChild size="lg" variant="outline">
                                <Link href="/lai">
                                    Portal da Transparência
                                    <ArrowRight />
                                </Link>
                            </Button>
                        </div>
                    </section>

                    <section
                        className="mt-16 grid gap-4 md:grid-cols-3"
                        aria-label="Recursos"
                    >
                        {DESTAQUES.map((d, i) => (
                            <article
                                key={d.titulo}
                                className="glass animate-in-up rounded-2xl p-5 shadow-sm"
                                style={{ animationDelay: `${120 + i * 80}ms` }}
                            >
                                <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                    <d.icone className="size-5" aria-hidden />
                                </span>
                                <h2 className="mt-4 font-semibold">
                                    {d.titulo}
                                </h2>
                                <p className="text-muted-foreground mt-1 text-sm">
                                    {d.texto}
                                </p>
                            </article>
                        ))}
                    </section>

                    <section
                        className="mt-10"
                        aria-labelledby="titulo-servicos"
                    >
                        <h2
                            id="titulo-servicos"
                            className="text-muted-foreground text-xs font-semibold tracking-wide uppercase"
                        >
                            Serviços ao cidadão, sem login
                        </h2>
                        <ul className="mt-3 flex flex-wrap gap-2">
                            {linksPublicos.map((link) => {
                                const Icone = link.icon;

                                return (
                                    <li key={toUrl(link.href)}>
                                        <Link
                                            href={link.href}
                                            className="bg-card/70 hover:border-primary/40 hover:text-primary focus-visible:ring-ring/40 inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm backdrop-blur transition-all outline-none focus-visible:ring-[3px]"
                                        >
                                            {Icone && (
                                                <Icone
                                                    className="size-4"
                                                    aria-hidden
                                                />
                                            )}
                                            {link.title}
                                        </Link>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>
                </main>

                <footer className="text-muted-foreground relative z-10 mx-auto w-full max-w-6xl px-4 py-6 text-xs">
                    SisGed · Sistema de Gestão de Documentos Digitalizados
                </footer>
            </div>
        </>
    );
}
