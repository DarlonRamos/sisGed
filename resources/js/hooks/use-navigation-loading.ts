import { router } from '@inertiajs/react';
import { useEffect, useState } from 'react';

/**
 * `true` enquanto uma visita do Inertia para a MESMA rota está em andamento
 * (filtro, ordenação, paginação). Usado para trocar a tabela por skeletons.
 *
 * Navegações para outras telas não acionam o estado: a barra de progresso
 * global já cobre esse caso e a tela atual será desmontada.
 */
export function useNavigationLoading(atrasoMs = 150): boolean {
    const [carregando, setCarregando] = useState(false);

    useEffect(() => {
        let timer: ReturnType<typeof setTimeout> | undefined;

        const removerInicio = router.on('start', (event) => {
            const destino = event.detail.visit.url;

            if (destino.pathname !== window.location.pathname) {
                return;
            }

            // Pequeno atraso evita "piscar" skeleton em respostas instantâneas.
            timer = setTimeout(() => setCarregando(true), atrasoMs);
        });

        const removerFim = router.on('finish', () => {
            clearTimeout(timer);
            setCarregando(false);
        });

        return () => {
            clearTimeout(timer);
            removerInicio();
            removerFim();
        };
    }, [atrasoMs]);

    return carregando;
}
