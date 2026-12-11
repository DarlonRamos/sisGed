import { Circle, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { corSolidaDoTom, type Tom } from '@/lib/status';
import { cn } from '@/lib/utils';

export type ItemLinhaDoTempo = {
    id: string | number;
    title: ReactNode;
    description?: ReactNode;
    /** Data, autor etc. (linha menor abaixo do título). */
    meta?: ReactNode;
    icon?: LucideIcon;
    tone?: Tom;
};

/** Linha do tempo vertical (histórico de pedidos, editais, auditoria). */
export function Timeline({
    items,
    className,
    empty,
}: {
    items: ItemLinhaDoTempo[];
    className?: string;
    empty?: ReactNode;
}) {
    if (items.length === 0) {
        return (
            <p className="text-muted-foreground text-sm">
                {empty ?? 'Nenhum evento registrado.'}
            </p>
        );
    }

    return (
        <ol className={cn('relative space-y-5', className)}>
            {items.map((item, indice) => {
                const Icone = item.icon ?? Circle;

                return (
                    <li key={item.id} className="relative flex gap-3">
                        {indice < items.length - 1 && (
                            <span
                                className="bg-border absolute top-9 bottom-[-1.25rem] left-4 w-px -translate-x-1/2"
                                aria-hidden
                            />
                        )}
                        <span
                            className={cn(
                                'ring-background relative z-10 flex size-8 shrink-0 items-center justify-center rounded-full ring-4',
                                corSolidaDoTom[item.tone ?? 'neutral'],
                            )}
                        >
                            <Icone className="size-4" aria-hidden />
                        </span>
                        <div className="min-w-0 flex-1 pt-1">
                            <p className="text-sm leading-tight font-medium">
                                {item.title}
                            </p>
                            {item.meta && (
                                <p className="text-muted-foreground mt-0.5 text-xs">
                                    {item.meta}
                                </p>
                            )}
                            {item.description && (
                                <div className="text-muted-foreground mt-1.5 text-sm whitespace-pre-line">
                                    {item.description}
                                </div>
                            )}
                        </div>
                    </li>
                );
            })}
        </ol>
    );
}
