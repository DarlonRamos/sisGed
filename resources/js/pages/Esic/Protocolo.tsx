import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, Search } from 'lucide-react';
import LaiLayout from '@/layouts/lai-layout';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

interface Props {
    protocolo: string;
    prazo_resposta: string | null;
    data_pedido: string | null;
}

export default function Protocolo({
    protocolo,
    prazo_resposta,
    data_pedido,
}: Props) {
    return (
        <LaiLayout>
            <Head title="Pedido registrado" />

            <div className="mx-auto max-w-2xl px-4 py-12">
                <Card>
                    <CardHeader className="text-center">
                        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
                        <CardTitle className="mt-3 text-2xl">
                            Pedido registrado com sucesso
                        </CardTitle>
                        <CardDescription>
                            Guarde o número de protocolo para acompanhar a
                            resposta.
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="bg-muted rounded-lg p-6 text-center">
                            <div className="text-muted-foreground text-xs uppercase">
                                Protocolo
                            </div>
                            <div className="mt-1 font-mono text-2xl font-bold">
                                {protocolo}
                            </div>
                        </div>

                        <div className="grid gap-2 text-sm">
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Registrado em
                                </span>
                                <span>{data_pedido ?? '—'}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-muted-foreground">
                                    Prazo de resposta
                                </span>
                                <span>{prazo_resposta ?? '—'}</span>
                            </div>
                        </div>

                        <div className="flex flex-wrap justify-center gap-2">
                            <Button asChild>
                                <Link href="/esic/acompanhar">
                                    <Search className="mr-2 h-4 w-4" />
                                    Acompanhar pedido
                                </Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href="/esic">Novo pedido</Link>
                            </Button>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </LaiLayout>
    );
}
