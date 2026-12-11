import { Form, Head } from '@inertiajs/react';
import { KeyRound, Save } from 'lucide-react';
import { useRef, useState } from 'react';
import SecurityController from '@/actions/App/Http/Controllers/Settings/SecurityController';
import type { Props as ManagePasskeysProps } from '@/components/manage-passkeys';
import ManagePasskeys from '@/components/manage-passkeys';
import type { Props as ManageTwoFactorProps } from '@/components/manage-two-factor';
import ManageTwoFactor from '@/components/manage-two-factor';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/sis/form';
import { PasswordStrength } from '@/components/sis/password-strength';
import { Button } from '@/components/ui/button';
import { edit } from '@/routes/security';

// oxfmt-ignore
type Props = {
    passwordRules: string;
} & ManagePasskeysProps &
    ManageTwoFactorProps;

export default function Security(props: Props) {
    const passwordInput = useRef<HTMLInputElement>(null);
    const currentPasswordInput = useRef<HTMLInputElement>(null);
    const [novaSenha, setNovaSenha] = useState('');
    const [confirmacao, setConfirmacao] = useState('');

    const confere = confirmacao.length > 0 && confirmacao === novaSenha;
    const divergente = confirmacao.length > 0 && confirmacao !== novaSenha;

    return (
        <>
            <Head title="Segurança" />

            <section className="bg-card space-y-5 rounded-2xl border p-5 shadow-sm sm:p-6">
                <div className="flex items-start gap-3">
                    <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                        <KeyRound className="size-4.5" aria-hidden />
                    </span>
                    <div>
                        <h2 className="font-semibold">Alterar senha</h2>
                        <p className="text-muted-foreground text-sm">
                            Use uma senha longa e única, que você não usa em
                            outros sites.
                        </p>
                    </div>
                </div>

                <Form
                    {...SecurityController.update.form()}
                    options={{ preserveScroll: true }}
                    resetOnError={[
                        'password',
                        'password_confirmation',
                        'current_password',
                    ]}
                    resetOnSuccess
                    onSuccess={() => {
                        setNovaSenha('');
                        setConfirmacao('');
                    }}
                    onError={(errors) => {
                        if (errors.password) passwordInput.current?.focus();
                        if (errors.current_password)
                            currentPasswordInput.current?.focus();
                    }}
                    className="space-y-5"
                >
                    {({ errors, processing, recentlySuccessful }) => (
                        <>
                            <Field
                                label="Senha atual"
                                required
                                error={errors.current_password}
                            >
                                <PasswordInput
                                    ref={currentPasswordInput}
                                    name="current_password"
                                    autoComplete="current-password"
                                />
                            </Field>

                            <div className="space-y-3">
                                <Field
                                    label="Nova senha"
                                    required
                                    error={errors.password}
                                >
                                    <PasswordInput
                                        ref={passwordInput}
                                        name="password"
                                        autoComplete="new-password"
                                        passwordrules={props.passwordRules}
                                        value={novaSenha}
                                        onChange={(e) =>
                                            setNovaSenha(e.target.value)
                                        }
                                    />
                                </Field>
                                {novaSenha && (
                                    <PasswordStrength password={novaSenha} />
                                )}
                            </div>

                            <Field
                                label="Confirme a nova senha"
                                required
                                error={
                                    errors.password_confirmation ??
                                    (divergente
                                        ? 'As senhas não conferem.'
                                        : undefined)
                                }
                                success={
                                    confere ? 'As senhas conferem' : undefined
                                }
                            >
                                <PasswordInput
                                    name="password_confirmation"
                                    autoComplete="new-password"
                                    passwordrules={props.passwordRules}
                                    value={confirmacao}
                                    onChange={(e) =>
                                        setConfirmacao(e.target.value)
                                    }
                                />
                            </Field>

                            <div className="flex items-center gap-3">
                                <Button
                                    loading={processing}
                                    loadingText="Salvando…"
                                    disabled={divergente}
                                    data-test="update-password-button"
                                >
                                    <Save />
                                    Salvar nova senha
                                </Button>
                                <span
                                    aria-live="polite"
                                    className={`text-sm text-emerald-600 transition-opacity duration-300 dark:text-emerald-400 ${recentlySuccessful ? 'opacity-100' : 'opacity-0'}`}
                                >
                                    {recentlySuccessful
                                        ? 'Senha atualizada.'
                                        : ''}
                                </span>
                            </div>
                        </>
                    )}
                </Form>
            </section>

            <ManageTwoFactor
                canManageTwoFactor={props.canManageTwoFactor}
                requiresConfirmation={props.requiresConfirmation}
                twoFactorEnabled={props.twoFactorEnabled}
            />

            <ManagePasskeys
                canManagePasskeys={props.canManagePasskeys}
                passkeys={props.passkeys}
            />
        </>
    );
}

Security.layout = {
    breadcrumbs: [{ title: 'Segurança', href: edit() }],
};
