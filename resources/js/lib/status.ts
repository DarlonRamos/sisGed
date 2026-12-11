import type { LucideIcon } from 'lucide-react';
import {
    Archive,
    CalendarPlus,
    Ban,
    BadgeCheck,
    CheckCircle2,
    CircleDashed,
    Clock,
    Download,
    Eye,
    FilePlus2,
    FileSignature,
    Flame,
    Gavel,
    Globe,
    Hourglass,
    Lock,
    Megaphone,
    MessageSquareReply,
    PenLine,
    RefreshCw,
    ScanLine,
    ShieldAlert,
    ShieldCheck,
    Tags,
    Undo2,
    XCircle,
} from 'lucide-react';

/**
 * Registro central de status do domínio.
 *
 * Toda pílula de status do sistema passa por aqui: o mesmo status tem
 * sempre o mesmo rótulo, a mesma cor e o mesmo ícone, em qualquer tela.
 * Para um status novo, adicione-o ao grupo correspondente.
 */

export type Tom =
    | 'neutral'
    | 'primary'
    | 'info'
    | 'success'
    | 'warning'
    | 'danger'
    | 'violet';

export type DefinicaoStatus = {
    rotulo: string;
    tom: Tom;
    icone?: LucideIcon;
    descricao?: string;
};

export type Grupo = Record<string, DefinicaoStatus>;

export const statusDocumento: Grupo = {
    PENDENTE: { rotulo: 'Pendente', tom: 'warning', icone: CircleDashed },
    DIGITALIZADO: { rotulo: 'Digitalizado', tom: 'info', icone: ScanLine },
    ASSINADO: { rotulo: 'Assinado', tom: 'success', icone: BadgeCheck },
    ELIMINADO: { rotulo: 'Papel eliminado', tom: 'danger', icone: Flame },
};

export const destinacaoFinal: Grupo = {
    GUARDA_PERMANENTE: {
        rotulo: 'Guarda permanente',
        tom: 'violet',
        icone: Archive,
        descricao: 'O papel original nunca pode ser eliminado.',
    },
    GUARDA_TEMPORARIA: {
        rotulo: 'Guarda temporária',
        tom: 'neutral',
        icone: Hourglass,
        descricao: 'O papel pode ser eliminado após o prazo da TTD.',
    },
    ELIMINACAO: {
        rotulo: 'Eliminação',
        tom: 'warning',
        icone: Flame,
        descricao: 'O papel pode ser eliminado após o prazo da TTD.',
    },
};

export const statusEdital: Grupo = {
    RASCUNHO: { rotulo: 'Rascunho', tom: 'neutral', icone: PenLine },
    PUBLICADO: { rotulo: 'Publicado', tom: 'info', icone: Megaphone },
    ATA_REGISTRADA: { rotulo: 'Ata registrada', tom: 'violet', icone: Gavel },
    CONCLUIDO: { rotulo: 'Concluído', tom: 'success', icone: CheckCircle2 },
    CANCELADO: { rotulo: 'Cancelado', tom: 'danger', icone: Ban },
};

export const statusImpugnacao: Grupo = {
    PENDENTE: { rotulo: 'Pendente', tom: 'warning', icone: Clock },
    DEFERIDA: { rotulo: 'Deferida', tom: 'success', icone: CheckCircle2 },
    INDEFERIDA: { rotulo: 'Indeferida', tom: 'danger', icone: XCircle },
};

export const statusPedidoEsic: Grupo = {
    RECEBIDO: { rotulo: 'Recebido', tom: 'info', icone: CircleDashed },
    EM_ANALISE: { rotulo: 'Em análise', tom: 'warning', icone: Hourglass },
    RESPONDIDO: {
        rotulo: 'Respondido',
        tom: 'success',
        icone: MessageSquareReply,
    },
    NEGADO: { rotulo: 'Negado', tom: 'danger', icone: XCircle },
    CANCELADO: { rotulo: 'Cancelado', tom: 'neutral', icone: Ban },
};

export const sigiloPedido: Grupo = {
    PUBLICO: { rotulo: 'Público', tom: 'success', icone: Globe },
    RESTRITO: { rotulo: 'Restrito', tom: 'warning', icone: Lock },
};

