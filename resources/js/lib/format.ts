/**
 * Formatadores pt-BR usados em todo o sistema.
 * Todos aceitam null/undefined e devolvem '—' para manter as tabelas alinhadas.
 */

const VAZIO = '—';

function paraData(valor: string | Date | null | undefined): Date | null {
    if (!valor) {
        return null;
    }

    // "2026-12-11" (sem hora) é tratado como data local, não UTC.
    if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        const [ano, mes, dia] = valor.split('-').map(Number);

        return new Date(ano, mes - 1, dia);
    }

    const data = valor instanceof Date ? valor : new Date(valor);

    return Number.isNaN(data.getTime()) ? null : data;
}

export function formatarData(valor: string | Date | null | undefined): string {
    const data = paraData(valor);

    return data ? data.toLocaleDateString('pt-BR') : VAZIO;
}

export function formatarDataHora(
    valor: string | Date | null | undefined,
): string {
    const data = paraData(valor);

    return data
        ? data.toLocaleString('pt-BR', {
              day: '2-digit',
              month: '2-digit',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
          })
        : VAZIO;
}

export function formatarTempoRelativo(
    valor: string | Date | null | undefined,
): string {
    const data = paraData(valor);

    if (!data) {
        return VAZIO;
    }

    const segundos = Math.round((data.getTime() - Date.now()) / 1000);
    const rtf = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' });
    const unidades: Array<[Intl.RelativeTimeFormatUnit, number]> = [
        ['year', 31536000],
        ['month', 2592000],
        ['week', 604800],
        ['day', 86400],
        ['hour', 3600],
        ['minute', 60],
    ];

    for (const [unidade, emSegundos] of unidades) {
        if (Math.abs(segundos) >= emSegundos) {
            return rtf.format(Math.round(segundos / emSegundos), unidade);
        }
    }

    return 'agora mesmo';
}

export function formatarTamanho(bytes: number | null | undefined): string {
    if (bytes === null || bytes === undefined) {
        return VAZIO;
    }

    if (bytes < 1024) {
        return `${bytes} B`;
    }

    const unidades = ['KB', 'MB', 'GB', 'TB'];
    let valor = bytes / 1024;
    let indice = 0;

    while (valor >= 1024 && indice < unidades.length - 1) {
        valor /= 1024;
        indice++;
    }

    return `${valor.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${unidades[indice]}`;
}

export function formatarNumero(valor: number | null | undefined): string {
    return valor === null || valor === undefined
        ? VAZIO
        : valor.toLocaleString('pt-BR');
}

/** Encurta um hash SHA-256 para exibição: "aee263f1…66fbc6". */
export function abreviarHash(
    hash: string | null | undefined,
    lado = 8,
): string {
    if (!hash) {
        return VAZIO;
    }

    return hash.length <= lado * 2 + 1
        ? hash
        : `${hash.slice(0, lado)}…${hash.slice(-lado)}`;
}

export function pluralizar(
    quantidade: number,
    singular: string,
    plural: string,
): string {
    return `${formatarNumero(quantidade)} ${quantidade === 1 ? singular : plural}`;
}
