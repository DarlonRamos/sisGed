import { Form, Head, Link, usePage } from '@inertiajs/react';
import { MailWarning, Save, UserRound } from 'lucide-react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import DeleteUser from '@/components/delete-user';
import { Callout } from '@/components/sis/callout';
import { Field } from '@/components/sis/form';
import { SectionTitle } from '@/components/sis/page';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { edit } from '@/routes/profile';
import { send } from '@/routes/verification';
import type { Auth } from '@/types';

export default function Profile({
    mustVerifyEmail,
    status,
}: Readonly<{ mustVerifyEmail: boolean; status?: string }>) {
    const { auth } = usePage<{ auth?: Auth }>().props;
    const user = auth?.user;

    // Página só acessível autenticado; a guarda evita erro em SSR.
    if (!user) {
        return null;
    }

    const iniciais = user.name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join('');

    return (
        <>
            <Head title="Perfil" />

            <section className="bg-card space-y-6 rounded-2xl border p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-4">
                    <span className="from-primary flex size-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br to-violet-500 text-lg font-bold text-white shadow-lg shadow-indigo-500/20">
                        {iniciais || (
                            <UserRound className="size-6" aria-hidden />
                        )}
                    </span>
                    <SectionTitle
                        title="Perfil"
                        description="Atualize seu nome e endereço de e-mail."
                    />
                </div>

                <Form
                    {...ProfileController.update.form()}
                    options={{ preserveScroll: true }}
                    className="space-y-5"
                >
                    {({ processing, errors, recentlySuccessful }) => (
                        <>
                            <Field label="Nome" required error={errors.name}>
                                <Input
                                    defaultValue={user.name}
                                    name="name"
                                    autoComplete="name"
                                    placeholder="Nome completo"
                                />
                            </Field>

                            <Field label="E-mail" required error={errors.email}>
                                <Input
                                    type="email"
                                    defaultValue={user.email}
                                    name="email"
                                    autoComplete="username"
                                    placeholder="nome@orgao.gov.br"
                                />
                            </Field>

                            {mustVerifyEmail &&
                                user.email_verified_at === null && (
                                    <Callout
                                        tone="warning"
                                        icon={MailWarning}
                                        title="E-mail não verificado"
                                    >
                                        <Link
                                            href={send()}
                                            as="button"
                                            className="font-medium underline underline-offset-4"
                                        >
                                            Reenviar o link de verificação
                                        </Link>
                                        {status ===
                                            'verification-link-sent' && (
                                            <p className="mt-1 font-medium text-emerald-700 dark:text-emerald-400">
                                                Um novo link foi enviado para
                                                seu e-mail.
                                            </p>
                                        )}
                                    </Callout>
                                )}

                            <div className="flex items-center gap-3">
                                <Button
                                    loading={processing}
                                    loadingText="Salvando…"
                                    data-test="update-profile-button"
                                >
                                    <Save />
                                    Salvar
                                </Button>
                                <span
                                    className={`text-sm text-emerald-600 transition-opacity duration-300 dark:text-emerald-400 ${recentlySuccessful ? 'opacity-100' : 'opacity-0'}`}
                                    aria-live="polite"
                                >
                                    {recentlySuccessful
                                        ? 'Alterações salvas.'
                                        : ''}
                                </span>
                            </div>
                        </>
                    )}
                </Form>
            </section>

            <DeleteUser />
        </>
    );
}

Profile.layout = {
    breadcrumbs: [{ title: 'Perfil', href: edit() }],
};
