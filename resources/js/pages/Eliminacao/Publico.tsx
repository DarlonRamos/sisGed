import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    CalendarClock,
    CalendarDays,
    FileStack,
    FileText,
    Gavel,
    Lock,
    Send,
} from 'lucide-react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import { Callout } from '@/components/sis/callout';
import { Field, FieldGrid, MaskedInput } from '@/components/sis/form';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import LaiLayout from '@/layouts/lai-layout';
import { cpfValido } from '@/lib/masks';
import { statusEdital } from '@/lib/status';
import { cn } from '@/lib/utils';

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    descricao: string | null;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    status: string;
}

interface Documento {
    id: number;
    titulo: string;
    tipo_documental: string;
}

interface Props {
    edital: Edital;
    documentos: Documento[];
    aberto_para_impugnacao: boolean;
}

const LIMITE_JUSTIFICATIVA = 5000;

export default function Publico({
    edital,
    documentos,
    aberto_para_impugnacao,
}: Props) {
    return (
        <LaiLayout>
            <Head title={`Edital ${edital.numero}`} />

            <div className="animate-in-up mx-auto max-w-4xl space-y-6 px-4 py-8 sm:py-12">
                <div>
                    <Link
                        href="/editais"
                        className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 text-sm transition-colors"
                    >
                        <ArrowLeft className="size-4" aria-hidden />
                        Todos os editais
                    </Link>
                    <div className="mt-3 flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h1 className="font-mono text-2xl font-bold tracking-tight sm:text-3xl">
                                {edital.numero}
                            </h1>
                            <p className="text-muted-foreground mt-1">
                                {edital.titulo}
                            </p>
                        </div>
                        {aberto_para_impugnacao ? (
                            <StatusPill tom="warning" icone={Gavel}>
                                Aberto para impugnação
                            </StatusPill>
                        ) : (
                            <StatusPill
                                grupo={statusEdital}
                                valor={edital.status}
                            />
                        )}
                    </div>
                </div>

                <dl className="grid gap-3 sm:grid-cols-3">
                    {[
                        {
                            rotulo: 'Emissão',
                            valor: edital.data_emissao ?? '—',
                            icone: CalendarDays,
                        },
                        {
                            rotulo: 'Limite para impugnação',
                            valor: edital.data_limite_impugnacao ?? '—',
                            icone: CalendarClock,
                        },
                        {
                            rotulo: 'Documentos',
                            valor: String(documentos.length),
                            icone: FileStack,
                        },
                    ].map((item) => (
                        <div
                            key={item.rotulo}
                            className="bg-card flex items-center gap-3 rounded-2xl border p-4 shadow-sm"
                        >
                            <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-xl">
                                <item.icone className="size-5" aria-hidden />
                            </span>
                            <div>
                                <dt className="text-muted-foreground text-xs">
                                    {item.rotulo}
                                </dt>
                                <dd className="font-semibold">{item.valor}</dd>
                            </div>
                        </div>
                    ))}
                </dl>

                {edital.descricao && (
                    <Callout tone="info" title="Observações">
                        <p className="whitespace-pre-line">
                            {edital.descricao}
                        </p>
                    </Callout>
                )}

                <section
                    className="bg-card rounded-2xl border shadow-sm"
                    aria-labelledby="titulo-docs"
                >
                    <div className="border-b p-5">
                        <h2 id="titulo-docs" className="font-semibold">
                            Documentos incluídos
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            A eliminação atinge apenas o papel original; a cópia
                            digital continua preservada.
                        </p>
                    </div>
                    <ul className="max-h-96 divide-y overflow-y-auto">
                        {documentos.map((documento) => (
                            <li
                                key={documento.id}
                                className="flex items-center gap-3 px-5 py-3 text-sm"
                            >
                                <FileText
                                    className="text-muted-foreground size-4 shrink-0"
                                    aria-hidden
                                />
                                <span className="min-w-0 flex-1 truncate">
                                    {documento.titulo}
                                </span>
                                <span className="bg-muted text-muted-foreground hidden rounded-full px-2 py-0.5 text-xs sm:inline">
                                    {documento.tipo_documental}
                                </span>
                            </li>
                        ))}
                    </ul>
                </section>

                {aberto_para_impugnacao ? (
                    <FormularioImpugnacao
                        edital={edital}
                        documentos={documentos}
                    />
                ) : (
                    <Callout
                        tone="info"
                        icon={Lock}
                        title="Prazo de impugnação encerrado"
                    >
                        O prazo de impugnação deste edital não está aberto.
                    </Callout>
                )}
            </div>
        </LaiLayout>
    );
}

