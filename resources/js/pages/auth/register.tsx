import { Form, Head, Link } from '@inertiajs/react';
import { Info, UserPlus } from 'lucide-react';
import { useState } from 'react';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/sis/form';
import { PasswordStrength } from '@/components/sis/password-strength';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { emailValido } from '@/lib/masks';
import { login } from '@/routes';
import { store } from '@/routes/register';

type Props = {
    passwordRules: string;
};

export default function Register({ passwordRules }: Props) {
    const [email, setEmail] = useState('');
    const [emailTocado, setEmailTocado] = useState(false);
    const [senha, setSenha] = useState('');
    const [confirmacao, setConfirmacao] = useState('');
    const coincidem = senha === confirmacao;

    return (
        <>
            <Head title="Criar conta" />

            <div className="bg-primary/5 text-muted-foreground ring-primary/10 mb-6 flex gap-3 rounded-xl p-3.5 text-xs ring-1">
                <Info
                    className="text-primary mt-0.5 size-4 shrink-0"
                    aria-hidden
                />
                <p>
                    Após o cadastro, um administrador precisa atribuir seu
                    perfil de acesso (operador, arquivista, comissão ou
                    auditor).
                </p>
            </div>

            <Form
                {...store.form()}
                resetOnSuccess={['password', 'password_confirmation']}
                disableWhileProcessing
                className="flex flex-col gap-5"
            >
                {({ processing, errors }) => (
                    <>
                        <Field
                            label="Nome completo"
                            error={errors.name}
                            required
                        >
                            <Input
                                id="name"
                                type="text"
                                name="name"
                                required
                                autoFocus
                                autoComplete="name"
                                placeholder="Como aparece nos documentos"
                                className="h-11"
                            />
                        </Field>

                        <Field
                            label="E-mail institucional"
                            required
                            error={
                                errors.email ??
                                (emailTocado && email && !emailValido(email)
                                    ? 'Informe um e-mail válido.'
                                    : undefined)
                            }
                        >
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                required
                                autoComplete="email"
                                inputMode="email"
                                placeholder="nome@orgao.gov.br"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                onBlur={() => setEmailTocado(true)}
                                className="h-11"
                            />
                        </Field>

                        <Field label="Senha" error={errors.password} required>
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="new-password"
                                placeholder="Crie uma senha forte"
                                passwordrules={passwordRules}
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                className="h-11"
                            />
                        </Field>

                        {senha && (
                            <PasswordStrength
                                password={senha}
                                className="animate-in-up"
                            />
                        )}

                        <Field
                            label="Confirme a senha"
                            required
                            error={
                                errors.password_confirmation ??
                                (confirmacao && !coincidem
                                    ? 'As senhas não coincidem.'
                                    : undefined)
                            }
                            success={
                                confirmacao && coincidem
                                    ? 'As senhas coincidem.'
                                    : undefined
                            }
                        >
                            <PasswordInput
                                id="password_confirmation"
                                name="password_confirmation"
                                required
                                autoComplete="new-password"
                                placeholder="Repita a senha"
                                passwordrules={passwordRules}
                                value={confirmacao}
                                onChange={(e) => setConfirmacao(e.target.value)}
                                className="h-11"
                            />
                        </Field>

                        <Button
                            type="submit"
                            size="lg"
                            className="mt-1 w-full"
                            loading={processing}
                            loadingText="Criando conta…"
                            data-test="register-user-button"
                        >
                            <UserPlus />
                            Criar conta
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-muted-foreground mt-6 text-center text-sm">
                Já tem conta?{' '}
                <Link
                    href={login()}
                    className="text-primary focus-visible:ring-ring/40 rounded font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                >
                    Entrar
                </Link>
            </p>
        </>
    );
}

Register.layout = {
    title: 'Criar conta',
    description: 'Cadastre-se para acessar o sistema de gestão do acervo.',
};
