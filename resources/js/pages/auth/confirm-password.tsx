import { Form, Head } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import {
    index as confirmOptions,
    store as confirmStore,
} from '@/actions/Laravel/Passkeys/Http/Controllers/PasskeyConfirmationController';
import PasskeyVerify from '@/components/passkey-verify';
import PasswordInput from '@/components/password-input';
import { Field } from '@/components/sis/form';
import { Button } from '@/components/ui/button';
import { store } from '@/routes/password/confirm';

export default function ConfirmPassword() {
    return (
        <>
            <Head title="Confirmar senha" />

            <PasskeyVerify
                routes={{
                    options: confirmOptions(),
                    submit: confirmStore(),
                }}
                label="Confirmar com passkey"
                loadingLabel="Confirmando…"
                separator="ou confirme com a senha"
            />

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="space-y-5"
            >
                {({ processing, errors }) => (
                    <>
                        <Field label="Senha" error={errors.password}>
                            <PasswordInput
                                id="password"
                                name="password"
                                placeholder="Sua senha atual"
                                autoComplete="current-password"
                                autoFocus
                                className="h-11"
                            />
                        </Field>

                        <Button
                            type="submit"
                            size="lg"
                            className="w-full"
                            loading={processing}
                            loadingText="Confirmando…"
                            data-test="confirm-password-button"
                        >
                            <ShieldCheck />
                            Confirmar senha
                        </Button>
                    </>
                )}
            </Form>
        </>
    );
}

ConfirmPassword.layout = {
    title: 'Confirme sua identidade',
    description:
        'Esta é uma área protegida. Confirme sua senha para continuar.',
};