function FormularioImpugnacao({
    edital,
    documentos,
}: {
    edital: Edital;
    documentos: Documento[];
}) {
    const { data, setData, post, processing, errors, reset, clearErrors } =
        useForm({
            nome: '',
            email: '',
            cpf: '',
            documento_digitalizado_id: '',
            justificativa: '',
        });

    const alterar = (campo: keyof typeof data, valor: string) => {
        setData(campo, valor);
        clearErrors(campo);
    };

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        post(`/editais/${edital.id}/impugnar`, {
            preserveScroll: true,
            onSuccess: () => reset(),
            onError: () => toast.error('Revise os campos destacados.'),
        });
    };

    const cpfIncorreto = data.cpf.length > 0 && !cpfValido(data.cpf);

    return (
        <section
            className="bg-card rounded-2xl border shadow-sm"
            aria-labelledby="titulo-impugnacao"
        >
            <div className="flex items-start gap-3 border-b p-5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                    <Gavel className="size-5" aria-hidden />
                </span>
                <div>
                    <h2 id="titulo-impugnacao" className="font-semibold">
                        Apresentar impugnação
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Prazo aberto até{' '}
                        <strong className="text-foreground">
                            {edital.data_limite_impugnacao}
                        </strong>
                        . A impugnação será julgada pela Comissão Permanente de
                        Avaliação de Documentos (CPAD).
                    </p>
                </div>
            </div>

            <form onSubmit={enviar} noValidate className="space-y-5 p-5">
                <FieldGrid>
                    <Field label="Nome" required error={errors.nome}>
                        <Input
                            autoComplete="name"
                            maxLength={255}
                            value={data.nome}
                            onChange={(e) => alterar('nome', e.target.value)}
                        />
                    </Field>
                    <Field label="E-mail" required error={errors.email}>
                        <Input
                            type="email"
                            autoComplete="email"
                            maxLength={255}
                            value={data.email}
                            onChange={(e) => alterar('email', e.target.value)}
                        />
                    </Field>
                    <Field
                        label="CPF"
                        hint={cpfIncorreto ? undefined : 'Opcional.'}
                        error={
                            errors.cpf ??
                            (cpfIncorreto && data.cpf.length === 14
                                ? 'CPF inválido. Confira os dígitos.'
                                : undefined)
                        }
                    >
                        <MaskedInput
                            mask="cpf"
                            placeholder="000.000.000-00"
                            value={data.cpf}
                            onValueChange={(v) => alterar('cpf', v)}
                        />
                    </Field>
                    <Field
                        label="Documento questionado"
                        hint="Opcional."
                        error={errors.documento_digitalizado_id}
                    >
                        <Select
                            value={data.documento_digitalizado_id || 'todos'}
                            onValueChange={(v) =>
                                alterar(
                                    'documento_digitalizado_id',
                                    v === 'todos' ? '' : v,
                                )
                            }
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="todos">
                                    Todo o edital
                                </SelectItem>
                                {documentos.map((documento) => (
                                    <SelectItem
                                        key={documento.id}
                                        value={String(documento.id)}
                                    >
                                        {documento.titulo}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </Field>
                </FieldGrid>

                <Field
                    label="Justificativa"
                    required
                    error={errors.justificativa}
                    aside={
                        <span
                            className={cn(
                                'text-xs tabular-nums',
                                data.justificativa.length >
                                    LIMITE_JUSTIFICATIVA * 0.9
                                    ? 'text-amber-600'
                                    : 'text-muted-foreground',
                            )}
                        >
                            {data.justificativa.length}/{LIMITE_JUSTIFICATIVA}
                        </span>
                    }
                >
                    <Textarea
                        rows={5}
                        maxLength={LIMITE_JUSTIFICATIVA}
                        value={data.justificativa}
                        onChange={(e) =>
                            alterar('justificativa', e.target.value)
                        }
                        placeholder="Explique por que o documento não deveria ser eliminado (valor histórico, probatório, processo em andamento…)."
                    />
                </Field>

                <div className="flex justify-end">
                    <Button
                        type="submit"
                        loading={processing}
                        loadingText="Enviando…"
                        disabled={
                            !data.nome.trim() ||
                            !data.email.trim() ||
                            !data.justificativa.trim()
                        }
                    >
                        <Send />
                        Enviar impugnação
                    </Button>
                </div>
            </form>
        </section>
    );
}
