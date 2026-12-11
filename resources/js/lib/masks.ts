/**
 * Máscaras e validações de entrada (pt-BR).
 * Cada máscara recebe o texto digitado e devolve o texto formatado,
 * aceitando colagem de valores com ou sem pontuação.
 */

export type TipoMascara = 'cpf' | 'cnpj' | 'telefone' | 'cep' | 'numero';

export function somenteDigitos(valor: string): string {
    return valor.replace(/\D/g, '');
}

function aplicarPadrao(digitos: string, padrao: string): string {
    let resultado = '';
    let indice = 0;

    for (const caractere of padrao) {
        if (indice >= digitos.length) {
            break;
        }

        if (caractere === '#') {
            resultado += digitos[indice++];
        } else {
            resultado += caractere;
        }
    }

    return resultado;
}

export const mascaras: Record<
    TipoMascara,
    {
        formatar: (valor: string) => string;
        maxLength: number;
        inputMode: 'numeric' | 'tel';
    }
> = {
    cpf: {
        formatar: (v) =>
            aplicarPadrao(somenteDigitos(v).slice(0, 11), '###.###.###-##'),
        maxLength: 14,
        inputMode: 'numeric',
    },
    cnpj: {
        formatar: (v) =>
            aplicarPadrao(somenteDigitos(v).slice(0, 14), '##.###.###/####-##'),
        maxLength: 18,
        inputMode: 'numeric',
    },
    telefone: {
        formatar: (v) => {
            const digitos = somenteDigitos(v).slice(0, 11);

            return digitos.length > 10
                ? aplicarPadrao(digitos, '(##) #####-####')
                : aplicarPadrao(digitos, '(##) ####-####');
        },
        maxLength: 15,
        inputMode: 'tel',
    },
    cep: {
        formatar: (v) =>
            aplicarPadrao(somenteDigitos(v).slice(0, 8), '#####-###'),
        maxLength: 9,
        inputMode: 'numeric',
    },
    numero: {
        formatar: (v) => somenteDigitos(v),
        maxLength: 12,
        inputMode: 'numeric',
    },
};

/** Validação de CPF pelos dígitos verificadores (mesma regra de App\Rules\ValidCpf). */
export function cpfValido(valor: string): boolean {
    const cpf = somenteDigitos(valor);

    if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) {
        return false;
    }

    for (let posicao = 9; posicao < 11; posicao++) {
        let soma = 0;

        for (let i = 0; i < posicao; i++) {
            soma += Number(cpf[i]) * (posicao + 1 - i);
        }

        const digito = ((soma * 10) % 11) % 10;

        if (digito !== Number(cpf[posicao])) {
            return false;
        }
    }

    return true;
}

export function emailValido(valor: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(valor.trim());
}
