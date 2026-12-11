import { Head } from '@inertiajs/react';
import AppearanceTabs from '@/components/appearance-tabs';
import { SectionTitle } from '@/components/sis/page';

export default function Appearance() {
    return (
        <>
            <Head title="Aparência" />

            <section className="bg-card space-y-5 rounded-2xl border p-5 shadow-sm sm:p-6">
                <SectionTitle
                    title="Tema"
                    description="Escolha entre claro, escuro ou automático (segue o sistema operacional)."
                />
                <AppearanceTabs />
                <p className="text-muted-foreground text-xs">
                    Dica: o botão de sol/lua no topo de qualquer tela também
                    alterna o tema.
                </p>
            </section>
        </>
    );
}

Appearance.layout = {
    breadcrumbs: [{ title: 'Aparência', href: '/settings/appearance' }],
};
