import { Form } from '@inertiajs/react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useRef } from 'react';
import ProfileController from '@/actions/App/Http/Controllers/Settings/ProfileController';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function DeleteUser() {
    const passwordInput = useRef<HTMLInputElement>(null);

    return (
        <section
            className="border-destructive/25 bg-destructive/[0.03] space-y-4 rounded-2xl border p-5 sm:p-6"
            aria-labelledby="titulo-excluir-conta"
        >
            <div className="flex items-start gap-3">
                <span className="bg-destructive/10 text-destructive flex size-9 shrink-0 items-center justify-center rounded-lg">
                    <AlertTriangle className="size-4.5" aria-hidden />
                </span>
                <div>
                    <h2 id="titulo-excluir-conta" className="font-semibold">
                        Excluir conta
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Remove sua conta de acesso. Os registros de auditoria em
                        seu nome são mantidos, como exige a lei. Esta ação não
                        pode ser desfeita.
                    </p>
                </div>
            </div>

            <Dialog>
                <DialogTrigger asChild>
                    <Button
                        variant="destructive"
                        data-test="delete-user-button"
                    >
                        <Trash2 />
                        Excluir conta
                    </Button>
                </DialogTrigger>
                <DialogContent>
                    <DialogTitle>
                        Tem certeza de que deseja excluir sua conta?
                    </DialogTitle>
                    <DialogDescription>
                        Depois de excluída, a conta não pode ser recuperada.
                        Digite sua senha para confirmar.
                    </DialogDescription>

                    <Form
                        {...ProfileController.destroy.form()}
                        options={{ preserveScroll: true }}
                        onError={() => passwordInput.current?.focus()}
                        resetOnSuccess
                        className="space-y-6"
                    >
                        {({ resetAndClearErrors, processing, errors }) => (
                            <>
                                <div className="grid gap-2">
                                    <Label
                                        htmlFor="password"
                                        className="sr-only"
                                    >
                                        Senha
                                    </Label>
                                    <PasswordInput
                                        id="password"
                                        name="password"
                                        ref={passwordInput}
                                        placeholder="Sua senha"
                                        autoComplete="current-password"
                                        aria-invalid={
                                            errors.password ? true : undefined
                                        }
                                    />
                                    <InputError message={errors.password} />
                                </div>

                                <DialogFooter className="gap-2">
                                    <DialogClose asChild>
                                        <Button
                                            variant="secondary"
                                            onClick={() =>
                                                resetAndClearErrors()
                                            }
                                        >
                                            Cancelar
                                        </Button>
                                    </DialogClose>
                                    <Button
                                        type="submit"
                                        variant="destructive"
                                        loading={processing}
                                        loadingText="Excluindo…"
                                        data-test="confirm-delete-user-button"
                                    >
                                        Excluir conta
                                    </Button>
                                </DialogFooter>
                            </>
                        )}
                    </Form>
                </DialogContent>
            </Dialog>
        </section>
    );
}
