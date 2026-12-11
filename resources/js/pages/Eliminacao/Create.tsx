import { Head, Link, useForm } from '@inertiajs/react';
import {
    CalendarClock,
    FileText,
    FileX2,
    Gavel,
    Info,
    ListChecks,
    Search,
    X,
} from 'lucide-react';
import { useMemo, useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import { EmptyState } from '@/components/sis/empty-state';
import { Field, FormSection } from '@/components/sis/form';
import { Page, PageHeader } from '@/components/sis/page';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import AppLayout from '@/layouts/app-layout';
import { abreviarHash, pluralizar } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Eliminação de papel', href: '/eliminacao' },
    { title: 'Novo edital', href: '/eliminacao/create' },
];

interface Documento {
    id: number;
    titulo: string;
    tipo_documental: string;
    /** Já formatada pelo servidor (d/m/Y). */
    data_emissao_original_papel: string | null;
    /** Já formatada pelo servidor (d/m/Y). */
    data_limite_guarda: string;
    hash_sha256: string;
}

const LIMITE_DESCRICAO = 2000;
const PRAZOS_RAPIDOS = [30, 45, 60];

export default function Create({
    documentos,
    prazo_padrao,
}: {
    documentos: Documento[];
    prazo_padrao: number;
}) {
    const { data, setData, post, processing, errors, clearErrors } = useForm<{
        documento_ids: number[];
        prazo_impugnacao_dias: number;
        descricao: string;
    }>({
        documento_ids: [],
        prazo_impugnacao_dias: prazo_padrao,
        descricao: '',
    });
    const [busca, setBusca] = useState('');

    const visiveis = useMemo(() => {
        const termo = busca.trim().toLocaleLowerCase('pt-BR');

        return termo
            ? documentos.filter((d) =>
                  `${d.titulo} ${d.tipo_documental}`
                      .toLocaleLowerCase('pt-BR')
                      .includes(termo),
              )
            : documentos;
    }, [busca, documentos]);

    const selecionados = new Set(data.documento_ids);
    const todosVisiveisMarcados =
        visiveis.length > 0 && visiveis.every((d) => selecionados.has(d.id));
    const algunsVisiveisMarcados = visiveis.some((d) => selecionados.has(d.id));

    const definirSelecao = (ids: Set<number>) => {
        setData('documento_ids', [...ids]);
        clearErrors('documento_ids');
    };

    const alternar = (id: number) => {
        const novos = new Set(selecionados);

        if (novos.has(id)) novos.delete(id);
        else novos.add(id);

        definirSelecao(novos);
    };

    const alternarVisiveis = () => {
        const novos = new Set(selecionados);
        visiveis.forEach((d) =>
            todosVisiveisMarcados ? novos.delete(d.id) : novos.add(d.id),
        );
        definirSelecao(novos);
    };

    const prazoInvalido =
        data.prazo_impugnacao_dias < 30 || data.prazo_impugnacao_dias > 60;
    const fimImpugnacao = new Date(
        Date.now() + data.prazo_impugnacao_dias * 86_400_000,
    ).toLocaleDateString('pt-BR');

    const enviar = (e: FormEvent) => {
        e.preventDefault();

        if (data.documento_ids.length === 0) {
            toast.error('Selecione pelo menos um documento.');

            return;
        }

        post('/eliminacao', {
            preserveScroll: true,
            onError: () => toast.error('Revise os campos destacados.'),
        });
    };

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Novo edital de eliminação" />

            <Page size="full" className="max-w-7xl">
                <PageHeader
                    icon={Gavel}
                    title="Novo edital de eliminação"
                    description="Selecione documentos de guarda temporária com prazo vencido. Documentos de guarda permanente nunca aparecem aqui."
                />

                <form
                    onSubmit={enviar}
                    noValidate
                    className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
                >
                    <div className="space-y-5">
                        <FormSection
                            step={1}
                            icon={ListChecks}
                            title="Documentos elegíveis"
                            description={
                                documentos.length === 0
                                    ? 'Nenhum documento com prazo de guarda vencido.'
                                    : `${pluralizar(documentos.length, 'documento pode', 'documentos podem')} ser incluídos.`
                            }
                            complete={data.documento_ids.length > 0}
                            errorCount={errors.documento_ids ? 1 : 0}
                            collapsible={false}
                        >
                            {documentos.length === 0 ? (
                                <EmptyState
                                    compact
                                    icon={FileX2}
                                    title="Nenhum documento elegível"
                                    description="Quando o prazo de guarda de um documento de guarda temporária vencer, ele aparecerá aqui."
                                    action={
                                        <Button variant="outline" asChild>
                                            <Link href="/eliminacao">
                                                Voltar aos editais
                                            </Link>
                                        </Button>
                                    }
                                />
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                                        <div className="relative flex-1">
                                            <Search
                                                className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2"
                                                aria-hidden
                                            />
                                            <Input
                                                type="search"
                                                value={busca}
                                                onChange={(e) =>
                                                    setBusca(e.target.value)
                                                }
                                                placeholder="Filtrar por título ou tipo documental"
                                                aria-label="Filtrar documentos elegíveis"
                                                className="pl-9"
                                            />
                                        </div>
                                        <label className="hover:bg-accent flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm font-medium transition-colors">
                                            <Checkbox
                                                checked={
                                                    todosVisiveisMarcados
                                                        ? true
                                                        : algunsVisiveisMarcados
                                                          ? 'indeterminate'
                                                          : false
                                                }
                                                onCheckedChange={
                                                    alternarVisiveis
                                                }
                                                disabled={visiveis.length === 0}
                                            />
                                            {busca
                                                ? 'Marcar filtrados'
                                                : 'Marcar todos'}
                                        </label>
                                    </div>

                                    {visiveis.length === 0 ? (
                                        <EmptyState
                                            compact
                                            icon={Search}
                                            title="Nada encontrado"
                                            description={`Nenhum documento corresponde a “${busca}”.`}
                                            action={
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setBusca('')}
                                                >
                                                    Limpar filtro
                                                </Button>
                                            }
                                        />
                                    ) : (
                                        <ul
                                            className="max-h-[32rem] space-y-2 overflow-y-auto pr-1"
                                            aria-label="Documentos elegíveis"
                                        >
                                            {visiveis.map((documento) => {
                                                const marcado =
                                                    selecionados.has(
                                                        documento.id,
                                                    );

                                                return (
                                                    <li key={documento.id}>
                                                        <label
                                                            className={cn(
                                                                'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-all duration-200',
                                                                marcado
                                                                    ? 'border-primary/60 bg-primary/5 ring-primary/20 shadow-sm ring-1'
                                                                    : 'hover:border-primary/30 hover:bg-accent/40',
                                                            )}
                                                        >
                                                            <Checkbox
                                                                className="mt-0.5"
                                                                checked={
                                                                    marcado
                                                                }
                                                                onCheckedChange={() =>
                                                                    alternar(
                                                                        documento.id,
                                                                    )
                                                                }
                                                            />
                                                            <div className="min-w-0 flex-1">
                                                                <p className="font-medium">
                                                                    {
                                                                        documento.titulo
                                                                    }
                                                                </p>
                                                                <p className="text-muted-foreground mt-0.5 text-xs">
                                                                    {
                                                                        documento.tipo_documental
                                                                    }{' '}
                                                                    · emissão{' '}
                                                                    {documento.data_emissao_original_papel ??
                                                                        'não informada'}
                                                                </p>
                                                                <p
                                                                    className="text-muted-foreground/80 mt-1 font-mono text-[11px]"
                                                                    title={
                                                                        documento.hash_sha256
                                                                    }
                                                                >
                                                                    SHA-256{' '}
                                                                    {abreviarHash(
                                                                        documento.hash_sha256,
                                                                    )}
                                                                </p>
                                                            </div>
                                                            <span className="shrink-0 rounded-md bg-rose-500/10 px-2 py-1 text-[11px] font-medium text-rose-700 dark:text-rose-300">
                                                                Venceu{' '}
                                                                {
                                                                    documento.data_limite_guarda
                                                                }
                                                            </span>
                                                        </label>
                                                    </li>
                                                );
                                            })}
                                        </ul>
                                    )}

                                    {errors.documento_ids && (
                                        <p
                                            role="alert"
                                            className="text-destructive text-xs font-medium"
                                        >
                                            {errors.documento_ids}
                                        </p>
                                    )}
                                </div>
                            )}
                        </FormSection>

                        <FormSection
                            step={2}
                            icon={CalendarClock}
                            title="Dados do edital"
                            description="O prazo de impugnação é de no mínimo 30 dias (Resolução CONARQ nº 40/2014)."
                            complete={!prazoInvalido}
                            errorCount={
                                [
                                    errors.prazo_impugnacao_dias,
                                    errors.descricao,
                                ].filter(Boolean).length
                            }
                        >
                            <div className="space-y-5">
                                <Field
                                    label="Prazo de impugnação (dias)"
                                    required
                                    error={
                                        errors.prazo_impugnacao_dias ??
                                        (prazoInvalido
                                            ? 'Informe um prazo entre 30 e 60 dias.'
                                            : undefined)
                                    }
                                    hint={
                                        prazoInvalido
                                            ? undefined
                                            : `Se publicado hoje, o prazo terminaria em ${fimImpugnacao}.`
                                    }
                                >
                                    <Input
                                        type="number"
                                        inputMode="numeric"
                                        min={30}
                                        max={60}
                                        className="max-w-40"
                                        value={data.prazo_impugnacao_dias}
                                        onChange={(e) => {
                                            setData(
                                                'prazo_impugnacao_dias',
                                                Number(e.target.value),
                                            );
                                            clearErrors(
                                                'prazo_impugnacao_dias',
                                            );
                                        }}
                                    />
                                </Field>
                                <div
                                    className="-mt-2 flex gap-1.5"
                                    role="group"
                                    aria-label="Prazos sugeridos"
                                >
                                    {PRAZOS_RAPIDOS.map((dias) => (
                                        <button
                                            key={dias}
                                            type="button"
                                            aria-pressed={
                                                data.prazo_impugnacao_dias ===
                                                dias
                                            }
                                            onClick={() =>
                                                setData(
                                                    'prazo_impugnacao_dias',
                                                    dias,
                                                )
                                            }
                                            className={cn(
                                                'focus-visible:ring-ring/40 rounded-full px-3 py-1 text-xs font-medium transition-colors outline-none focus-visible:ring-[3px]',
                                                data.prazo_impugnacao_dias ===
                                                    dias
                                                    ? 'bg-primary text-primary-foreground'
                                                    : 'bg-muted/70 hover:bg-primary/10 hover:text-primary',
                                            )}
                                        >
                                            {dias} dias
                                        </button>
                                    ))}
                                </div>

                                <Field
                                    label="Descrição / observações"
                                    error={errors.descricao}
                                    aside={
                                        <span
                                            className={cn(
                                                'text-xs tabular-nums',
                                                data.descricao.length >
                                                    LIMITE_DESCRICAO
                                                    ? 'text-destructive'
                                                    : 'text-muted-foreground',
                                            )}
                                        >
                                            {data.descricao.length}/
                                            {LIMITE_DESCRICAO}
                                        </span>
                                    }
                                >
                                    <Textarea
                                        rows={4}
                                        maxLength={LIMITE_DESCRICAO}
                                        value={data.descricao}
                                        onChange={(e) =>
                                            setData('descricao', e.target.value)
                                        }
                                        placeholder="Ex.: lote de processos administrativos de 2015."
                                    />
                                </Field>
                            </div>
                        </FormSection>
                    </div>

                    <aside
                        className="bg-card border-border/70 space-y-5 rounded-2xl border p-5 shadow-sm lg:sticky lg:top-20"
                        aria-live="polite"
                    >
                        <div>
                            <h2 className="font-semibold">Resumo do edital</h2>
                            <p className="text-muted-foreground text-sm">
                                Será criado como rascunho.
                            </p>
                        </div>

                        <div className="bg-primary/5 ring-primary/15 flex items-center gap-3 rounded-xl p-4 ring-1">
                            <span className="bg-primary/10 text-primary flex size-10 items-center justify-center rounded-lg">
                                <FileText className="size-5" aria-hidden />
                            </span>
                            <div>
                                <p className="text-2xl leading-none font-bold tabular-nums">
                                    {data.documento_ids.length}
                                </p>
                                <p className="text-muted-foreground text-xs">
                                    {data.documento_ids.length === 1
                                        ? 'documento selecionado'
                                        : 'documentos selecionados'}
                                </p>
                            </div>
                            {data.documento_ids.length > 0 && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon-sm"
                                    className="ml-auto"
                                    onClick={() => definirSelecao(new Set())}
                                    aria-label="Limpar seleção"
                                >
                                    <X />
                                </Button>
                            )}
                        </div>

                        <dl className="space-y-2 text-sm">
                            <div className="flex justify-between">
                                <dt className="text-muted-foreground">
                                    Prazo de impugnação
                                </dt>
                                <dd className="font-medium">
                                    {data.prazo_impugnacao_dias} dias
                                </dd>
                            </div>
                        </dl>

                        <div className="bg-muted/50 text-muted-foreground flex gap-2.5 rounded-xl p-3 text-xs leading-relaxed">
                            <Info
                                className="text-primary mt-0.5 size-4 shrink-0"
                                aria-hidden
                            />
                            Depois de criado, o edital precisa ser publicado. A
                            eliminação física só é liberada após o fim do prazo
                            sem impugnações pendentes.
                        </div>

                        <div className="flex flex-col gap-2">
                            <Button
                                type="submit"
                                size="lg"
                                className="w-full"
                                loading={processing}
                                loadingText="Criando…"
                                disabled={
                                    data.documento_ids.length === 0 ||
                                    prazoInvalido
                                }
                            >
                                <Gavel />
                                Criar edital em rascunho
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                className="w-full"
                                asChild
                            >
                                <Link href="/eliminacao">Cancelar</Link>
                            </Button>
                        </div>
                    </aside>
                </form>
            </Page>
        </AppLayout>
    );
}
