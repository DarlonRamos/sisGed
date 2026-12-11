import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * Indicador de etapas (fluxos passo a passo: recuperação de senha, upload...).
 * `current` começa em 0. Etapas anteriores aparecem concluídas.
 */
export function Stepper({
    steps,
    current,
    className,
}: {
    steps: string[];
    current: number;
    className?: string;
}) {
    return (
        <ol
            className={cn('flex items-center gap-2', className)}
            aria-label={
                current >= steps.length
                    ? 'Todas as etapas concluídas'
                    : `Etapa ${current + 1} de ${steps.length}`
            }
        >
            {steps.map((rotulo, indice) => {
                const concluida = indice < current;
                const atual = indice === current;

                return (
                    <li
                        key={rotulo}
                        className="flex flex-1 items-center gap-2 last:flex-none"
                        aria-current={atual ? 'step' : undefined}
                    >
                        <span className="flex items-center gap-2">
                            <span
                                className={cn(
                                    'flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ring-1 transition-all duration-500',
                                    concluida &&
                                        'bg-primary text-primary-foreground ring-primary',
                                    atual &&
                                        'bg-primary/10 text-primary ring-primary shadow-primary/30 shadow-[0_0_0_4px]',
                                    !concluida &&
                                        !atual &&
                                        'bg-muted text-muted-foreground ring-border',
                                )}
                            >
                                {concluida ? (
                                    <Check
                                        className="size-3.5"
                                        strokeWidth={3}
                                        aria-hidden
                                    />
                                ) : (
                                    indice + 1
                                )}
                            </span>
                            <span
                                className={cn(
                                    'hidden text-xs font-medium whitespace-nowrap sm:inline',
                                    atual
                                        ? 'text-foreground'
                                        : 'text-muted-foreground',
                                )}
                            >
                                {rotulo}
                            </span>
                            <span className="sr-only">
                                {concluida
                                    ? ' (concluída)'
                                    : atual
                                      ? ' (atual)'
                                      : ''}
                            </span>
                        </span>
                        {indice < steps.length - 1 && (
                            <span
                                aria-hidden
                                className="bg-border relative h-0.5 flex-1 overflow-hidden rounded-full"
                            >
                                <span
                                    className={cn(
                                        'bg-primary absolute inset-y-0 left-0 rounded-full transition-all duration-700 ease-out',
                                        concluida ? 'w-full' : 'w-0',
                                    )}
                                />
                            </span>
                        )}
                    </li>
                );
            })}
        </ol>
    );
}
