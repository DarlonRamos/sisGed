import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import {
    classesDoTom,
    resolverStatus,
    type DefinicaoStatus,
    type Tom,
} from '@/lib/status';
import { cn } from '@/lib/utils';

type Props = {
    className?: string;
    size?: 'sm' | 'md';
    /** Oculta o ícone (ex.: em tabelas muito densas). */
    semIcone?: boolean;
} & (
    | {
          /** Grupo do registro central (lib/status.ts) + valor vindo do backend. */
          grupo: Record<string, DefinicaoStatus>;
          valor: string | null | undefined;
          tom?: never;
          children?: never;
          icone?: never;
      }
    | {
          grupo?: never;
          valor?: never;
          tom: Tom;
          children: ReactNode;
          icone?: LucideIcon;
      }
);

/**
 * Pílula de status com cor, ícone e rótulo padronizados.
 *
 *   <StatusPill grupo={statusDocumento} valor={doc.status} />
 *   <StatusPill tom="success" icone={Check}>Íntegro</StatusPill>
 */
export function StatusPill(props: Props) {
    const { className, size = 'md', semIcone = false } = props;

    const definicao: DefinicaoStatus = props.grupo
        ? resolverStatus(props.grupo, props.valor)
        : { rotulo: '', tom: props.tom, icone: props.icone };

    const Icone = semIcone ? undefined : definicao.icone;

    return (
        <span
            className={cn(
                'inline-flex w-fit shrink-0 items-center gap-1 rounded-full font-medium whitespace-nowrap ring-1 ring-inset',
                size === 'sm'
                    ? 'px-2 py-0.5 text-[11px]'
                    : 'px-2.5 py-1 text-xs',
                classesDoTom[definicao.tom],
                className,
            )}
            title={definicao.descricao}
        >
            {Icone && (
                <Icone
                    aria-hidden
                    className={size === 'sm' ? 'size-3' : 'size-3.5'}
                />
            )}
            {props.grupo ? definicao.rotulo : props.children}
        </span>
    );
}
