import { Toaster as Sonner, type ToasterProps } from 'sonner';
import { useAppearance } from '@/hooks/use-appearance';

/**
 * Toaster global. O listener de flash (useFlashToast) fica só no
 * AppWrapper de app.tsx: registrá-lo aqui também duplicava cada toast.
 */
function Toaster({ ...props }: ToasterProps) {
    const { appearance } = useAppearance();

    return (
        <Sonner
            theme={appearance}
            className="toaster group"
            position="bottom-right"
            toastOptions={{
                classNames: {
                    toast: 'rounded-xl! border! shadow-lg! shadow-black/5! font-sans!',
                    title: 'font-semibold!',
                    description: 'text-muted-foreground!',
                },
            }}
            style={
                {
                    '--normal-bg': 'var(--popover)',
                    '--normal-text': 'var(--popover-foreground)',
                    '--normal-border': 'var(--border)',
                    '--border-radius': 'var(--radius)',
                } as React.CSSProperties
            }
            {...props}
        />
    );
}

export { Toaster };
