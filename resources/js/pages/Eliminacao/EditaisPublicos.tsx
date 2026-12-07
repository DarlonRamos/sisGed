import { Head, Link } from '@inertiajs/react';
import { FileWarning } from 'lucide-react';
import LaiLayout from '@/layouts/lai-layout';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

interface Edital {
    id: number;
    numero: string;
    titulo: string;
    data_emissao: string | null;
    data_limite_impugnacao: string | null;
    status: string;
    documentos_count: number;
}

const STATUS_LABEL: Record<string, string> = {
    PUBLICADO: 'Aberto para impugnação',
    ATA_REGISTRADA: 'Ata registrada',
    CONCLUIDO: 'Concluído',
};

export default function EditaisPublicos({ editais }: { editais: Edital[] }) {
    return (
        <LaiLayout>
            <Head title="Editais de eliminação" />

            <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Editais de eliminação de documentos
                    </h1>
                    <p className="text-muted-foreground mt-2 max-w-3xl">
                        Consulta pública aos editais de eliminação do papel
                        original. Durante o prazo legal, qualquer cidadão pode
                        apresentar impugnação. As cópias digitais permanecem
                        disponíveis no Portal da Transparência.
                    </p>
                </div>

                {editais.length === 0 ? (
                    <Card>
                        <CardContent className="text-muted-foreground flex flex-col items-center gap-2 py-12 text-center">
                            <FileWarning className="h-8 w-8" />
                            <p>Nenhum edital publicado no momento.</p>
                        </CardContent>
                    </Card>
                ) : (
                    <div className="grid gap-4">
                        {editais.map((edital) => (
                            <Card key={edital.id}>
                                <CardHeader>
                                    <div className="flex flex-wrap items-start justify-between gap-2">
                                        <div>
                                            <CardTitle>
                                                <Link
                                                    href={`/editais/${edital.id}`}
                                                    className="hover:underline"
                                                >
                                                    {edital.numero}
                                                </Link>
                                            </CardTitle>
                                            <CardDescription>
                                                {edital.titulo}
                                            </CardDescription>
                                        </div>
                                        <Badge variant="secondary">
                                            {STATUS_LABEL[edital.status] ??
                                                edital.status}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="text-muted-foreground flex flex-wrap gap-x-6 gap-y-1 text-sm">
                                    <span>
                                        Emissão: {edital.data_emissao ?? '—'}
                                    </span>
                                    <span>
                                        Limite de impugnação:{' '}
                                        {edital.data_limite_impugnacao ?? '—'}
                                    </span>
                                    <span>
                                        Documentos: {edital.documentos_count}
                                    </span>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                )}
            </div>
        </LaiLayout>
    );
}
