import { useEffect, useState } from 'react';

/** Devolve `valor` somente depois de `atraso` ms sem mudanças. */
export function useDebounce<T>(valor: T, atraso = 400): T {
    const [debounced, setDebounced] = useState(valor);

    useEffect(() => {
        const timer = setTimeout(() => setDebounced(valor), atraso);

        return () => clearTimeout(timer);
    }, [valor, atraso]);

    return debounced;
}
