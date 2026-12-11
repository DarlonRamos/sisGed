import { Head, Link } from '@inertiajs/react';
import {
    ArrowRight,
    CalendarClock,
    CalendarDays,
    FileStack,
    Gavel,
    Info,
} from 'lucide-react';
import { EmptyState } from '@/components/sis/empty-state';
import { StatusPill } from '@/components/sis/status-pill';
import LaiLayout from '@/layouts/lai-layout';
import { pluralizar } from '@/lib/format';
import { statusEdital, type Grupo } from '@/lib/status';

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    status: string;
    documentos_count: number;
}

/** No portal, "Publicado" é apresentado ao cidadão como "Aberto para impugnação". */
const statusPublico: Grupo = {
    ...statusEdital,
    PUBLICADO: {
        ...statusEdital.PUBLICADO,
        rotulo: 'Aberto para impugnação',
        tom: 'warning',
    },
};

export default function EditaisPublicos({ editais }: { editais: Edital[] }) {
    const abertos = editais.filter((e) => e.status === 'PUBLICADO').length;

    return (
        <LaiLayout>
            <Head title="Editais de eliminação" />

            <section className="border-b bg-gradient-to-b from-indigo-500/[0.06] to-transparent">
                <div className="animate-in-up mx-auto max-w-6xl px-4 py-10 sm:py-14">
                    <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                        <Gavel className="size-3.5" aria-hidden />
                        Resolução CONARQ nº 40/2014
                    </span>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                        Editais de eliminação de documentos
                    </h1>
                    <p className="text-muted-foreground mt-3 max-w-3xl text-pretty">
                        Consulta pública aos editais de eliminação do papel
                        original. Durante o prazo legal, qualquer cidadão pode
                        apresentar impugnação. As cópias digitais continuam
                        disponíveis no Portal da Transparência.
                    </p>
                    {abertos > 0 && (
                        <p className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-sm font-medium text-amber-800 dark:text-amber-300">
                            <Info className="size-4" aria-hidden />
                            {pluralizar(
                                abertos,
                                'edital aberto',
                                'editais abertos',
                            )}{' '}
                            para impugnação agora.
                        </p>
                    )}
                </div>
            </section>

            <div className="mx-auto max-w-6xl px-4 py-8">
                {editais.length === 0 ? (
                    <EmptyState
                        icon={FileStack}
                        title="Nenhum edital publicado"
                        description="Quando houver um edital de eliminação, ele aparecerá aqui."
                    />
                ) : (
                    <ul className="grid gap-4 md:grid-cols-2">
                        {editais.map((edital) => (
                            <li key={edital.id}>
                                <Link
                                    href={`/editais/${edital.id}`}
                                    className="group bg-card focus-visible:ring-ring/40 flex h-full flex-col rounded-2xl border p-5 shadow-sm transition-all duration-300 outline-none hover:-translate-y-0.5 hover:shadow-lg hover:shadow-indigo-500/10 focus-visible:ring-[3px]"
                                >
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-mono text-sm font-semibold">
                                                {edital.numero}
                                            </p>
                                            <p className="text-muted-foreground mt-0.5 line-clamp-2 text-sm">
                                                {edital.titulo}
                                            </p>
                                        </div>
                                        <StatusPill
                                            grupo={statusPublico}
                                            valor={edital.status}
                                            size="sm"
                                        />
                                    </div>
                                    <dl className="text-muted-foreground mt-4 grid grid-cols-3 gap-2 text-xs">
                                        <div>
                                            <dt className="flex items-center gap-1">
                                                <CalendarDays
                                                    className="size-3.5"
                                                    aria-hidden
                                                />{' '}
                                                Emissão
                                            </dt>
                                            <dd className="text-foreground mt-0.5 font-medium">
                                                {edital.data_emissao ?? '—'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="flex items-center gap-1">
                                                <CalendarClock
                                                    className="size-3.5"
                                                    aria-hidden
                                                />{' '}
                                                Impugnar até
                                            </dt>
                                            <dd className="text-foreground mt-0.5 font-medium">
                                                {edital.data_limite_impugnacao ??
                                                    '—'}
                                            </dd>
                                        </div>
                                        <div>
                                            <dt className="flex items-center gap-1">
                                                <FileStack
                                                    className="size-3.5"
                                                    aria-hidden
                                                />{' '}
                                                Documentos
                                            </dt>
                                            <dd className="text-foreground mt-0.5 font-medium">
                                                {edital.documentos_count}
                                            </dd>
                                        </div>
                                    </dl>
                                    <span className="text-primary mt-4 inline-flex items-center gap-1 text-sm font-medium">
                                        Ver edital
                                        <ArrowRight
                                            className="size-4 transition-transform group-hover:translate-x-0.5"
                                            aria-hidden
                                        />
                                    </span>
                                </Link>
                            </li>
                        ))}
                    </ul>
                )}
            </div>
        </LaiLayout>
    );
}
