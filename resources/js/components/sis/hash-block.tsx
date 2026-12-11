import { Check, Copy } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

/** Hash/valor técnico completo em fonte mono, com botão de copiar. */
export function HashBlock({
    value,
    label = 'Hash SHA-256',
    className,
    tone = 'neutral',
}: {
    value: string;
    label?: string;
    className?: string;
    tone?: 'neutral' | 'success' | 'danger';
}) {
    const [copiado, setCopiado] = useState(false);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(value);
            setCopiado(true);
            toast.success(`${label} copiado`);
            setTimeout(() => setCopiado(false), 2000);
        } catch {
            toast.error(
                'Não foi possível copiar. Selecione o texto manualmente.',
            );
        }
    };

    return (
        <div className={className}>
            <p className="text-muted-foreground mb-1 text-xs font-medium tracking-wide uppercase">
                {label}
            </p>
            <div
                className={cn(
                    'flex items-start gap-2 rounded-lg border px-3 py-2',
                    tone === 'success' &&
                        'border-emerald-500/30 bg-emerald-500/5',
                    tone === 'danger' &&
                        'border-destructive/30 bg-destructive/5',
                    tone === 'neutral' && 'bg-muted/50',
                )}
            >
                <code className="min-w-0 flex-1 font-mono text-xs leading-relaxed break-all select-all">
                    {value}
                </code>
                <button
                    type="button"
                    onClick={copiar}
                    aria-label={`Copiar ${label}`}
                    className="text-muted-foreground hover:text-foreground hover:bg-background focus-visible:ring-ring/40 -mr-1 shrink-0 rounded-md p-1 transition-colors outline-none focus-visible:ring-[3px]"
                >
                    {copiado ? (
                        <Check
                            className="size-4 text-emerald-600"
                            aria-hidden
                        />
                    ) : (
                        <Copy className="size-4" aria-hidden />
                    )}
                </button>
            </div>
        </div>
    );
}
