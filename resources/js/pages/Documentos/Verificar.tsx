import { Head, Link, router } from '@inertiajs/react';
import {
    ArrowLeft,
    Download,
    FileText,
    RefreshCw,
    ShieldAlert,
    ShieldCheck,
} from 'lucide-react';
import { useState } from 'react';
import { Callout } from '@/components/sis/callout';
import { HashBlock } from '@/components/sis/hash-block';
import { Page, PageHeader } from '@/components/sis/page';
import { StatusPill } from '@/components/sis/status-pill';
import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

interface Documento {
    id: number;
    titulo: string;
    hash_sha256: string;
    caminho_arquivo: string;
}

interface Props {
    documento: Documento;
    integro: boolean;
    hash_atual: string;
}

export default function Verificar({ documento, integro, hash_atual }: Props) {
    const [reverificando, setReverificando] = useState(false);

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Documentos', href: '/documentos' },
        { title: documento.titulo, href: `/documentos/${documento.id}` },
        {
            title: 'Verificar integridade',
            href: `/documentos/${documento.id}/verificar`,
        },
    ];

    const verificarDeNovo = () =>
        router.reload({
            onStart: () => setReverificando(true),
            onFinish: () => setReverificando(false),
        });

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Verificar: ${documento.titulo}`} />

            <Page size="narrow">
                <PageHeader
                    icon={ShieldCheck}
                    eyebrow="Verificação de integridade"
                    title={documento.titulo}
                    description="O hash SHA-256 do arquivo armazenado foi recalculado agora e comparado com o valor registrado na digitalização."
                    actions={
                        <Button variant="outline" asChild>
                            <Link href={`/documentos/${documento.id}`}>
                                <ArrowLeft />
                                Voltar ao documento
                            </Link>
                        </Button>
                    }
                />

                {integro ? (
                    <Callout
                        tone="success"
                        size="lg"
                        icon={ShieldCheck}
                        title="Documento íntegro"
                    >
                        O hash do arquivo corresponde ao valor original. O
                        documento não foi alterado desde a digitalização.
                    </Callout>
                ) : (
                    <Callout
                        tone="danger"
                        size="lg"
                        icon={ShieldAlert}
                        title="Integridade comprometida"
                    >
                        O hash do arquivo <strong>não</strong> corresponde ao
                        valor original. O documento pode ter sido alterado ou
                        corrompido. Registre a ocorrência e acione o
                        administrador do sistema.
                    </Callout>
                )}

                <section
                    className="bg-card space-y-5 rounded-2xl border p-5 shadow-sm sm:p-6"
                    aria-labelledby="titulo-comparacao"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 id="titulo-comparacao" className="font-semibold">
                            Comparação de hashes
                        </h2>
                        <StatusPill
                            tom={integro ? 'success' : 'danger'}
                            icone={integro ? ShieldCheck : ShieldAlert}
                        >
                            {integro ? 'Hashes idênticos' : 'Hashes diferentes'}
                        </StatusPill>
                    </div>
                    <HashBlock
                        label="Hash original (registrado na digitalização)"
                        value={documento.hash_sha256}
                    />
                    <HashBlock
                        label="Hash atual (recalculado agora)"
                        value={hash_atual}
                        tone={integro ? 'success' : 'danger'}
                    />
                    <p className="text-muted-foreground flex items-center gap-2 text-xs">
                        <FileText className="size-3.5" aria-hidden />
                        Arquivo:{' '}
                        <span className="font-mono">
                            {documento.caminho_arquivo.split('/').pop()}
                        </span>
                    </p>
                </section>

                <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
                    <Button
                        variant="outline"
                        onClick={verificarDeNovo}
                        loading={reverificando}
                        loadingText="Verificando…"
                    >
                        <RefreshCw />
                        Verificar novamente
                    </Button>
                    <Button asChild>
                        <a href={`/documentos/${documento.id}/download`}>
                            <Download />
                            Baixar PDF
                        </a>
                    </Button>
                </div>
            </Page>
        </AppLayout>
    );
}
