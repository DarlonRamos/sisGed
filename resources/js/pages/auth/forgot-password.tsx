import { Form, Head, Link, router } from '@inertiajs/react';
import { ArrowLeft, Mail, MailCheck, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Field } from '@/components/sis/form';
import { Stepper } from '@/components/sis/stepper';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ETAPAS_RECUPERACAO } from '@/lib/auth-steps';
import { emailValido } from '@/lib/masks';
import { login } from '@/routes';
import { email as rotaEmail, request } from '@/routes/password';

const CHAVE_EMAIL = 'sisged:recuperacao-email';
const ESPERA_REENVIO = 60;

export default function ForgotPassword({ status }: { status?: string }) {
    const enviado = Boolean(status);

    return (
        <>
            <Head title="Recuperar senha" />

            <Stepper
                steps={ETAPAS_RECUPERACAO}
                current={enviado ? 1 : 0}
                className="mb-7"
            />

            {enviado ? <LinkEnviado status={status!} /> : <PedirLink />}
        </>
    );
}

/* Etapa 1 — informar o e-mail */
function PedirLink() {
    const [valor, setValor] = useState(
        () => sessionStorage.getItem(CHAVE_EMAIL) ?? '',
    );
    const [tocado, setTocado] = useState(false);
    const erroLocal =
        tocado && valor && !emailValido(valor)
            ? 'Informe um e-mail válido.'
            : undefined;

    return (
        <Form
            {...rotaEmail.form()}
            onBefore={() => sessionStorage.setItem(CHAVE_EMAIL, valor.trim())}
            className="space-y-5"
        >
            {({ processing, errors }) => (
                <>
                    <p className="text-muted-foreground text-sm">
                        Informe o e-mail da sua conta. Enviaremos um link seguro
                        para você criar uma nova senha.
                    </p>

                    <Field label="E-mail" error={errors.email ?? erroLocal}>
                        <div className="relative">
                            <Mail
                                aria-hidden
                                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
                            />
                            <Input
                                id="email"
                                type="email"
                                name="email"
                                autoComplete="email"
                                inputMode="email"
                                autoFocus
                                required
                                placeholder="nome@orgao.gov.br"
                                value={valor}
                                onChange={(e) => setValor(e.target.value)}
                                onBlur={() => setTocado(true)}
                                className="h-11 pl-10"
                            />
                        </div>
                    </Field>

                    <Button
                        type="submit"
                        size="lg"
                        className="w-full"
                        loading={processing}
                        loadingText="Enviando link…"
                        disabled={!emailValido(valor)}
                        data-test="email-password-reset-link-button"
                    >
                        Enviar link de redefinição
                    </Button>

                    <VoltarAoLogin />
                </>
            )}
        </Form>
    );
}

/* Etapa 2 — conferir a caixa de entrada */
function LinkEnviado({ status }: { status: string }) {
    const [emailInformado] = useState(
        () => sessionStorage.getItem(CHAVE_EMAIL) ?? '',
    );
    const [restante, setRestante] = useState(ESPERA_REENVIO);

    useEffect(() => {
        if (restante <= 0) {
            return;
        }

        const timer = setTimeout(() => setRestante((s) => s - 1), 1000);

        return () => clearTimeout(timer);
    }, [restante]);

    return (
        <div className="space-y-6 text-center">
            <div className="relative mx-auto flex size-20 items-center justify-center">
                <span
                    aria-hidden
                    className="bg-primary/20 absolute inset-0 animate-ping rounded-full [animation-duration:2.5s]"
                />
                <span className="bg-primary/10 text-primary ring-primary/20 relative flex size-20 items-center justify-center rounded-full ring-1">
                    <MailCheck className="size-9" aria-hidden />
                </span>
            </div>

            <div className="space-y-2" role="status">
                <h2 className="text-lg font-semibold">Confira seu e-mail</h2>
                <p className="text-muted-foreground text-sm text-pretty">
                    {status}
                    {emailInformado && (
                        <>
                            {' '}
                            Enviamos para{' '}
                            <strong className="text-foreground font-semibold break-all">
                                {emailInformado}
                            </strong>
                            .
                        </>
                    )}
                </p>
                <p className="text-muted-foreground text-xs">
                    O link expira em 60 minutos. Verifique também a caixa de
                    spam.
                </p>
            </div>

            <Form
                {...rotaEmail.form()}
                transform={() => ({ email: emailInformado })}
                onSuccess={() => setRestante(ESPERA_REENVIO)}
            >
                {({ processing }) => (
                    <Button
                        type="submit"
                        variant="outline"
                        className="w-full"
                        disabled={restante > 0 || !emailInformado}
                        loading={processing}
                        loadingText="Reenviando…"
                    >
                        <RotateCw />
                        {restante > 0
                            ? `Reenviar em ${restante}s`
                            : 'Reenviar link'}
                    </Button>
                )}
            </Form>

            <div className="flex flex-col items-center gap-2 text-sm">
                <button
                    type="button"
                    onClick={() => {
                        sessionStorage.removeItem(CHAVE_EMAIL);
                        router.visit(request());
                    }}
                    className="text-primary focus-visible:ring-ring/40 rounded font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                >
                    Usar outro e-mail
                </button>
                <VoltarAoLogin />
            </div>
        </div>
    );
}

function VoltarAoLogin() {
    return (
        <Link
            href={login()}
            className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 mx-auto flex w-fit items-center gap-1.5 rounded text-sm font-medium transition-colors outline-none focus-visible:ring-2"
        >
            <ArrowLeft className="size-4" aria-hidden />
            Voltar para o login
        </Link>
    );
}

ForgotPassword.layout = {
    title: 'Recuperar acesso',
    description: 'Em poucos passos você cria uma nova senha.',
};