/** Eventos do histórico de um pedido e-SIC. */
export const eventoPedidoEsic: Grupo = {
    CRIADO: { rotulo: 'Pedido registrado', tom: 'primary', icone: FilePlus2 },
    CLASSIFICADO: { rotulo: 'Pedido classificado', tom: 'violet', icone: Tags },
    PRORROGADO: {
        rotulo: 'Prazo prorrogado',
        tom: 'warning',
        icone: CalendarPlus,
    },
    RESPONDIDO: {
        rotulo: 'Pedido respondido',
        tom: 'success',
        icone: MessageSquareReply,
    },
    NEGADO: { rotulo: 'Pedido negado', tom: 'danger', icone: XCircle },
};

export const statusAssinatura: Grupo = {
    ASSINADA: { rotulo: 'Assinada', tom: 'success', icone: ShieldCheck },
    INVALIDA: { rotulo: 'Inválida', tom: 'danger', icone: ShieldAlert },
    REVOGADA: { rotulo: 'Revogada', tom: 'neutral', icone: Undo2 },
};

export const acaoAuditoria: Grupo = {
    CRIOU: { rotulo: 'Criou', tom: 'primary', icone: FilePlus2 },
    VISUALIZOU: { rotulo: 'Visualizou', tom: 'violet', icone: Eye },
    BAIXOU: { rotulo: 'Baixou', tom: 'info', icone: Download },
    VERIFICOU: { rotulo: 'Verificou', tom: 'warning', icone: ShieldCheck },
    PERIODICA: {
        rotulo: 'Verificação periódica',
        tom: 'warning',
        icone: RefreshCw,
    },
    ASSINOU: { rotulo: 'Assinou', tom: 'success', icone: FileSignature },
    REVOGOU: { rotulo: 'Revogou', tom: 'neutral', icone: Undo2 },
    ELIMINOU: { rotulo: 'Eliminou', tom: 'danger', icone: Flame },
};

export function resolverStatus(
    grupo: Grupo,
    valor: string | null | undefined,
): DefinicaoStatus {
    if (!valor) {
        return { rotulo: '—', tom: 'neutral' };
    }

    return (
        grupo[valor] ?? {
            // Status desconhecido: mostra o valor legível em vez de quebrar.
            rotulo: valor
                .toLowerCase()
                .replace(/_/g, ' ')
                .replace(/^\w/, (c) => c.toUpperCase()),
            tom: 'neutral',
        }
    );
}

/** Opções { valor, rotulo } de um grupo, para selects e pílulas de filtro. */
export function opcoesDe(
    grupo: Grupo,
): Array<{ valor: string; rotulo: string }> {
    return Object.entries(grupo).map(([valor, definicao]) => ({
        valor,
        rotulo: definicao.rotulo,
    }));
}

/** Classes de cor por tom, com contraste AA em light e dark. */
export const classesDoTom: Record<Tom, string> = {
    neutral:
        'bg-slate-100 text-slate-700 ring-slate-500/15 dark:bg-slate-400/10 dark:text-slate-300 dark:ring-slate-400/20',
    primary:
        'bg-indigo-50 text-indigo-700 ring-indigo-600/15 dark:bg-indigo-400/10 dark:text-indigo-300 dark:ring-indigo-400/25',
    info: 'bg-sky-50 text-sky-700 ring-sky-600/15 dark:bg-sky-400/10 dark:text-sky-300 dark:ring-sky-400/25',
    success:
        'bg-emerald-50 text-emerald-700 ring-emerald-600/15 dark:bg-emerald-400/10 dark:text-emerald-300 dark:ring-emerald-400/25',
    warning:
        'bg-amber-50 text-amber-800 ring-amber-600/20 dark:bg-amber-400/10 dark:text-amber-300 dark:ring-amber-400/25',
    danger: 'bg-rose-50 text-rose-700 ring-rose-600/15 dark:bg-rose-400/10 dark:text-rose-300 dark:ring-rose-400/25',
    violet: 'bg-violet-50 text-violet-700 ring-violet-600/15 dark:bg-violet-400/10 dark:text-violet-300 dark:ring-violet-400/25',
};

/** Cor sólida do tom (ícones de cards de métrica, pontos de legenda). */
export const corSolidaDoTom: Record<Tom, string> = {
    neutral: 'text-slate-500 bg-slate-500/10 dark:text-slate-300',
    primary: 'text-indigo-600 bg-indigo-500/10 dark:text-indigo-300',
    info: 'text-sky-600 bg-sky-500/10 dark:text-sky-300',
    success: 'text-emerald-600 bg-emerald-500/10 dark:text-emerald-300',
    warning: 'text-amber-600 bg-amber-500/10 dark:text-amber-300',
    danger: 'text-rose-600 bg-rose-500/10 dark:text-rose-300',
    violet: 'text-violet-600 bg-violet-500/10 dark:text-violet-300',
};
