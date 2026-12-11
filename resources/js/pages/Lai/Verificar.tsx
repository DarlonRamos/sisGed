import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Calendar,
    Download,
    FileText,
    ShieldCheck,
    Upload,
} from 'lucide-react';
import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import { Callout } from '@/components/sis/callout';
import { HashBlock } from '@/components/sis/hash-block';
import { Button } from '@/components/ui/button';
import LaiLayout from '@/layouts/lai-layout';
import { formatarDataHora, formatarTamanho } from '@/lib/format';
import { cn } from '@/lib/utils';

interface Documento {
    id: number;
    titulo: string;
    assunto: string | null;
    tipo_documental: string;
    data_hora_digitalizacao: string;
    destinacao_final: string;
    status: string;
    formato_arquivo: string;
    tamanho_arquivo: number;
    hash_sha256: string;
    publicado_em: string | null;
}

interface Resultado {
    confere: boolean;
    hash_calculado: string;
    nome_arquivo: string;
    tamanho_arquivo: number;
}

interface Props {
    hash: string;
    encontrado: boolean;
    documento: Documento | null;
    resultado: Resultado | null;
}

export default function Verificar({
    hash,
    encontrado,
    documento,
    resultado,
}: Props) {
    const entrada = useRef<HTMLInputElement>(null);
    const [arrastando, setArrastando] = useState(false);
    const { data, setData, post, processing, errors, clearErrors } = useForm<{
        arquivo: File | null;
    }>({ arquivo: null });

    const escolher = (arquivo: File | undefined) => {
        if (!arquivo) return;
        setData('arquivo', arquivo);
        clearErrors('arquivo');
    };

    const soltar = (e: DragEvent) => {
        e.preventDefault();
        setArrastando(false);
        escolher(e.dataTransfer.files?.[0]);
    };

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        post(`/lai/verificar/${hash}`, {
            forceFormData: true,
            preserveScroll: true,
        });
    };

    return (
        <LaiLayout>
            <Head title="Verificação de autenticidade" />

            <div className="animate-in-up mx-auto max-w-3xl space-y-6 px-4 py-8 sm:py-12">
                <Link
                    href="/lai#verificar"
                    className="text-muted-foreground hover:text-foreground inline-flex items-center gap-1.5 rounded-md text-sm transition-colors"
                >
                    <ArrowLeft className="size-4" aria-hidden />
                    Voltar ao Portal da Transparência
                </Link>

                <header className="text-center">
                    <span className="bg-primary/10 text-primary mx-auto flex size-14 items-center justify-center rounded-2xl">
                        <ShieldCheck className="size-7" aria-hidden />
                    </span>
                    <h1 className="mt-4 text-2xl font-bold tracking-tight sm:text-3xl">
                        Confira se o arquivo é o original
                    </h1>
                    <p className="text-muted-foreground mx-auto mt-2 max-w-xl text-sm text-pretty">
                        Envie o PDF que você recebeu. O Portal calcula o hash
                        SHA-256 do arquivo e compara com o hash registrado.
                    </p>
                </header>

                {/* Resultado da conferência */}
                {resultado &&
                    (resultado.confere ? (
                        <Callout
                            tone="success"
                            size="lg"
                            title="Documento íntegro: o hash confere"
                        >
                            <p>
                                O arquivo{' '}
                                <strong>{resultado.nome_arquivo}</strong> (
                                {formatarTamanho(resultado.tamanho_arquivo)}) é
                                idêntico ao documento original registrado neste
                                Portal.
                            </p>
                            <HashBlock
                                className="mt-3"
                                label="Hash calculado"
                                value={resultado.hash_calculado}
                                tone="success"
                            />
                        </Callout>
                    ) : (
                        <Callout
                            tone="danger"
                            size="lg"
                            title="O hash não confere"
                        >
                            <p>
                                O arquivo{' '}
                                <strong>{resultado.nome_arquivo}</strong> não
                                corresponde ao documento original. Ele pode ter
                                sido alterado ou ser outro documento.
                            </p>
                            <div className="mt-3 grid gap-3">
                                <HashBlock
                                    label="Hash calculado"
                                    value={resultado.hash_calculado}
                                    tone="danger"
                                />
                                <HashBlock label="Hash esperado" value={hash} />
                            </div>
                        </Callout>
                    ))}

                {/* Documento localizado */}
                {encontrado && documento ? (
                    <article className="bg-card space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="bg-muted text-muted-foreground rounded-full px-2.5 py-0.5 text-xs font-medium">
                                {documento.tipo_documental}
                            </span>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
                                <ShieldCheck className="size-3" aria-hidden />
                                Documento público
                            </span>
                        </div>
                        <div>
                            <h2 className="text-lg font-semibold">
                                {documento.titulo}
                            </h2>
                            <p className="text-muted-foreground text-sm">
                                {documento.assunto || 'Sem assunto informado'}
                            </p>
                        </div>
                        <dl className="text-muted-foreground grid gap-2 text-sm sm:grid-cols-2">
                            <div className="flex items-center gap-2">
                                <Calendar className="size-4" aria-hidden />
                                <dt className="sr-only">Digitalizado em</dt>
                                <dd>
                                    Digitalizado em{' '}
                                    {formatarDataHora(
                                        documento.data_hora_digitalizacao,
                                    )}
                                </dd>
                            </div>
                            <div className="flex items-center gap-2">
                                <FileText className="size-4" aria-hidden />
                                <dt className="sr-only">Arquivo</dt>
                                <dd>
                                    {documento.formato_arquivo} ·{' '}
                                    {formatarTamanho(documento.tamanho_arquivo)}
                                </dd>
                            </div>
                        </dl>
                        <HashBlock
                            label="Hash SHA-256 registrado"
                            value={documento.hash_sha256}
                        />
                        <Button variant="outline" className="w-full" asChild>
                            <a href={`/lai/${documento.id}/download`}>
                                <Download />
                                Baixar novamente a cópia autenticada
                            </a>
                        </Button>
                    </article>
                ) : (
                    <Callout
                        tone="warning"
                        title="Hash não localizado no Portal"
                    >
                        Não existe documento público com este hash. Ainda assim,
                        você pode conferir se um arquivo corresponde ao hash
                        informado.
                        <HashBlock
                            className="mt-3"
                            label="Hash informado"
                            value={hash}
                        />
                    </Callout>
                )}

                {/* Envio do arquivo */}
                <form
                    onSubmit={enviar}
                    className="bg-card space-y-4 rounded-2xl border p-5 shadow-sm sm:p-6"
                >
                    <div>
                        <h2 className="font-semibold">
                            Enviar o PDF para conferência
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            O arquivo é processado e descartado; não fica
                            armazenado no Portal.
                        </p>
                    </div>

                    <input
                        ref={entrada}
                        type="file"
                        accept="application/pdf,.pdf"
                        className="sr-only"
                        tabIndex={-1}
                        aria-hidden
                        onChange={(e) => escolher(e.target.files?.[0])}
                    />
                    <button
                        type="button"
                        onClick={() => entrada.current?.click()}
                        onDragEnter={(e) => (
                            e.preventDefault(),
                            setArrastando(true)
                        )}
                        onDragOver={(e) => e.preventDefault()}
                        onDragLeave={() => setArrastando(false)}
                        onDrop={soltar}
                        aria-invalid={errors.arquivo ? true : undefined}
                        className={cn(
                            'focus-visible:ring-ring/40 flex w-full flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed p-8 text-center transition-all duration-300 outline-none focus-visible:ring-[3px]',
                            arrastando
                                ? 'border-primary bg-primary/5 scale-[1.01]'
                                : errors.arquivo
                                  ? 'border-destructive/50'
                                  : 'hover:border-primary/50 hover:bg-accent/40',
                        )}
                    >
                        <span className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-xl">
                            {data.arquivo ? (
                                <FileText className="size-6" aria-hidden />
                            ) : (
                                <Upload className="size-6" aria-hidden />
                            )}
                        </span>
                        {data.arquivo ? (
                            <>
                                <span className="text-sm font-medium break-all">
                                    {data.arquivo.name}
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    {formatarTamanho(data.arquivo.size)} ·
                                    clique para trocar
                                </span>
                            </>
                        ) : (
                            <>
                                <span className="text-sm font-medium">
                                    Arraste o PDF ou clique para selecionar
                                </span>
                                <span className="text-muted-foreground text-xs">
                                    Máximo de 50 MB
                                </span>
                            </>
                        )}
                    </button>

                    {errors.arquivo && (
                        <p
                            role="alert"
                            className="text-destructive text-xs font-medium"
                        >
                            {errors.arquivo}
                        </p>
                    )}

                    <Button
                        type="submit"
                        size="lg"
                        className="w-full"
                        loading={processing}
                        loadingText="Verificando…"
                        disabled={!data.arquivo}
                    >
                        <ShieldCheck />
                        Verificar integridade
                    </Button>
                </form>

                <p className="text-muted-foreground text-center text-xs">
                    A conferência usa o hash SHA-256, o mesmo algoritmo do
                    espelho de metadados exigido pelo Decreto nº 10.278/2020.
                </p>
            </div>
        </LaiLayout>
    );
}
