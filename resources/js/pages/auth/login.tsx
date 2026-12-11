import { Form, Head, Link } from '@inertiajs/react';
import { ArrowRight, CheckCircle2, Mail, TriangleAlert } from 'lucide-react';
import { useState, type KeyboardEvent } from 'react';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/sis/form';
import { Stepper } from '@/components/sis/stepper';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ETAPAS_RECUPERACAO } from '@/lib/auth-steps';
import { emailValido } from '@/lib/masks';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';

type Props = {
    status?: string;
    canResetPassword: boolean;
    senhaRedefinida?: boolean;
};

export default function Login({
    status,
    canResetPassword,
    senhaRedefinida = false,
}: Props) {
    const [email, setEmail] = useState('');
    const [emailTocado, setEmailTocado] = useState(false);
    const [senha, setSenha] = useState('');
    const [senhaTocada, setSenhaTocada] = useState(false);
    const [capsLock, setCapsLock] = useState(false);

    // Validação em tempo real: só depois que o usuário sai do campo
    // (onBlur), para não acusar erro enquanto ele ainda digita.
    const erroEmail =
        emailTocado && email && !emailValido(email)
            ? 'Informe um e-mail válido, como nome@orgao.gov.br.'
            : emailTocado && !email
              ? 'Informe seu e-mail.'
              : undefined;
    const erroSenha = senhaTocada && !senha ? 'Informe sua senha.' : undefined;

    const detectarCapsLock = (evento: KeyboardEvent<HTMLInputElement>) =>
        setCapsLock(evento.getModifierState?.('CapsLock') ?? false);

    return (
        <>
            <Head title="Entrar" />

            {senhaRedefinida && (
                <Stepper
                    steps={ETAPAS_RECUPERACAO}
                    current={ETAPAS_RECUPERACAO.length}
                    className="mb-5"
                />
            )}

            {status && (
                <div
                    role="status"
                    className="animate-in-up mb-6 flex items-start gap-3 rounded-xl bg-emerald-500/10 p-3.5 text-sm text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300"
                >
                    <CheckCircle2
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden
                    />
                    <span>{status}</span>
                </div>
            )}

            <PasskeyVerify />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-5"
                onError={() => setSenha('')}
            >
                {({ processing, errors }) => (
                    <>
                        <Field label="E-mail" error={errors.email ?? erroEmail}>
                            <div className="relative">
                                <Mail
                                    aria-hidden
                                    className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                                />
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    autoComplete="username"
                                    inputMode="email"
                                    placeholder="nome@orgao.gov.br"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    onBlur={() => setEmailTocado(true)}
                                    aria-invalid={
                                        Boolean(errors.email ?? erroEmail) ||
                                        undefined
                                    }
                                    className="h-11 pr-10 pl-10"
                                />
                                {emailTocado &&
                                    emailValido(email) &&
                                    !errors.email && (
                                        <CheckCircle2
                                            aria-label="E-mail válido"
                                            className="animate-in-up absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-emerald-500"
                                        />
                                    )}
                            </div>
                        </Field>

                        <Field
                            label="Senha"
                            error={errors.password ?? erroSenha}
                            aside={
                                canResetPassword && (
                                    <Link
                                        href={request()}
                                        className="text-primary focus-visible:ring-ring/40 rounded text-xs font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                                    >
                                        Esqueceu a senha?
                                    </Link>
                                )
                            }
                        >
                            <PasswordInput
                                id="password"
                                name="password"
                                required
                                autoComplete="current-password"
                                placeholder="Sua senha"
                                value={senha}
                                onChange={(e) => setSenha(e.target.value)}
                                onBlur={() => setSenhaTocada(true)}
                                onKeyDown={detectarCapsLock}
                                onKeyUp={detectarCapsLock}
                                className="h-11"
                            />
                        </Field>

                        {capsLock && (
                            <p
                                role="status"
                                className="animate-in-up -mt-2 flex items-center gap-2 rounded-lg bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-700 dark:text-amber-300"
                            >
                                <TriangleAlert
                                    className="size-3.5"
                                    aria-hidden
                                />
                                Caps Lock está ativado.
                            </p>
                        )}

                        <div className="flex items-center gap-2.5">
                            <Checkbox id="remember" name="remember" />
                            <Label
                                htmlFor="remember"
                                className="text-sm font-normal"
                            >
                                Manter conectado neste dispositivo
                            </Label>
                        </div>

                        <Button
                            type="submit"
                            size="lg"
                            className="group mt-1 w-full"
                            loading={processing}
                            loadingText="Entrando…"
                            data-test="login-button"
                        >
                            Entrar
                            <ArrowRight className="transition-transform duration-200 group-hover:translate-x-0.5" />
                        </Button>
                    </>
                )}
            </Form>

            <p className="text-muted-foreground mt-6 text-center text-sm">
                Ainda não tem acesso?{' '}
                <Link
                    href={register()}
                    className="text-primary focus-visible:ring-ring/40 rounded font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                >
                    Solicitar cadastro
                </Link>
            </p>
        </>
    );
}

Login.layout = {
    title: 'Bem-vindo de volta',
    description: 'Entre com seu e-mail institucional para acessar o acervo.',
};
