import { Head } from '@inertiajs/react';
import { AlertTriangle, PencilLine } from 'lucide-react';
import { Page, PageHeader } from '@/components/sis/page';
import { StatusPill } from '@/components/sis/status-pill';
import { TtdForm } from '@/components/ttd/ttd-form';
import AppLayout from '@/layouts/app-layout';
import { pluralizar } from '@/lib/format';
import type { BreadcrumbItem } from '@/types';

interface TTD {
    id: number;
    tipo_documental: string;
    prazo_guarda_corrente: number;
    prazo_guarda_intermediaria: number;
    destinacao_final: 'GUARDA_PERMANENTE' | 'ELIMINACAO';
    base_legal: string | null;
    observacoes: string | null;
    documentos_count?: number;
}

export default function Edit({ ttd }: { ttd: TTD }) {
    const vinculados = ttd.documentos_count ?? 0;

    const breadcrumbs: BreadcrumbItem[] = [
        { title: 'Temporalidade (TTD)', href: '/ttd' },
        { title: ttd.tipo_documental, href: `/ttd/${ttd.id}/edit` },
        { title: 'Editar', href: `/ttd/${ttd.id}/edit` },
    ];

    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title={`Editar: ${ttd.tipo_documental}`} />

            <Page size="narrow">
                <PageHeader
                    icon={PencilLine}
                    eyebrow="Editar TTD"
                    title={ttd.tipo_documental}
                    description="Ajuste prazos, destinação e fundamentação legal."
                >
                    {vinculados > 0 && (
                        <StatusPill tom="info">
                            {pluralizar(
                                vinculados,
                                'documento vinculado',
                                'documentos vinculados',
                            )}
                        </StatusPill>
                    )}
                </PageHeader>

                {vinculados > 0 && (
                    <div
                        role="note"
                        className="flex gap-3 rounded-2xl bg-amber-500/10 p-4 text-sm text-amber-900 ring-1 ring-amber-500/25 dark:text-amber-200"
                    >
                        <AlertTriangle
                            className="mt-0.5 size-5 shrink-0"
                            aria-hidden
                        />
                        <p>
                            <strong>Atenção:</strong> esta TTD rege{' '}
                            {pluralizar(vinculados, 'documento', 'documentos')}.
                            Alterar prazos ou a destinação final muda o ciclo de
                            vida de todos eles.
                        </p>
                    </div>
                )}

                <TtdForm
                    metodo="put"
                    url={`/ttd/${ttd.id}`}
                    rotuloEnviar="Salvar alterações"
                    inicial={{
                        tipo_documental: ttd.tipo_documental,
                        prazo_guarda_corrente: ttd.prazo_guarda_corrente,
                        prazo_guarda_intermediaria:
                            ttd.prazo_guarda_intermediaria,
                        destinacao_final: ttd.destinacao_final,
                        base_legal: ttd.base_legal ?? '',
                        observacoes: ttd.observacoes ?? '',
                    }}
                />
            </Page>
        </AppLayout>
    );
}
