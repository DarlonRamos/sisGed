import { Head, Link, router, usePage } from '@inertiajs/react';
import axios, { isAxiosError } from 'axios';
import {
    AlertCircle,
    Archive,
    CheckCircle2,
    Circle,
    FileText,
    FileUp,
    Info,
    Lock,
    RefreshCw,
    ScanLine,
    Trash2,
    UploadCloud,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { toast } from 'sonner';
import {
    Field,
    FieldGrid,
    FormSection,
    MaskedInput,
} from '@/components/sis/form';
import { Page, PageHeader } from '@/components/sis/page';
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
import AppLayout from '@/layouts/app-layout';
import { formatarTamanho, pluralizar } from '@/lib/format';
import { cpfValido } from '@/lib/masks';
import { destinacaoFinal } from '@/lib/status';
import { cn } from '@/lib/utils';
import type { Auth, BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Documentos', href: '/documentos' },
    { title: 'Digitalizar documento', href: '/documentos/upload' },
];

interface TTD {
    id: number;
    tipo_documental: string;
    prazo_guarda_corrente: number;
    prazo_guarda_intermediaria: number;
    destinacao_final: 'GUARDA_PERMANENTE' | 'ELIMINACAO';
}

type Dados = {
    titulo: string;
    assunto: string;
    data_emissao_original_papel: string;
    localizacao_fisica_original: string;
    tabela_temporalidade_id: string;
    operador_responsavel_cpf: string;
    operador_responsavel_nome: string;
    equipamento_scanner: string;
    resolucao_dpi: string;
    destinacao_final: string;
};

type Erros = Partial<Record<keyof Dados | 'arquivo' | 'geral', string>>;

const TAMANHO_MAXIMO = 50 * 1024 * 1024; // igual ao max:51200 do backend

/** Regras de validação em tempo real (espelham o backend). */
function validar(dados: Dados, arquivo: File | null): Erros {
    const erros: Erros = {};

    if (!arquivo) erros.arquivo = 'Anexe o PDF digitalizado.';
    if (!dados.titulo.trim()) erros.titulo = 'Informe o título do documento.';
    if (!dados.tabela_temporalidade_id)
        erros.tabela_temporalidade_id = 'Escolha o tipo documental.';
    if (!dados.operador_responsavel_nome.trim())
        erros.operador_responsavel_nome = 'Informe o nome do operador.';
    if (!dados.operador_responsavel_cpf)
        erros.operador_responsavel_cpf = 'Informe o CPF do operador.';
    else if (!cpfValido(dados.operador_responsavel_cpf))
        erros.operador_responsavel_cpf = 'CPF inválido. Confira os dígitos.';

    const dpi = Number(dados.resolucao_dpi);
    if (dados.resolucao_dpi && (dpi < 300 || dpi > 1200))
        erros.resolucao_dpi =
            'O Decreto nº 10.278/2020 exige no mínimo 300 DPI (máx. 1200).';

    if (
        dados.data_emissao_original_papel &&
        dados.data_emissao_original_papel >
            new Date().toISOString().slice(0, 10)
    )
        erros.data_emissao_original_papel =
            'A data de emissão não pode estar no futuro.';

    return erros;
}

export default function Upload({ ttds }: { ttds: TTD[] }) {
    const { auth } = usePage().props as { auth?: Auth };
    const [arquivo, setArquivo] = useState<File | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [arrastando, setArrastando] = useState(false);
    const [enviando, setEnviando] = useState(false);
    const [progresso, setProgresso] = useState<number | null>(null);
    const [errosServidor, setErrosServidor] = useState<Erros>({});
    const [tocados, setTocados] = useState<Set<string>>(new Set());
    const [tentouEnviar, setTentouEnviar] = useState(false);
    const inputArquivo = useRef<HTMLInputElement>(null);

    const [dados, setDados] = useState<Dados>({
        titulo: '',
        assunto: '',
        data_emissao_original_papel: '',
        localizacao_fisica_original: '',
        tabela_temporalidade_id: '',
        operador_responsavel_cpf: '',
        operador_responsavel_nome: auth?.user?.name ?? '',
        equipamento_scanner: '',
        resolucao_dpi: '300',
        destinacao_final: 'GUARDA_TEMPORARIA',
    });

    useEffect(() => {
        if (!arquivo) {
            setPreviewUrl(null);

            return;
        }

        const url = URL.createObjectURL(arquivo);
        setPreviewUrl(url);

        return () => URL.revokeObjectURL(url);
    }, [arquivo]);

    const ttd = ttds.find(
        (t) => String(t.id) === dados.tabela_temporalidade_id,
    );
    const destinacaoTravada = ttd?.destinacao_final === 'GUARDA_PERMANENTE';
    const errosLocais = useMemo(
        () => validar(dados, arquivo),
        [dados, arquivo],
    );

    /** Erro exibido: o do servidor tem prioridade; o local só após tocar no campo. */
    const erro = (campo: keyof Erros) =>
        errosServidor[campo] ??
        (tentouEnviar || tocados.has(campo) ? errosLocais[campo] : undefined);

    const tocar = (campo: string) =>
        setTocados((atual) => new Set(atual).add(campo));

    const alterar = (campo: keyof Dados, valor: string) => {
        setDados((atual) => ({ ...atual, [campo]: valor }));
        setErrosServidor(({ [campo]: _removido, ...resto }) => resto);
    };

    const escolherTtd = (id: string) => {
        const escolhida = ttds.find((t) => String(t.id) === id);
        setDados((atual) => ({
            ...atual,
            tabela_temporalidade_id: id,
            // TTD de guarda permanente impõe a destinação: o papel nunca pode ser eliminado.
            destinacao_final:
                escolhida?.destinacao_final === 'GUARDA_PERMANENTE'
                    ? 'GUARDA_PERMANENTE'
                    : atual.destinacao_final,
        }));
        tocar('tabela_temporalidade_id');
    };

    const receberArquivo = (file: File | undefined) => {
        if (!file) return;

        if (
            file.type !== 'application/pdf' &&
            !file.name.toLowerCase().endsWith('.pdf')
        ) {
            setErrosServidor((e) => ({
                ...e,
                arquivo: 'Envie um arquivo PDF (de preferência PDF/A).',
            }));
            toast.error('Formato não suportado', {
                description: 'Somente arquivos PDF são aceitos.',
            });

            return;
        }

        if (file.size > TAMANHO_MAXIMO) {
            setErrosServidor((e) => ({
                ...e,
                arquivo: `O arquivo tem ${formatarTamanho(file.size)}; o limite é 50 MB.`,
            }));

            return;
        }

        setArquivo(file);
        setErrosServidor(({ arquivo: _a, ...resto }) => resto);

        // Sugere o título a partir do nome do arquivo, se ainda estiver vazio.
        if (!dados.titulo) {
            alterar(
                'titulo',
                file.name
                    .replace(/\.pdf$/i, '')
                    .replace(/[_-]+/g, ' ')
                    .trim(),
            );
        }
    };

    const aoSoltar = (e: DragEvent) => {
        e.preventDefault();
        setArrastando(false);
        receberArquivo(e.dataTransfer.files?.[0]);
    };

    const removerArquivo = () => {
        setArquivo(null);

        if (inputArquivo.current) inputArquivo.current.value = '';
    };

    const enviar = async (e: React.FormEvent) => {
        e.preventDefault();
        setTentouEnviar(true);

        const pendentes = Object.keys(errosLocais).length;

        if (pendentes > 0) {
            toast.error('Revise o formulário', {
                description: `${pluralizar(pendentes, 'campo precisa', 'campos precisam')} de atenção.`,
            });
            document
                .querySelector('[aria-invalid="true"]')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });

            return;
        }

        const formData = new FormData();
        formData.append('arquivo', arquivo!);
        Object.entries(dados).forEach(([chave, valor]) =>
            formData.append(chave, valor),
        );

        setEnviando(true);
        setProgresso(0);

        try {
            const resposta = await axios.post(
                '/api/documentos/upload',
                formData,
                {
                    onUploadProgress: (ev) =>
                        ev.total &&
                        setProgresso(Math.round((ev.loaded * 100) / ev.total)),
                },
            );

            toast.success('Documento digitalizado com sucesso!', {
                description: resposta.data.documento?.titulo,
            });

            if (resposta.data.aviso) {
                toast.warning('PDF/A não identificado', {
                    description: resposta.data.aviso,
                });
            }

            router.visit(
                resposta.data.documento?.id
                    ? `/documentos/${resposta.data.documento.id}`
                    : '/documentos',
            );
        } catch (falha) {
            setEnviando(false);
            setProgresso(null);

            const status = isAxiosError(falha)
                ? falha.response?.status
                : undefined;

            if (status === 422 && isAxiosError(falha)) {
                const recebidos = (falha.response?.data?.errors ??
                    {}) as Record<string, string[]>;
                setErrosServidor(
                    Object.fromEntries(
                        Object.entries(recebidos).map(([k, v]) => [k, v[0]]),
                    ),
                );
                toast.error('O servidor recusou alguns campos', {
                    description: 'Corrija os campos destacados.',
                });
            } else if (status === 401 || status === 419) {
                toast.error('Sua sessão expirou', {
                    description: 'Recarregue a página e entre novamente.',
                });
                setErrosServidor({
                    geral: 'Sessão expirada. Recarregue a página e tente novamente.',
                });
            } else {
                toast.error('Não foi possível enviar o documento', {
                    description: 'Tente novamente em instantes.',
                });
                setErrosServidor({
                    geral: 'Erro ao processar o envio. Se persistir, contate o suporte.',
                });
            }
        }
    };

    const contarErros = (campos: Array<keyof Erros>) =>
        campos.filter((c) => erro(c)).length;
    const secaoArquivoOk = Boolean(arquivo) && !errosServidor.arquivo;
    const secaoDocumentoOk = Boolean(
        dados.titulo.trim() && dados.tabela_temporalidade_id,
    );
    const secaoDigitalizacaoOk =
        Boolean(dados.operador_responsavel_nome.trim()) &&
        cpfValido(dados.operador_responsavel_cpf) &&
        !errosLocais.resolucao_dpi;
    const concluidas = [
        secaoArquivoOk,
        secaoDocumentoOk,
        secaoDigitalizacaoOk,
    ].filter(Boolean).length;

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Digitalizar documento" />

            <Page size="full" className="max-w-7xl">
                <PageHeader
                    icon={ScanLine}
                    title="Digitalizar documento"
                    description="Envie a cópia digital do documento físico e registre os metadados exigidos pelo Decreto nº 10.278/2020."
                />

                {errosServidor.geral && (
                    <div
                        role="alert"
                        className="border-destructive/30 bg-destructive/5 text-destructive flex items-start gap-3 rounded-2xl border p-4 text-sm"
                    >
                        <AlertCircle
                            className="mt-0.5 size-5 shrink-0"
                            aria-hidden
                        />
                        {errosServidor.geral}
                    </div>
                )}

                <form
                    onSubmit={enviar}
                    noValidate
                    className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]"
                >
                    <div className="space-y-5">
                        {/* ---------- 1. Arquivo ---------- */}
                        <FormSection
                            step={1}
                            icon={FileUp}
                            title="Arquivo digitalizado"
                            description="PDF/A com no mínimo 300 DPI, até 50 MB."
                            complete={secaoArquivoOk}
                            errorCount={contarErros(['arquivo'])}
                        >
                            {!arquivo ? (
                                <div
                                    role="button"
                                    tabIndex={0}
                                    aria-describedby="dica-arquivo"
                                    aria-invalid={
                                        erro('arquivo') ? true : undefined
                                    }
                                    onClick={() =>
                                        inputArquivo.current?.click()
                                    }
                                    onKeyDown={(e) =>
                                        (e.key === 'Enter' || e.key === ' ') &&
                                        (e.preventDefault(),
                                        inputArquivo.current?.click())
                                    }
                                    onDragEnter={(e) => (
                                        e.preventDefault(),
                                        setArrastando(true)
                                    )}
                                    onDragOver={(e) => e.preventDefault()}
                                    onDragLeave={() => setArrastando(false)}
                                    onDrop={aoSoltar}
                                    className={cn(
                                        'group focus-visible:ring-ring/40 relative flex cursor-pointer flex-col items-center justify-center gap-3 overflow-hidden rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all duration-300 outline-none focus-visible:ring-[3px]',
                                        arrastando
                                            ? 'border-primary bg-primary/5 scale-[1.01]'
                                            : erro('arquivo')
                                              ? 'border-destructive/50 bg-destructive/[0.03]'
                                              : 'border-border hover:border-primary/50 hover:bg-accent/40',
                                    )}
                                >
                                    <span
                                        className={cn(
                                            'bg-primary/10 text-primary flex size-14 items-center justify-center rounded-2xl transition-transform duration-300',
                                            arrastando
                                                ? 'scale-110'
                                                : 'group-hover:-translate-y-1',
                                        )}
                                    >
                                        <UploadCloud
                                            className="size-7"
                                            aria-hidden
                                        />
                                    </span>
                                    <span className="space-y-1">
                                        <span className="block font-semibold">
                                            {arrastando
                                                ? 'Solte o arquivo aqui'
                                                : 'Arraste o PDF ou clique para escolher'}
                                        </span>
                                        <span
                                            id="dica-arquivo"
                                            className="text-muted-foreground block text-sm"
                                        >
                                            Formato PDF/A recomendado · máximo
                                            de 50 MB
                                        </span>
                                    </span>
                                    <input
                                        ref={inputArquivo}
                                        type="file"
                                        accept="application/pdf,.pdf"
                                        className="sr-only"
                                        tabIndex={-1}
                                        onChange={(e) =>
                                            receberArquivo(e.target.files?.[0])
                                        }
                                    />
                                </div>
                            ) : (
                                <div className="animate-in-up space-y-4">
                                    <div className="bg-muted/40 flex items-center gap-3 rounded-xl border p-3">
                                        <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
                                            <FileText
                                                className="size-5"
                                                aria-hidden
                                            />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <p className="truncate text-sm font-semibold">
                                                {arquivo.name}
                                            </p>
                                            <p className="text-muted-foreground text-xs">
                                                {formatarTamanho(arquivo.size)}{' '}
                                                · PDF
                                            </p>
                                        </div>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={() =>
                                                inputArquivo.current?.click()
                                            }
                                            aria-label="Trocar arquivo"
                                        >
                                            <RefreshCw />
                                        </Button>
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon-sm"
                                            onClick={removerArquivo}
                                            aria-label="Remover arquivo"
                                            className="hover:text-destructive"
                                        >
                                            <Trash2 />
                                        </Button>
                                        <input
                                            ref={inputArquivo}
                                            type="file"
                                            accept="application/pdf,.pdf"
                                            className="sr-only"
                                            tabIndex={-1}
                                            onChange={(e) =>
                                                receberArquivo(
                                                    e.target.files?.[0],
                                                )
                                            }
                                        />
                                    </div>
                                    {previewUrl && (
                                        <object
                                            data={previewUrl}
                                            type="application/pdf"
                                            aria-label={`Pré-visualização de ${arquivo.name}`}
                                            className="bg-muted h-[28rem] w-full rounded-xl border"
                                        >
                                            <p className="text-muted-foreground p-6 text-center text-sm">
                                                Seu navegador não exibe PDFs
                                                embutidos. O arquivo será
                                                enviado normalmente.
                                            </p>
                                        </object>
                                    )}
                                </div>
                            )}
                            {erro('arquivo') && (
                                <p
                                    role="alert"
                                    className="text-destructive mt-3 flex items-center gap-1.5 text-xs font-medium"
                                >
                                    <AlertCircle
                                        className="size-3.5"
                                        aria-hidden
                                    />
                                    {erro('arquivo')}
                                </p>
                            )}
                        </FormSection>

                        {/* ---------- 2. Documento físico ---------- */}
                        <FormSection
                            step={2}
                            icon={Archive}
                            title="Documento físico original"
                            description="Como o papel é identificado e onde ele está guardado."
                            complete={secaoDocumentoOk}
                            errorCount={contarErros([
                                'titulo',
                                'tabela_temporalidade_id',
                                'data_emissao_original_papel',
                                'destinacao_final',
                            ])}
                        >
                            <div className="space-y-5">
                                <Field
                                    label="Título"
                                    required
                                    error={erro('titulo')}
                                    hint="Ex.: Processo de Licitação nº 045/2018"
                                >
                                    <Input
                                        value={dados.titulo}
                                        maxLength={255}
                                        onChange={(e) =>
                                            alterar('titulo', e.target.value)
                                        }
                                        onBlur={() => tocar('titulo')}
                                    />
                                </Field>

                                <Field label="Assunto" error={erro('assunto')}>
                                    <Textarea
                                        rows={2}
                                        value={dados.assunto}
                                        placeholder="Resumo do conteúdo do documento"
                                        onChange={(e) =>
                                            alterar('assunto', e.target.value)
                                        }
                                    />
                                </Field>

                                <Field
                                    label="Tipo documental (TTD)"
                                    required
                                    error={erro('tabela_temporalidade_id')}
                                >
                                    <Select
                                        value={
                                            dados.tabela_temporalidade_id ||
                                            undefined
                                        }
                                        onValueChange={escolherTtd}
                                    >
                                        <SelectTrigger
                                            className="w-full"
                                            onBlur={() =>
                                                tocar('tabela_temporalidade_id')
                                            }
                                        >
                                            <SelectValue
                                                placeholder={
                                                    ttds.length
                                                        ? 'Selecione o tipo documental'
                                                        : 'Nenhuma TTD cadastrada'
                                                }
                                            />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {ttds.map((t) => (
                                                <SelectItem
                                                    key={t.id}
                                                    value={String(t.id)}
                                                >
                                                    {t.tipo_documental}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </Field>

                                {ttds.length === 0 && (
                                    <p className="text-muted-foreground flex items-center gap-2 text-sm">
                                        <Info className="size-4" aria-hidden />
                                        Cadastre uma TTD antes de digitalizar.{' '}
                                        <Link
                                            href="/ttd/create"
                                            className="text-primary font-medium hover:underline"
                                        >
                                            Cadastrar TTD
                                        </Link>
                                    </p>
                                )}

                                {ttd && (
                                    <div className="animate-in-up bg-accent/50 ring-primary/10 grid gap-3 rounded-xl p-4 ring-1 sm:grid-cols-3">
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Fase corrente
                                            </p>
                                            <p className="font-semibold">
                                                {pluralizar(
                                                    ttd.prazo_guarda_corrente,
                                                    'ano',
                                                    'anos',
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground text-xs">
                                                Fase intermediária
                                            </p>
                                            <p className="font-semibold">
                                                {pluralizar(
                                                    ttd.prazo_guarda_intermediaria,
                                                    'ano',
                                                    'anos',
                                                )}
                                            </p>
                                        </div>
                                        <div>
                                            <p className="text-muted-foreground mb-1 text-xs">
                                                Destinação na TTD
                                            </p>
                                            <StatusPill
                                                grupo={destinacaoFinal}
                                                valor={ttd.destinacao_final}
                                                size="sm"
                                            />
                                        </div>
                                    </div>
                                )}

                                <FieldGrid>
                                    <Field
                                        label="Data de emissão do papel"
                                        error={erro(
                                            'data_emissao_original_papel',
                                        )}
                                    >
                                        <Input
                                            type="date"
                                            value={
                                                dados.data_emissao_original_papel
                                            }
                                            max={new Date()
                                                .toISOString()
                                                .slice(0, 10)}
                                            onChange={(e) =>
                                                alterar(
                                                    'data_emissao_original_papel',
                                                    e.target.value,
                                                )
                                            }
                                            onBlur={() =>
                                                tocar(
                                                    'data_emissao_original_papel',
                                                )
                                            }
                                        />
                                    </Field>
                                    <Field
                                        label="Destinação final"
                                        error={erro('destinacao_final')}
                                        hint={
                                            destinacaoTravada
                                                ? 'Definida pela TTD: guarda permanente.'
                                                : undefined
                                        }
                                    >
                                        <Select
                                            value={dados.destinacao_final}
                                            onValueChange={(v) =>
                                                alterar('destinacao_final', v)
                                            }
                                            disabled={destinacaoTravada}
                                        >
                                            <SelectTrigger className="w-full">
                                                {destinacaoTravada && (
                                                    <Lock
                                                        className="size-3.5"
                                                        aria-hidden
                                                    />
                                                )}
                                                <SelectValue />
                                            </SelectTrigger>
                                            <SelectContent>
                                                <SelectItem value="GUARDA_TEMPORARIA">
                                                    Guarda temporária
                                                </SelectItem>
                                                <SelectItem value="GUARDA_PERMANENTE">
                                                    Guarda permanente
                                                </SelectItem>
                                            </SelectContent>
                                        </Select>
                                    </Field>
                                </FieldGrid>

                                <Field
                                    label="Localização física do original"
                                    error={erro('localizacao_fisica_original')}
                                    hint="Ex.: Arquivo Central – Estante B – Caixas 12 a 15"
                                >
                                    <Input
                                        value={
                                            dados.localizacao_fisica_original
                                        }
                                        maxLength={255}
                                        onChange={(e) =>
                                            alterar(
                                                'localizacao_fisica_original',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                            </div>
                        </FormSection>

                        {/* ---------- 3. Digitalização ---------- */}
                        <FormSection
                            step={3}
                            icon={ScanLine}
                            title="Dados da digitalização"
                            description="Responsável pela cópia e equipamento utilizado (Anexo I do Decreto nº 10.278/2020)."
                            complete={secaoDigitalizacaoOk}
                            errorCount={contarErros([
                                'operador_responsavel_nome',
                                'operador_responsavel_cpf',
                                'resolucao_dpi',
                            ])}
                        >
                            <FieldGrid>
                                <Field
                                    label="Nome do operador"
                                    required
                                    error={erro('operador_responsavel_nome')}
                                >
                                    <Input
                                        value={dados.operador_responsavel_nome}
                                        maxLength={255}
                                        autoComplete="name"
                                        onChange={(e) =>
                                            alterar(
                                                'operador_responsavel_nome',
                                                e.target.value,
                                            )
                                        }
                                        onBlur={() =>
                                            tocar('operador_responsavel_nome')
                                        }
                                    />
                                </Field>
                                <Field
                                    label="CPF do operador"
                                    required
                                    error={erro('operador_responsavel_cpf')}
                                    success={
                                        cpfValido(
                                            dados.operador_responsavel_cpf,
                                        )
                                            ? 'CPF válido'
                                            : undefined
                                    }
                                >
                                    <MaskedInput
                                        mask="cpf"
                                        placeholder="000.000.000-00"
                                        value={dados.operador_responsavel_cpf}
                                        onValueChange={(v) =>
                                            alterar(
                                                'operador_responsavel_cpf',
                                                v,
                                            )
                                        }
                                        onBlur={() =>
                                            tocar('operador_responsavel_cpf')
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Equipamento (scanner)"
                                    error={erro('equipamento_scanner')}
                                    hint="Ex.: Fujitsu FI-7160"
                                >
                                    <Input
                                        value={dados.equipamento_scanner}
                                        maxLength={100}
                                        onChange={(e) =>
                                            alterar(
                                                'equipamento_scanner',
                                                e.target.value,
                                            )
                                        }
                                    />
                                </Field>
                                <Field
                                    label="Resolução (DPI)"
                                    error={erro('resolucao_dpi')}
                                    hint="Mínimo legal: 300 DPI"
                                >
                                    <Input
                                        type="number"
                                        inputMode="numeric"
                                        min={300}
                                        max={1200}
                                        step={50}
                                        value={dados.resolucao_dpi}
                                        onChange={(e) =>
                                            alterar(
                                                'resolucao_dpi',
                                                e.target.value,
                                            )
                                        }
                                        onBlur={() => tocar('resolucao_dpi')}
                                    />
                                </Field>
                            </FieldGrid>
                        </FormSection>
                    </div>

                    {/* ---------- Resumo e envio (fixo no desktop) ---------- */}
                    <aside className="bg-card border-border/70 space-y-5 rounded-2xl border p-5 shadow-sm lg:sticky lg:top-20">
                        <div>
                            <h2 className="font-semibold">Resumo</h2>
                            <p className="text-muted-foreground text-sm">
                                {concluidas} de 3 etapas concluídas
                            </p>
                            <div
                                className="bg-muted mt-3 h-1.5 overflow-hidden rounded-full"
                                role="progressbar"
                                aria-valuemin={0}
                                aria-valuemax={3}
                                aria-valuenow={concluidas}
                                aria-label="Preenchimento do formulário"
                            >
                                <div
                                    className="bg-primary h-full rounded-full transition-all duration-500"
                                    style={{
                                        width: `${(concluidas / 3) * 100}%`,
                                    }}
                                />
                            </div>
                        </div>

                        <ul className="space-y-2.5 text-sm">
                            {[
                                { ok: secaoArquivoOk, texto: 'PDF anexado' },
                                {
                                    ok: secaoDocumentoOk,
                                    texto: 'Documento identificado',
                                },
                                {
                                    ok: secaoDigitalizacaoOk,
                                    texto: 'Responsável e equipamento',
                                },
                            ].map((item) => (
                                <li
                                    key={item.texto}
                                    className="flex items-center gap-2.5"
                                >
                                    {item.ok ? (
                                        <CheckCircle2
                                            className="size-4 text-emerald-500"
                                            aria-hidden
                                        />
                                    ) : (
                                        <Circle
                                            className="text-muted-foreground/50 size-4"
                                            aria-hidden
                                        />
                                    )}
                                    <span
                                        className={
                                            item.ok
                                                ? 'text-foreground'
                                                : 'text-muted-foreground'
                                        }
                                    >
                                        {item.texto}
                                    </span>
                                    <span className="sr-only">
                                        {item.ok ? '(concluído)' : '(pendente)'}
                                    </span>
                                </li>
                            ))}
                        </ul>

                        <div className="bg-muted/50 text-muted-foreground flex gap-2.5 rounded-xl p-3 text-xs">
                            <Info
                                className="text-primary mt-0.5 size-4 shrink-0"
                                aria-hidden
                            />
                            O sistema calcula o hash SHA-256 do arquivo e
                            registra a operação na trilha de auditoria.
                        </div>

                        {progresso !== null && (
                            <div className="space-y-1.5" aria-live="polite">
                                <div className="flex justify-between text-xs font-medium">
                                    <span>
                                        {progresso < 100
                                            ? 'Enviando arquivo…'
                                            : 'Processando no servidor…'}
                                    </span>
                                    <span className="tabular-nums">
                                        {progresso}%
                                    </span>
                                </div>
                                <div className="bg-muted h-2 overflow-hidden rounded-full">
                                    <div
                                        className="bg-primary relative h-full overflow-hidden rounded-full transition-all duration-300"
                                        style={{ width: `${progresso}%` }}
                                    >
                                        <span className="absolute inset-0 -translate-x-full animate-[sis-shimmer_1.2s_infinite] bg-gradient-to-r from-transparent via-white/40 to-transparent" />
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="flex flex-col gap-2">
                            <Button
                                type="submit"
                                size="lg"
                                className="w-full"
                                loading={enviando}
                                loadingText="Enviando…"
                            >
                                <UploadCloud />
                                Digitalizar documento
                            </Button>
                            <Button
                                type="button"
                                variant="ghost"
                                className="w-full"
                                asChild
                            >
                                <Link href="/documentos">Cancelar</Link>
                            </Button>
                        </div>
                    </aside>
                </form>
            </Page>
        </AppLayout>
    );
}
