import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/**
 * Estado vazio amigável: ícone em destaque, título, explicação e ação.
 * Use `variant="search"` quando a lista está vazia por causa de filtros.
 */
export function EmptyState({
    icon: Icon = Inbox,
    title,
    description,
    action,
    className,
    compact = false,
}: {
    icon?: LucideIcon;
    title: ReactNode;
    description?: ReactNode;
    action?: ReactNode;
    className?: string;
    compact?: boolean;
}) {
    return (
        <div
            role="status"
            className={cn(
                'flex flex-col items-center justify-center text-center',
                compact ? 'gap-3 px-4 py-8' : 'gap-4 px-6 py-16',
                className,
            )}
        >
            <div aria-hidden className="relative">
                <div className="bg-primary/10 absolute inset-0 scale-150 rounded-full blur-2xl" />
                <div className="bg-card ring-border relative flex size-16 items-center justify-center rounded-2xl shadow-sm ring-1">
                    <Icon className="text-primary size-7" strokeWidth={1.75} />
                </div>
            </div>
            <div className="max-w-sm space-y-1">
                <h3 className="text-foreground text-base font-semibold">
                    {title}
                </h3>
                {description && (
                    <p className="text-muted-foreground text-sm text-pretty">
                        {description}
                    </p>
                )}
            </div>
            {action && (
                <div className="flex flex-wrap justify-center gap-2 pt-1">
                    {action}
                </div>
            )}
        </div>
    );
}
