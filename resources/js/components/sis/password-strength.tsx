import { Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Requisitos alinhados a Password::defaults() do AppServiceProvider
 * em produção (mín. 12, maiúsculas/minúsculas, números e símbolos).
 */
const requisitos = [
    {
        rotulo: 'Pelo menos 12 caracteres',
        teste: (s: string) => s.length >= 12,
    },
    {
        rotulo: 'Letras maiúsculas e minúsculas',
        teste: (s: string) => /[a-z]/.test(s) && /[A-Z]/.test(s),
    },
    { rotulo: 'Pelo menos um número', teste: (s: string) => /\d/.test(s) },
    {
        rotulo: 'Pelo menos um símbolo (!@#$…)',
        teste: (s: string) => /[^A-Za-z0-9]/.test(s),
    },
];

const niveis = [
    {
        rotulo: 'Muito fraca',
        cor: 'bg-rose-500',
        texto: 'text-rose-600 dark:text-rose-400',
    },
    {
        rotulo: 'Fraca',
        cor: 'bg-orange-500',
        texto: 'text-orange-600 dark:text-orange-400',
    },
    {
        rotulo: 'Razoável',
        cor: 'bg-amber-500',
        texto: 'text-amber-600 dark:text-amber-400',
    },
    {
        rotulo: 'Boa',
        cor: 'bg-lime-500',
        texto: 'text-lime-700 dark:text-lime-400',
    },
    {
        rotulo: 'Forte',
        cor: 'bg-emerald-500',
        texto: 'text-emerald-600 dark:text-emerald-400',
    },
];

export function forcaDaSenha(senha: string): number {
    if (!senha) {
        return 0;
    }

    const atendidos = requisitos.filter((r) => r.teste(senha)).length;
    const bonus = senha.length >= 16 ? 1 : 0;

    return Math.min(
        4,
        Math.max(senha.length > 0 ? 1 : 0, atendidos + bonus - 1),
    );
}

export function senhaAtendeRequisitos(senha: string): boolean {
    return requisitos.every((r) => r.teste(senha));
}

/** Medidor de força + checklist de requisitos, atualizados a cada tecla. */
export function PasswordStrength({
    password,
    className,
}: {
    password: string;
    className?: string;
}) {
    const forca = forcaDaSenha(password);
    const nivel = niveis[forca];

    return (
        <div className={cn('space-y-3', className)}>
            <div className="space-y-1.5">
                <div className="flex gap-1.5" aria-hidden>
                    {[0, 1, 2, 3].map((indice) => (
                        <span
                            key={indice}
                            className={cn(
                                'h-1.5 flex-1 rounded-full transition-all duration-500',
                                password && indice < forca
                                    ? nivel.cor
                                    : 'bg-muted',
                            )}
                        />
                    ))}
                </div>
                <p className="text-xs" aria-live="polite">
                    <span className="text-muted-foreground">
                        Força da senha:{' '}
                    </span>
                    <span
                        className={cn(
                            'font-semibold',
                            password ? nivel.texto : 'text-muted-foreground',
                        )}
                    >
                        {password ? nivel.rotulo : '—'}
                    </span>
                </p>
            </div>

            <ul
                className="grid gap-1.5 sm:grid-cols-2"
                aria-label="Requisitos da senha"
            >
                {requisitos.map((requisito) => {
                    const ok = requisito.teste(password);

                    return (
                        <li
                            key={requisito.rotulo}
                            className={cn(
                                'flex items-center gap-2 text-xs transition-colors duration-300',
                                ok
                                    ? 'text-emerald-600 dark:text-emerald-400'
                                    : 'text-muted-foreground',
                            )}
                        >
                            <span
                                aria-hidden
                                className={cn(
                                    'flex size-4 shrink-0 items-center justify-center rounded-full transition-all duration-300',
                                    ok
                                        ? 'scale-100 bg-emerald-500 text-white'
                                        : 'bg-muted',
                                )}
                            >
                                {ok ? (
                                    <Check className="size-3" strokeWidth={3} />
                                ) : (
                                    <X className="size-2.5 opacity-50" />
                                )}
                            </span>
                            {requisito.rotulo}
                            <span className="sr-only">
                                {ok ? '(atendido)' : '(pendente)'}
                            </span>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
