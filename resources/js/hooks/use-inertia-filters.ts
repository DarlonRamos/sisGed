import { router } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';

export type ValoresFiltro = Record<string, string | undefined>;

type Opcoes<T extends ValoresFiltro> = {
    /** URL da listagem (ex.: '/documentos'). */
    url: string;
    /** Filtros atuais vindos do servidor (props.filtros). */
    initial: Partial<T>;
    /** Chaves aplicadas com debounce (campos de texto). */
    debounceKeys?: Array<keyof T>;
    debounceMs?: number;
    /** Chaves que não contam como "filtro ativo" (ordenação, por página...). */
    ignoreForCount?: Array<keyof T>;
};

function limpar(valores: ValoresFiltro): ValoresFiltro {
    return Object.fromEntries(
        Object.entries(valores).filter(
            ([, valor]) =>
                valor !== undefined && valor !== '' && valor !== null,
        ),
    );
}

/**
 * Estado de filtros sincronizado com a query string via Inertia.
 *
 * - `set('status', 'ASSINADO')` aplica na hora;
 * - chaves em `debounceKeys` (busca) aplicam após o usuário parar de digitar;
 * - a página volta para 1 a cada mudança de filtro;
 * - estado e scroll da tela são preservados (sem "pulo").
 */
export function useInertiaFilters<T extends ValoresFiltro>({
    url,
    initial,
    debounceKeys = [],
    debounceMs = 400,
    ignoreForCount = [],
}: Opcoes<T>) {
    const [valores, setValores] = useState<Partial<T>>(initial);
    // Espelho síncrono do estado: os efeitos (visitas) ficam fora dos
    // updaters do setState, que rodam duas vezes no StrictMode.
    const atual = useRef<Partial<T>>(initial);
    const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
    const chavesDebounce = useRef(debounceKeys);
    const chavesIgnoradas = useRef(ignoreForCount);

    useEffect(() => () => clearTimeout(timer.current), []);

    const visitar = useCallback(
        (novos: Partial<T>) => {
            router.get(url, limpar({ ...novos, page: undefined }), {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            });
        },
        [url],
    );

    const aplicar = useCallback(
        (novos: Partial<T>, comDebounce: boolean) => {
            atual.current = novos;
            setValores(novos);
            clearTimeout(timer.current);

            if (comDebounce) {
                timer.current = setTimeout(() => visitar(novos), debounceMs);
            } else {
                visitar(novos);
            }
        },
        [visitar, debounceMs],
    );

    const set = useCallback(
        <K extends keyof T>(chave: K, valor: T[K] | undefined) => {
            aplicar(
                { ...atual.current, [chave]: valor },
                chavesDebounce.current.includes(chave),
            );
        },
        [aplicar],
    );

    const setMany = useCallback(
        (parciais: Partial<T>) =>
            aplicar({ ...atual.current, ...parciais }, false),
        [aplicar],
    );

    const replace = useCallback(
        (novos: Partial<T>) => aplicar(novos, false),
        [aplicar],
    );

    const clear = useCallback(() => {
        const mantidos = Object.fromEntries(
            chavesIgnoradas.current.map((chave) => [
                chave,
                atual.current[chave],
            ]),
        ) as Partial<T>;

        replace(mantidos);
    }, [replace]);

    const activeCount = Object.entries(valores).filter(
        ([chave, valor]) =>
            valor !== undefined &&
            valor !== '' &&
            !ignoreForCount.includes(chave as keyof T),
    ).length;

    return { values: valores, set, setMany, replace, clear, activeCount };
}

export type FiltrosInertia<T extends ValoresFiltro> = ReturnType<
    typeof useInertiaFilters<T>
>;
