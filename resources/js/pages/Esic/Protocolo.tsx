import { Head, Link } from '@inertiajs/react';
import { Check, Copy, PlusCircle, Search } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import LaiLayout from '@/layouts/lai-layout';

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
    const [copiado, setCopiado] = useState(false);

    const copiar = async () => {
        try {
            await navigator.clipboard.writeText(protocolo);
            setCopiado(true);
            toast.success('Protocolo copiado');
            setTimeout(() => setCopiado(false), 2000);
        } catch {
            toast.error('Não foi possível copiar. Anote o número manualmente.');
        }
    };

    return (
        <LaiLayout>
            <Head title="Pedido registrado" />

            <div className="mx-auto max-w-xl px-4 py-12 sm:py-16">
                <div className="bg-card animate-in-up relative overflow-hidden rounded-3xl border p-6 text-center shadow-lg shadow-indigo-500/10 sm:p-10">
                    <div
                        className="pointer-events-none absolute -top-20 left-1/2 size-60 -translate-x-1/2 rounded-full bg-emerald-500/15 blur-3xl"
                        aria-hidden
                    />

                    <span className="relative mx-auto flex size-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                        <span
                            className="absolute inset-0 animate-ping rounded-full bg-emerald-500/20 [animation-iteration-count:2]"
                            aria-hidden
                        />
                        <Check
                            className="size-8"
                            strokeWidth={2.5}
                            aria-hidden
                        />
                    </span>

                    <h1
                        className="mt-5 text-2xl font-bold tracking-tight"
                        role="status"
                    >
                        Pedido registrado com sucesso
                    </h1>
                    <p className="text-muted-foreground mt-2 text-sm">
                        Guarde o número de protocolo: você vai precisar dele (e
                        do seu e-mail) para acompanhar a resposta.
                    </p>

                    <div className="bg-muted/60 mt-6 rounded-2xl border border-dashed p-5">
                        <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                            Protocolo
                        </p>
                        <div className="mt-1 flex items-center justify-center gap-2">
                            <span className="font-mono text-2xl font-bold tracking-wider select-all sm:text-3xl">
                                {protocolo}
                            </span>
                            <Button
                                variant="ghost"
                                size="icon-sm"
                                onClick={copiar}
                                aria-label="Copiar número do protocolo"
                            >
                                {copiado ? (
                                    <Check className="text-emerald-600" />
                                ) : (
                                    <Copy />
                                )}
                            </Button>
                        </div>
                    </div>

                    <dl className="mt-6 grid grid-cols-2 gap-3 text-left text-sm">
                        <div className="rounded-xl border p-3">
                            <dt className="text-muted-foreground text-xs">
                                Registrado em
                            </dt>
                            <dd className="mt-0.5 font-medium">
                                {data_pedido ?? '—'}
                            </dd>
                        </div>
                        <div className="rounded-xl border p-3">
                            <dt className="text-muted-foreground text-xs">
                                Prazo de resposta
                            </dt>
                            <dd className="mt-0.5 font-medium">
                                {prazo_resposta ?? '—'}
                            </dd>
                        </div>
                    </dl>

                    <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
                        <Button asChild>
                            <Link href="/esic/acompanhar">
                                <Search />
                                Acompanhar pedido
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="/esic">
                                <PlusCircle />
                                Novo pedido
                            </Link>
                        </Button>
                    </div>
                </div>
            </div>
        </LaiLayout>
    );
}
