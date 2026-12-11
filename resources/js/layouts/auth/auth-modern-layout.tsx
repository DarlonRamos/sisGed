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
        <div className="bg-background relative grid min-h-svh lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
            {/* ---------- Painel de marca (telas grandes) ---------- */}
            <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-950 via-indigo-900 to-violet-950 p-12 text-white lg:flex lg:flex-col">
                <FundoAnimado intenso />

                <Link
                    href={home()}
                    className="relative z-10 flex items-center gap-3 self-start rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-white/60"
                >
                    <span className="flex size-11 items-center justify-center rounded-xl bg-white p-1.5 shadow-lg shadow-black/20">
                        <AppLogoIcon className="size-full" />
                    </span>
                    <span className="leading-tight">
                        <span className="block text-lg font-bold tracking-tight">
                            SisGED
                        </span>
                        <span className="block text-xs text-indigo-200">
                            Gestão de Documentos Digitalizados
                        </span>
                    </span>
                </Link>

                <div className="relative z-10 my-auto max-w-lg space-y-10 py-12">
                    <div className="space-y-4">
                        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-indigo-100 ring-1 ring-white/15 backdrop-blur">
                            <ShieldCheck className="size-3.5" aria-hidden />
                            Acervo público com equivalência legal ao papel
                        </span>
                        <h2 className="text-4xl leading-[1.1] font-bold tracking-tight text-balance xl:text-5xl">
                            Do papel ao digital,{' '}
                            <span className="bg-gradient-to-r from-indigo-200 via-white to-violet-200 bg-clip-text text-transparent">
                                sem perder a validade.
                            </span>
                        </h2>
                        <p className="max-w-md text-base text-indigo-100/80">
                            Digitalize, indexe e preserve o acervo do órgão com
                            integridade verificável, temporalidade controlada e
                            transparência por padrão.
                        </p>
                    </div>

                    <ul className="space-y-4">
                        {destaques.map(({ icone: Icone, titulo, texto }) => (
                            <li
                                key={titulo}
                                className="flex gap-4 rounded-2xl bg-white/[0.06] p-4 ring-1 ring-white/10 backdrop-blur-sm transition-colors duration-300 hover:bg-white/10"
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-indigo-100">
                                    <Icone className="size-5" aria-hidden />
                                </span>
                                <span>
                                    <span className="block font-semibold">
                                        {titulo}
                                    </span>
                                    <span className="block text-sm text-indigo-100/70">
                                        {texto}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>

                <p className="relative z-10 text-xs text-indigo-200/70">
                    Lei nº 14.129/2021 · Lei nº 12.527/2011 · Lei nº 8.159/1991
                    · Decreto nº 10.278/2020
                </p>
            </aside>

            {/* ---------- Coluna do formulário ---------- */}
            <main className="relative flex min-h-svh flex-col overflow-hidden">
                <FundoAnimado />

                <div className="relative z-10 flex items-center justify-between p-4 sm:p-6">
                    <Link
                        href={home()}
                        className="focus-visible:ring-ring/40 flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-[3px] lg:invisible"
                    >
                        <span className="bg-card ring-border flex size-9 items-center justify-center rounded-xl p-1 shadow-sm ring-1">
                            <AppLogoIcon className="size-full" />
                        </span>
                        <span className="font-bold tracking-tight">SisGED</span>
                    </Link>
                    <ThemeToggle />
                </div>

                <div className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 pb-8 sm:px-6">
                    <div className="animate-in-up w-full max-w-[26rem]">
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
                </div>
            </main>
        </div>
    );
}
