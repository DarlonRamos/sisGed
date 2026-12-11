import type { LucideIcon } from 'lucide-react';
import { Check, Monitor, Moon, Sun } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';
import { cn } from '@/lib/utils';

const opcoes: {
    value: Appearance;
    icon: LucideIcon;
    label: string;
    preview: string;
}[] = [
    { value: 'light', icon: Sun, label: 'Claro', preview: 'bg-white' },
    { value: 'dark', icon: Moon, label: 'Escuro', preview: 'bg-slate-900' },
    {
        value: 'system',
        icon: Monitor,
        label: 'Sistema',
        preview: 'bg-gradient-to-r from-white from-50% to-slate-900 to-50%',
    },
];

/** Seletor de tema com miniatura de cada opção (grupo de rádio acessível). */
export default function AppearanceToggleTab({
    className = '',
    ...props
}: HTMLAttributes<HTMLDivElement>) {
    const { appearance, updateAppearance } = useAppearance();

    return (
        <div
            role="radiogroup"
            aria-label="Tema"
            className={cn('grid grid-cols-3 gap-3', className)}
            {...props}
        >
            {opcoes.map(({ value, icon: Icon, label, preview }) => {
                const ativo = appearance === value;

                return (
                    <button
                        key={value}
                        type="button"
                        role="radio"
                        aria-checked={ativo}
                        onClick={() => updateAppearance(value)}
                        className={cn(
                            'group focus-visible:ring-ring/40 relative rounded-2xl border-2 p-2 text-left transition-all duration-300 outline-none focus-visible:ring-[3px]',
                            ativo
                                ? 'border-primary shadow-lg shadow-indigo-500/10'
                                : 'hover:border-primary/40 border-border',
                        )}
                    >
                        <span
                            className={cn(
                                'block h-20 overflow-hidden rounded-xl border',
                                preview,
                            )}
                            aria-hidden
                        >
                            <span className="flex h-full gap-1.5 p-2">
                                <span className="w-1/4 rounded-md bg-slate-400/30" />
                                <span className="flex flex-1 flex-col gap-1.5">
                                    <span className="h-2 w-2/3 rounded bg-indigo-500/70" />
                                    <span className="h-2 w-full rounded bg-slate-400/30" />
                                    <span className="h-2 w-5/6 rounded bg-slate-400/30" />
                                </span>
                            </span>
                        </span>
                        <span className="mt-2 flex items-center gap-1.5 px-1 text-sm font-medium">
                            <Icon className="size-4" aria-hidden />
                            {label}
                            {ativo && (
                                <Check
                                    className="text-primary ml-auto size-4"
                                    aria-hidden
                                />
                            )}
                        </span>
                    </button>
                );
            })}
        </div>
    );
}
