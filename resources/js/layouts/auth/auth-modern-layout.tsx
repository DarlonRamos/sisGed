import { Link } from '@inertiajs/react';
import { FileLock2, Fingerprint, Scale, ShieldCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import AppLogoIcon from '@/components/app-logo-icon';
import { ThemeToggle } from '@/components/sis/theme-toggle';
import { linksPublicos } from '@/lib/navigation';
import { toUrl } from '@/lib/utils';
import { home } from '@/routes';

const destaques = [
    {
        icone: Fingerprint,
        titulo: 'Integridade comprovada',
        texto: 'Cada cópia recebe hash SHA-256 e é verificada periodicamente.',
    },
    {
        icone: FileLock2,
        titulo: 'Validade jurídica',
        texto: 'Digitalização conforme o Decreto nº 10.278/2020, com assinatura ICP-Brasil.',
    },
    {
        icone: Scale,
        titulo: 'Transparência ativa',
        texto: 'Portal LAI e e-SIC integrados ao acervo (Lei nº 12.527/2011).',
    },
];

/** Fundo animado compartilhado (blobs + grade com máscara radial). */
export function FundoAnimado({ intenso = false }: { intenso?: boolean }) {
    return (
        <div
            aria-hidden
            className="pointer-events-none absolute inset-0 overflow-hidden"
        >
            <div
                className={`animate-blob absolute -top-32 -left-24 size-[28rem] rounded-full bg-indigo-500 blur-3xl ${intenso ? 'opacity-50' : 'opacity-[0.18] dark:opacity-25'}`}
            />
            <div
                className={`animate-blob absolute top-1/3 -right-32 size-[26rem] rounded-full bg-violet-500 blur-3xl [animation-delay:-6s] ${intenso ? 'opacity-40' : 'opacity-[0.14] dark:opacity-20'}`}
            />
            <div
                className={`animate-blob absolute -bottom-40 left-1/4 size-[24rem] rounded-full bg-sky-400 blur-3xl [animation-delay:-12s] ${intenso ? 'opacity-30' : 'opacity-[0.12] dark:opacity-15'}`}
            />
            <div className="bg-grid absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_75%)]" />
        </div>
    );
}

export default function AuthModernLayout({
    children,
    title,
    description,
}: {
    children: ReactNode;
    title?: string;
    description?: string;
}) {
    return (
        <div className="bg-background relative flex min-h-svh flex-col overflow-hidden">
            {/* Fundo único em tela cheia. */}
            <FundoAnimado />

            {/* ---------- Topo: marca + tema ---------- */}
            <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6 sm:py-6">
                <Link
                    href={home()}
                    className="focus-visible:ring-ring/40 flex items-center gap-3 rounded-xl outline-none focus-visible:ring-[3px]"
                >
                    <span className="bg-card ring-border flex size-11 items-center justify-center rounded-xl p-1.5 shadow-sm ring-1">
                        <AppLogoIcon className="size-full" />
                    </span>
                    <span className="leading-tight">
                        <span className="block text-lg font-bold tracking-tight">
                            SisGed
                        </span>
                        <span className="text-muted-foreground block text-xs">
                            Gestão de Documentos Digitalizados
                        </span>
                    </span>
                </Link>
                <ThemeToggle />
            </header>

            {/* ---------- Conteúdo: apresentação + formulário ---------- */}
            <main className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 pb-8 sm:px-6 lg:grid-cols-[minmax(0,1fr)_26rem] xl:gap-20">
                <section
                    aria-label="Sobre o sistema"
                    className="animate-in-up hidden space-y-10 lg:block"
                >
                    <div className="space-y-4">
                        <span className="bg-primary/10 text-primary ring-primary/15 inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1">
                            <ShieldCheck className="size-3.5" aria-hidden />
                            Acervo público com equivalência legal ao papel
                        </span>
                        <h2 className="max-w-xl text-4xl leading-[1.1] font-bold tracking-tight text-balance xl:text-5xl">
                            Do papel ao digital,{' '}
                            <span className="from-primary bg-gradient-to-r to-violet-500 bg-clip-text text-transparent">
                                sem perder a validade.
                            </span>
                        </h2>
                        <p className="text-muted-foreground max-w-md text-base">
                            Digitalize, indexe e preserve o acervo do órgão com
                            integridade verificável, temporalidade controlada e
                            transparência por padrão.
                        </p>
                    </div>

                    <ul className="max-w-lg space-y-3">
                        {destaques.map(({ icone: Icone, titulo, texto }) => (
                            <li
                                key={titulo}
                                className="glass flex gap-4 rounded-2xl p-4 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10"
                            >
                                <span className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-xl">
                                    <Icone className="size-5" aria-hidden />
                                </span>
                                <span>
                                    <span className="block font-semibold">
                                        {titulo}
                                    </span>
                                    <span className="text-muted-foreground block text-sm">
                                        {texto}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                <div className="animate-in-up mx-auto w-full max-w-[26rem]">
                    <div className="glass rounded-3xl p-6 shadow-2xl shadow-indigo-500/10 sm:p-8 dark:shadow-black/40">
                        {(title || description) && (
                            <div className="mb-7 space-y-1.5">
                                {title && (
                                    <h1 className="text-2xl font-bold tracking-tight text-balance">
                                        {title}
                                    </h1>
                                )}
                                {description && (
                                    <p className="text-muted-foreground text-sm text-pretty">
                                        {description}
                                    </p>
                                )}
                            </div>
                        )}
                        {children}
                    </div>

                    <nav aria-label="Acesso rápido" className="mt-6">
                        <p className="text-muted-foreground mb-2.5 text-center text-xs font-medium">
                            Acesso rápido, sem login
                        </p>
                        <ul className="flex flex-wrap justify-center gap-2">
                            {linksPublicos.slice(0, 4).map((item) => (
                                <li key={item.title}>
                                    <Link
                                        href={toUrl(item.href)}
                                        className="glass text-foreground/80 hover:text-foreground hover:border-primary/30 focus-visible:ring-ring/40 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-all duration-200 outline-none hover:-translate-y-0.5 focus-visible:ring-[3px]"
                                    >
                                        {item.icon && (
                                            <item.icon
                                                className="text-primary size-3.5"
                                                aria-hidden
                                            />
                                        )}
                                        {item.title}
                                    </Link>
                                </li>
                            ))}
                        </ul>
                    </nav>
                </div>
            </main>

            <footer className="text-muted-foreground relative z-10 mx-auto w-full max-w-6xl px-4 py-5 text-center text-xs sm:px-6 lg:text-left">
                Lei nº 14.129/2021 · Lei nº 12.527/2011 · Lei nº 8.159/1991 ·
                Decreto nº 10.278/2020
            </footer>
        </div>
    );
}
