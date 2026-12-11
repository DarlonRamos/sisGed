import type { LucideIcon } from 'lucide-react';
import { AlertTriangle } from 'lucide-react';
import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

/**
 * Diálogo de confirmação para ações sensíveis (excluir, publicar, revogar...).
 * `loading` mantém o diálogo aberto com o spinner no botão de confirmar.
 */
export function ConfirmDialog({
    open,
    onOpenChange,
    title,
    description,
    confirmLabel = 'Confirmar',
    cancelLabel = 'Cancelar',
    onConfirm,
    loading = false,
    tone = 'default',
    icon: Icon = AlertTriangle,
    children,
}: {
    open: boolean;
    onOpenChange: (aberto: boolean) => void;
    title: ReactNode;
    description?: ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
    loading?: boolean;
    tone?: 'default' | 'destructive';
    icon?: LucideIcon;
    /** Conteúdo extra (ex.: campo de justificativa). */
    children?: ReactNode;
}) {
    return (
        <Dialog
            open={open}
            onOpenChange={(aberto) => !loading && onOpenChange(aberto)}
        >
            <DialogContent className="sm:max-w-md">
                <DialogHeader className="items-center text-center sm:items-start sm:text-left">
                    <div
                        aria-hidden
                        className={cn(
                            'mb-2 flex size-12 items-center justify-center rounded-2xl',
                            tone === 'destructive'
                                ? 'bg-destructive/10 text-destructive'
                                : 'bg-primary/10 text-primary',
                        )}
                    >
                        <Icon className="size-6" />
                    </div>
                    <DialogTitle className="text-lg">{title}</DialogTitle>
                    {description && (
                        <DialogDescription>{description}</DialogDescription>
                    )}
                </DialogHeader>
                {children}
                <DialogFooter className="gap-2">
                    <Button
                        variant="outline"
                        onClick={() => onOpenChange(false)}
                        disabled={loading}
                    >
                        {cancelLabel}
                    </Button>
                    <Button
                        variant={
                            tone === 'destructive' ? 'destructive' : 'default'
                        }
                        onClick={onConfirm}
                        loading={loading}
                    >
                        {confirmLabel}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
