import { Link, useForm } from '@inertiajs/react';
import {
    Archive,
    BookOpen,
    Clock,
    Save,
    ShieldCheck,
    Trash2,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { Field, FieldGrid, FormSection } from '@/components/sis/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { pluralizar } from '@/lib/format';
import { cn } from '@/lib/utils';

export type DadosTtd = {
    tipo_documental: string;
    prazo_guarda_corrente: number;
    prazo_guarda_intermediaria: number;
    destinacao_final: 'GUARDA_PERMANENTE' | 'ELIMINACAO';
    base_legal: string;
    observacoes: string;
};

const TIPOS_SUGERIDOS = [
    'Processo Administrativo',
    'Contrato',
    'Nota Fiscal',
    'Ofício',
    'Memorando',
    'Portaria',
    'Resolução',
    'Ata de Reunião',
    'Relatório',
];

const DESTINACOES = [
    {
        valor: 'ELIMINACAO' as const,
        titulo: 'Eliminação',
        descricao:
            'O papel pode ser destruído após os prazos, mediante edital e aprovação da Comissão de Avaliação.',
        icone: Trash2,
        cor: 'peer-checked:border-rose-500 peer-checked:bg-rose-500/5 peer-checked:[&_.icone]:bg-rose-500 peer-checked:[&_.icone]:text-white',
    },
    {
        valor: 'GUARDA_PERMANENTE' as const,
        titulo: 'Guarda permanente',
        descricao:
            'Valor histórico ou probatório: o original nunca pode ser eliminado.',
        icone: ShieldCheck,
        cor: 'peer-checked:border-emerald-500 peer-checked:bg-emerald-500/5 peer-checked:[&_.icone]:bg-emerald-500 peer-checked:[&_.icone]:text-white',
    },
];

/** Formulário compartilhado por "Nova TTD" e "Editar TTD". */
export function TtdForm({
    inicial,
    metodo,
    url,
    rotuloEnviar,
}: {
    inicial: DadosTtd;
    metodo: 'post' | 'put';
    url: string;
    rotuloEnviar: string;
}) {
    const { data, setData, submit, processing, errors, clearErrors } =
        useForm<DadosTtd>(inicial);

    const total = data.prazo_guarda_corrente + data.prazo_guarda_intermediaria;
    const pctCorrente =
        total > 0 ? (data.prazo_guarda_corrente / total) * 100 : 50;

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        submit(metodo, url, {
            preserveScroll: true,
            onError: () => toast.error('Revise os campos destacados.'),
        });
    };

    const alterarPrazo = (
        campo: 'prazo_guarda_corrente' | 'prazo_guarda_intermediaria',
        valor: string,
    ) => {
        const numero = Math.min(100, Math.max(0, parseInt(valor, 10) || 0));
        setData(campo, numero);
        clearErrors(campo);
    };

    return (
        <form onSubmit={enviar} noValidate className="space-y-5">
            <FormSection
                step={1}
                icon={Archive}
                title="Identificação"
                description="Qual tipo documental esta tabela vai reger?"
                complete={
                    data.tipo_documental.trim().length > 0 &&
                    !errors.tipo_documental
                }
                errorCount={errors.tipo_documental ? 1 : 0}
            >
                <div className="space-y-3">
                    <Field
                        label="Tipo documental"
                        required
                        error={errors.tipo_documental}
                        hint="Cada tipo documental pode ter apenas uma TTD."
                    >
                        <Input
                            list="tipos-sugeridos"
                            maxLength={255}
                            value={data.tipo_documental}
                            placeholder="Ex.: Processo Administrativo"
                            onChange={(e) => {
                                setData('tipo_documental', e.target.value);
                                clearErrors('tipo_documental');
                            }}
                        />
                    </Field>
                    <datalist id="tipos-sugeridos">
                        {TIPOS_SUGERIDOS.map((tipo) => (
                            <option key={tipo} value={tipo} />
                        ))}
                    </datalist>
                    <div
                        className="flex flex-wrap gap-1.5"
                        aria-label="Sugestões de tipo documental"
                    >
                        {TIPOS_SUGERIDOS.filter(
                            (t) => t !== data.tipo_documental,
                        )
                            .slice(0, 6)
                            .map((tipo) => (
                                <button
                                    key={tipo}
                                    type="button"
                                    onClick={() =>
                                        setData('tipo_documental', tipo)
                                    }
                                    className="bg-muted/60 hover:bg-primary/10 hover:text-primary focus-visible:ring-ring/40 rounded-full px-2.5 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]"
                                >
                                    {tipo}
                                </button>
                            ))}
                    </div>
                </div>
            </FormSection>

            <FormSection
                step={2}
                icon={Clock}
                title="Prazos de guarda"
                description="Tempo, em anos, que o documento permanece em cada fase."
                complete={
                    !errors.prazo_guarda_corrente &&
                    !errors.prazo_guarda_intermediaria
                }
                errorCount={
                    [
                        errors.prazo_guarda_corrente,
                        errors.prazo_guarda_intermediaria,
                    ].filter(Boolean).length
                }
            >
                <div className="space-y-5">
                    <FieldGrid>
                        <Field
                            label="Fase corrente (anos)"
                            required
                            error={errors.prazo_guarda_corrente}
                            hint="Na repartição de origem."
                        >
                            <Input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={100}
                                value={data.prazo_guarda_corrente}
                                onChange={(e) =>
                                    alterarPrazo(
                                        'prazo_guarda_corrente',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                        <Field
                            label="Fase intermediária (anos)"
                            required
                            error={errors.prazo_guarda_intermediaria}
                            hint="No arquivo intermediário."
                        >
                            <Input
                                type="number"
                                inputMode="numeric"
                                min={0}
                                max={100}
                                value={data.prazo_guarda_intermediaria}
                                onChange={(e) =>
                                    alterarPrazo(
                                        'prazo_guarda_intermediaria',
                                        e.target.value,
                                    )
                                }
                            />
                        </Field>
                    </FieldGrid>

                    <div
                        className="bg-muted/40 rounded-xl border p-4"
                        aria-live="polite"
                    >
                        <div className="mb-2 flex items-baseline justify-between text-sm">
                            <span className="text-muted-foreground">
                                Ciclo de vida total
                            </span>
                            <span className="text-lg font-semibold tabular-nums">
                                {pluralizar(total, 'ano', 'anos')}
                            </span>
                        </div>
                        <div
                            className="flex h-2.5 overflow-hidden rounded-full"
                            aria-hidden
                        >
                            <div
                                className="bg-primary transition-all duration-500"
                                style={{ width: `${pctCorrente}%` }}
                            />
                            <div
                                className="bg-violet-400 transition-all duration-500"
                                style={{ width: `${100 - pctCorrente}%` }}
                            />
                        </div>
                        <div className="text-muted-foreground mt-2 flex justify-between text-xs">
                            <span className="flex items-center gap-1.5">
                                <span className="bg-primary size-2 rounded-full" />{' '}
                                Corrente: {data.prazo_guarda_corrente}
                            </span>
                            <span className="flex items-center gap-1.5">
                                <span className="size-2 rounded-full bg-violet-400" />{' '}
                                Intermediária: {data.prazo_guarda_intermediaria}
                            </span>
                        </div>
                    </div>
                </div>
            </FormSection>

            <FormSection
                step={3}
                icon={ShieldCheck}
                title="Destinação final"
                description="O que acontece com o papel depois dos prazos."
                complete
                errorCount={errors.destinacao_final ? 1 : 0}
            >
                <fieldset>
                    <legend className="sr-only">Destinação final</legend>
                    <div className="grid gap-3 sm:grid-cols-2">
                        {DESTINACOES.map((opcao) => (
                            <label
                                key={opcao.valor}
                                className="relative cursor-pointer"
                            >
                                <input
                                    type="radio"
                                    name="destinacao_final"
                                    value={opcao.valor}
                                    checked={
                                        data.destinacao_final === opcao.valor
                                    }
                                    onChange={() =>
                                        setData('destinacao_final', opcao.valor)
                                    }
                                    className="peer sr-only"
                                />
                                <span
                                    className={cn(
                                        'border-border hover:border-primary/40 peer-focus-visible:ring-ring/40 flex h-full gap-3 rounded-xl border-2 p-4 transition-all duration-300 peer-focus-visible:ring-[3px]',
                                        opcao.cor,
                                    )}
                                >
                                    <span className="icone bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors">
                                        <opcao.icone
                                            className="size-4.5"
                                            aria-hidden
                                        />
                                    </span>
                                    <span>
                                        <span className="block font-semibold">
                                            {opcao.titulo}
                                        </span>
                                        <span className="text-muted-foreground mt-0.5 block text-xs leading-relaxed">
                                            {opcao.descricao}
                                        </span>
                                    </span>
                                </span>
                            </label>
                        ))}
                    </div>
                    {errors.destinacao_final && (
                        <p
                            role="alert"
                            className="text-destructive mt-2 text-xs font-medium"
                        >
                            {errors.destinacao_final}
                        </p>
                    )}
                </fieldset>
            </FormSection>

            <FormSection
                step={4}
                icon={BookOpen}
                title="Informações complementares"
                description="Fundamentação legal e observações (opcional)."
                defaultOpen={Boolean(data.base_legal || data.observacoes)}
                errorCount={
                    [errors.base_legal, errors.observacoes].filter(Boolean)
                        .length
                }
            >
                <div className="space-y-5">
                    <Field
                        label="Base legal"
                        error={errors.base_legal}
                        hint="Norma que fundamenta esta TTD."
                    >
                        <Input
                            maxLength={255}
                            value={data.base_legal}
                            placeholder="Ex.: Lei nº 8.159/1991; Resolução CONARQ nº 14/2001"
                            onChange={(e) =>
                                setData('base_legal', e.target.value)
                            }
                        />
                    </Field>
                    <Field label="Observações" error={errors.observacoes}>
                        <Textarea
                            rows={3}
                            value={data.observacoes}
                            placeholder="Informações adicionais relevantes…"
                            onChange={(e) =>
                                setData('observacoes', e.target.value)
                            }
                        />
                    </Field>
                </div>
            </FormSection>

            <div className="bg-background/80 sticky bottom-0 z-10 -mx-1 flex flex-col-reverse gap-2 border-t px-1 py-4 backdrop-blur sm:flex-row sm:justify-end">
                <Button type="button" variant="ghost" asChild>
                    <Link href="/ttd">Cancelar</Link>
                </Button>
                <Button
                    type="submit"
                    loading={processing}
                    loadingText="Salvando…"
                >
                    <Save />
                    {rotuloEnviar}
                </Button>
            </div>
        </form>
    );
}
