import { Form, Head, Link } from '@inertiajs/react';
import { CheckCircle2, LogOut, MailOpen, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { logout } from '@/routes';
import { send } from '@/routes/verification';

export default function VerifyEmail({ status }: { status?: string }) {
    const reenviado = status === 'verification-link-sent';

    return (
        <>
            <Head title="Verificar e-mail" />

            <div className="space-y-6 text-center">
                <span className="bg-primary/10 text-primary ring-primary/20 mx-auto flex size-16 items-center justify-center rounded-2xl ring-1">
                    <MailOpen className="size-8" aria-hidden />
                </span>

                {reenviado && (
                    <p
                        role="status"
                        className="animate-in-up flex items-start gap-2 rounded-xl bg-emerald-500/10 p-3 text-left text-sm text-emerald-700 ring-1 ring-emerald-500/20 dark:text-emerald-300"
                    >
                        <CheckCircle2
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden
                        />
                        Enviamos um novo link de verificação para o e-mail do
                        cadastro.
                    </p>
                )}

                <Form {...send.form()} className="space-y-3">
                    {({ processing }) => (
                        <Button
                            type="submit"
                            variant="soft"
                            className="w-full"
                            loading={processing}
                            loadingText="Reenviando…"
                        >
                            <RotateCw />
                            Reenviar e-mail de verificação
                        </Button>
                    )}
                </Form>

                <Link
                    href={logout()}
                    as="button"
                    className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/40 mx-auto flex items-center gap-1.5 rounded text-sm font-medium transition-colors outline-none focus-visible:ring-2"
                >
                    <LogOut className="size-4" aria-hidden />
                    Sair
                </Link>
            </div>
        </>
    );
}

VerifyEmail.layout = {
    title: 'Confirme seu e-mail',
    description:
        'Clique no link que enviamos para o seu e-mail para ativar o acesso.',
};
