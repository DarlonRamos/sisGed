import { Form, Head } from '@inertiajs/react';
import { CheckCircle2, KeyRound, Mail } from 'lucide-react';
import { useState } from 'react';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/sis/form';
import { PasswordStrength } from '@/components/sis/password-strength';
import { Stepper } from '@/components/sis/stepper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ETAPAS_RECUPERACAO } from '@/lib/auth-steps';
import { update } from '@/routes/password';

type Props = {
    token: string;
    email: string;
    passwordRules: string;
};

/* Etapa 3 — definir a nova senha (a etapa 4 é a confirmação no login). */
export default function ResetPassword({ token, email, passwordRules }: Props) {
    const [senha, setSenha] = useState('');
    const [confirmacao, setConfirmacao] = useState('');
    const confirmacaoTocada = confirmacao.length > 0;
    const coincidem = senha === confirmacao;

    return (
        <>
            <Head title="Nova senha" />

            <Stepper steps={ETAPAS_RECUPERACAO} current={2} className="mb-7" />

            <Form
                {...update.form()}
                transform={(data) => ({ ...data, token, email })}
                resetOnSuccess={['password', 'password_confirmation']}
                className="space-y-5"
            >
                {({ processing, errors }) => (
                    <>
                        <Field label="Conta" error={errors.email}>
                            <div className="relative">
                                <Mail
                                    aria-hidden
                                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                                />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    autoComplete="username"
                                    value={email}
                                    readOnly
                                    className="bg-muted/60 text-muted-foreground h-11 pl-10"
                                />
                            </div>
                        </Field>

                        <Field label="Nova senha" error={errors.password}>
                            <PasswordInput
                                id="password"
                                name="password"
                                autoComplete="new-password"
                                autoFocus
                                placeholder="Crie uma senha forte"
                                passwordrules={passwordRules}
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                className="h-11"
                            />
                        </Field>

                        <PasswordStrength password={senha} />

                        <Field
                            label="Confirme a nova senha"
                            error={
                                errors.password_confirmation ??
                                (confirmacaoTocada && !coincidem
                                    ? 'As senhas não coincidem.'
                                    : undefined)
                            }
                            success={
                                confirmacaoTocada && coincidem && senha
                                    ? 'As senhas coincidem.'
                                    : undefined
                            }
                        >
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                autoComplete="new-password"
                                placeholder="Repita a nova senha"
                                passwordrules={passwordRules}
                                value={confirmacao}
                                onChange={(e) => setConfirmacao(e.target.value)}
                                className="h-11"
                            />
                        </Field>

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full"
                            loading={processing}
                            loadingText="Salvando…"
                            disabled={!senha || !coincidem}
                            data-test="reset-password-button"
                        >
                            {coincidem && senha ? (
                                <CheckCircle2 />
                            ) : (
                                <KeyRound />
                            )}
                            Redefinir senha
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

ResetPassword.layout = {
    title: 'Crie uma nova senha',
    description: 'Escolha uma senha forte que você não usa em outros serviços.',
};
