import * as Collapsible from '@radix-ui/react-collapsible';
import type { LucideIcon } from 'lucide-react';
import { AlertCircle, CheckCircle2, ChevronDown } from 'lucide-react';
import {
    cloneElement,
    isValidElement,
    useId,
    useState,
    type ComponentProps,
    type ReactElement,
    type ReactNode,
} from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { mascaras, type TipoMascara } from '@/lib/masks';
import { cn } from '@/lib/utils';

/* ------------------------------------------------------------------ */
/* Field                                                               */
/* ------------------------------------------------------------------ */

type FieldProps = {
    label: ReactNode;
    /** Elemento de entrada. Recebe automaticamente id, aria-invalid e aria-describedby. */
    children: ReactElement<Record<string, unknown>>;
    error?: string;
    /** Mensagem de validação positiva (ex.: "CPF válido"). */
    success?: string;
    hint?: ReactNode;
    required?: boolean;
    /** Elemento à direita do rótulo (ex.: link "Esqueceu a senha?"). */
    aside?: ReactNode;
    className?: string;
    id?: string;
};

/**
 * Campo de formulário com rótulo, dica, erro e sucesso inline.
 * Liga o input ao rótulo e às mensagens via id/aria (acessível por padrão).
 */
export function Field({
    label,
    children,
    error,
    success,
    hint,
    required,
    aside,
    className,
    id: idExterno,
}: FieldProps) {
    const gerado = useId();
    const id = idExterno ?? (children.props.id as string | undefined) ?? gerado;
    const idDica = `${id}-dica`;
    const idMensagem = `${id}-mensagem`;

    const descricoes = [
        hint ? idDica : null,
        error || success ? idMensagem : null,
    ]
        .filter(Boolean)
        .join(' ');

    const controle = isValidElement(children)
        ? cloneElement(children, {
              id,
              'aria-invalid': error ? true : undefined,
              'aria-describedby': descricoes || undefined,
              'aria-required': required || undefined,
          })
        : children;

    return (
        <div className={cn('grid gap-2', className)}>
            <div className="flex items-center justify-between gap-2">
                <Label htmlFor={id} className="text-sm font-medium">
                    {label}
                    {required && (
                        <span className="text-destructive ml-0.5" aria-hidden>
                            *
                        </span>
                    )}
                </Label>
                {aside}
            </div>
            {controle}
            {hint && !error && (
                <p id={idDica} className="text-muted-foreground text-xs">
                    {hint}
                </p>
            )}
            {error ? (
                <p
                    id={idMensagem}
                    role="alert"
                    className="animate-in-up text-destructive flex items-start gap-1.5 text-xs font-medium"
                >
                    <AlertCircle
                        className="mt-px size-3.5 shrink-0"
                        aria-hidden
                    />
                    {error}
                </p>
            ) : (
                success && (
                    <p
                        id={idMensagem}
                        className="animate-in-up flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400"
                    >
                        <CheckCircle2
                            className="size-3.5 shrink-0"
                            aria-hidden
                        />
                        {success}
                    </p>
                )
            )}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* FormSection (card sanfonado)                                        */
/* ------------------------------------------------------------------ */

/**
 * Seção de formulário em card, recolhível (acordeão).
 * Mostra o número da etapa, o status de preenchimento e a contagem de erros.
 */
export function FormSection({
    title,
    description,
    icon: Icon,
    step,
    children,
    defaultOpen = true,
    collapsible = true,
    complete = false,
    errorCount = 0,
    className,
}: {
    title: ReactNode;
    description?: ReactNode;
    icon?: LucideIcon;
    step?: number;
    children: ReactNode;
    defaultOpen?: boolean;
    collapsible?: boolean;
    complete?: boolean;
    errorCount?: number;
    className?: string;
}) {
    const [aberto, setAberto] = useState(defaultOpen);
    // Uma seção com erro nunca fica escondida.
    const abertoEfetivo = aberto || errorCount > 0 || !collapsible;

    return (
        <Collapsible.Root
            open={abertoEfetivo}
            onOpenChange={setAberto}
            className={cn(
                'bg-card border-border/70 rounded-2xl border shadow-sm shadow-black/[0.03] transition-shadow duration-300 dark:shadow-none',
                errorCount > 0 &&
                    'border-destructive/40 ring-destructive/10 ring-4',
                className,
            )}
        >
            <Collapsible.Trigger
                disabled={!collapsible}
                className={cn(
                    'group focus-visible:ring-ring/40 flex w-full items-center gap-4 rounded-2xl p-5 text-left outline-none focus-visible:ring-[3px] sm:p-6',
                    collapsible && 'cursor-pointer',
                )}
            >
                <span
                    aria-hidden
                    className={cn(
                        'flex size-10 shrink-0 items-center justify-center rounded-xl text-sm font-semibold transition-colors duration-300',
                        complete
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                            : 'bg-primary/10 text-primary',
                    )}
                >
                    {complete ? (
                        <CheckCircle2 className="size-5" />
                    ) : Icon ? (
                        <Icon className="size-5" />
                    ) : (
                        step
                    )}
                </span>
                <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2">
                        {step !== undefined && (
                            <span className="text-muted-foreground text-xs font-medium">
                                Etapa {step}
                            </span>
                        )}
                        {errorCount > 0 && (
                            <span className="bg-destructive/10 text-destructive rounded-full px-2 py-0.5 text-[11px] font-semibold">
                                {errorCount}{' '}
                                {errorCount === 1 ? 'erro' : 'erros'}
                            </span>
                        )}
                    </span>
                    <span className="text-foreground block text-base font-semibold tracking-tight">
                        {title}
                    </span>
                    {description && (
                        <span className="text-muted-foreground block text-sm">
                            {description}
                        </span>
                    )}
                </span>
                {collapsible && (
                    <ChevronDown
                        aria-hidden
                        className="text-muted-foreground size-5 shrink-0 transition-transform duration-300 group-data-[state=open]:rotate-180"
                    />
                )}
            </Collapsible.Trigger>
            <Collapsible.Content className="data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:animate-in data-[state=open]:fade-in-0 overflow-hidden">
                <div className="border-border/60 border-t px-5 pt-5 pb-6 sm:px-6">
                    {children}
                </div>
            </Collapsible.Content>
        </Collapsible.Root>
    );
}

/** Grade responsiva de campos: 1 coluna no celular, `cols` a partir de sm/lg. */
export function FieldGrid({
    children,
    cols = 2,
    className,
}: {
    children: ReactNode;
    cols?: 1 | 2 | 3 | 4;
    className?: string;
}) {
    return (
        <div
            className={cn(
                'grid gap-5',
                cols === 2 && 'sm:grid-cols-2',
                cols === 3 && 'sm:grid-cols-2 lg:grid-cols-3',
                cols === 4 && 'sm:grid-cols-2 lg:grid-cols-4',
                className,
            )}
        >
            {children}
        </div>
    );
}

/* ------------------------------------------------------------------ */
/* MaskedInput                                                         */
/* ------------------------------------------------------------------ */

/**
 * Input com máscara (CPF, CNPJ, telefone, CEP, número).
 * Controlado: `value` e `onValueChange` trabalham com o texto já formatado.
 */
export function MaskedInput({
    mask,
    value,
    onValueChange,
    onChange,
    ...props
}: Omit<ComponentProps<typeof Input>, 'value'> & {
    mask: TipoMascara;
    value: string;
    onValueChange: (valor: string) => void;
}) {
    const config = mascaras[mask];

    return (
        <Input
            {...props}
            value={value}
            inputMode={config.inputMode}
            maxLength={config.maxLength}
            onChange={(evento) => {
                onValueChange(config.formatar(evento.target.value));
                onChange?.(evento);
            }}
        />
    );
}
