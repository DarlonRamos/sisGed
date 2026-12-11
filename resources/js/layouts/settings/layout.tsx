import { Link } from '@inertiajs/react';
import { KeyRound, Palette, Settings, UserRound } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { Page, PageHeader } from '@/components/sis/page';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit as editAppearance } from '@/routes/appearance';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { NavItem } from '@/types';

const itens: Array<NavItem & { descricao: string }> = [
    {
        title: 'Perfil',
        descricao: 'Nome, e-mail e conta',
        href: edit(),
        icon: UserRound,
    },
    {
        title: 'Segurança',
        descricao: 'Senha, 2FA e passkeys',
        href: editSecurity(),
        icon: KeyRound,
    },
    {
        title: 'Aparência',
        descricao: 'Tema claro ou escuro',
        href: editAppearance(),
        icon: Palette,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();

    return (
        <Page>
            <PageHeader
                icon={Settings}
                title="Configurações"
                description="Gerencie seu perfil, a segurança da conta e a aparência do sistema."
            />

            <div className="grid gap-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
                <nav
                    aria-label="Configurações"
                    className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:px-0"
                >
                    <ul className="flex gap-1 lg:flex-col">
                        {itens.map((item) => {
                            const ativo = isCurrentOrParentUrl(item.href);
                            const Icone = item.icon!;

                            return (
                                <li key={toUrl(item.href)} className="shrink-0">
                                    <Link
                                        href={item.href}
                                        aria-current={
                                            ativo ? 'page' : undefined
                                        }
                                        className={cn(
                                            'focus-visible:ring-ring/40 flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all outline-none focus-visible:ring-[3px]',
                                            ativo
                                                ? 'bg-primary/10 text-primary font-medium'
                                                : 'text-muted-foreground hover:bg-accent hover:text-foreground',
                                        )}
                                    >
                                        <Icone
                                            className="size-4 shrink-0"
                                            aria-hidden
                                        />
                                        <span>
                                            <span className="block">
                                                {item.title}
                                            </span>
                                            <span className="hidden text-xs font-normal opacity-75 lg:block">
                                                {item.descricao}
                                            </span>
                                        </span>
                                    </Link>
                                </li>
                            );
                        })}
                    </ul>
                </nav>

                <section className="max-w-2xl min-w-0 space-y-10">
                    {children}
                </section>
            </div>
        </Page>
    );
}
