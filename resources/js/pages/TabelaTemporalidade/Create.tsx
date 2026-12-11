import { Head } from '@inertiajs/react';
import { CalendarClock, Info } from 'lucide-react';
import { Page, PageHeader } from '@/components/sis/page';
import { TtdForm } from '@/components/ttd/ttd-form';
import AppLayout from '@/layouts/app-layout';
import type { BreadcrumbItem } from '@/types';

const breadcrumbs: BreadcrumbItem[] = [
    { title: 'Temporalidade (TTD)', href: '/ttd' },
    { title: 'Nova TTD', href: '/ttd/create' },
];

export default function Create() {
    return (
        <AppLayout breadcrumbs={breadcrumbs}>
            <Head title="Nova tabela de temporalidade" />

            <Page size="narrow">
                <PageHeader
                    icon={CalendarClock}
                    title="Nova tabela de temporalidade"
                    description="Defina por quanto tempo o tipo documental é guardado e qual é o destino final do papel."
                />

                <div className="bg-primary/5 ring-primary/15 flex gap-3 rounded-2xl p-4 text-sm ring-1">
                    <Info
                        className="text-primary mt-0.5 size-5 shrink-0"
                        aria-hidden
                    />
                    <p className="text-muted-foreground">
                        A <strong className="text-foreground">TTD</strong>{' '}
                        define o ciclo de vida do documento: quanto tempo ele
                        fica na repartição de origem (fase corrente), no arquivo
                        intermediário e se depois será eliminado ou preservado
                        permanentemente.
                    </p>
                </div>

                <TtdForm
                    metodo="post"
                    url="/ttd"
                    rotuloEnviar="Criar TTD"
                    inicial={{
                        tipo_documental: '',
                        prazo_guarda_corrente: 5,
                        prazo_guarda_intermediaria: 5,
                        destinacao_final: 'ELIMINACAO',
                        base_legal: '',
                        observacoes: '',
                    }}
                />
            </Page>
        </AppLayout>
    );
}
