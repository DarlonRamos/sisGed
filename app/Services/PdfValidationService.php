<?php

namespace App\Services;

/**
 * Análise técnica simples do PDF recebido.
 *
 * Não substitui um validador ISO completo (ex.: veraPDF), mas detecta:
 *  - se o arquivo é realmente um PDF (cabeçalho %PDF-);
 *  - se há marcação de PDF/A nos metadados (GTS_PDFA1 / pdfaid:part).
 *
 * O resultado é gravado no documento para transparência. Se não houver
 * marcação de PDF/A, o formato é registrado como "PDF" (e não mais como
 * "PDF/A-1b" fixo).
 */
class PdfValidationService
{
    /**
     * @return array{pdf: bool, pdfa: bool, pdfa_parte: ?string, formato: string}
     */
    public function analisar(string $caminho): array
    {
        $conteudo = @file_get_contents($caminho);

        if ($conteudo === false) {
            return [
                'pdf' => false,
                'pdfa' => false,
                'pdfa_parte' => null,
                'formato' => 'DESCONHECIDO',
            ];
        }

        $pdf = str_starts_with(ltrim($conteudo), '%PDF-');
        $pdfa = false;
        $parte = null;

        if ($pdf) {
            // PDF/A normalmente declara GTS_PDFA1 no OutputIntent ou
            // pdfaid:part no XMP. A busca textual cobre os dois casos.
            if (str_contains($conteudo, 'GTS_PDFA1')) {
                $pdfa = true;
            }

            if (preg_match('/<pdfaid:part[^>]*>\s*([0-9]+)/i', $conteudo, $m)) {
                $pdfa = true;
                $parte = $m[1];
            }

            if (preg_match('/pdfaid:part["\']?\s*[=:]\s*["\']?([0-9]+)/i', $conteudo, $m) && $parte === null) {
                $pdfa = true;
                $parte = $m[1];
            }
        }

        return [
            'pdf' => $pdf,
            'pdfa' => $pdfa,
            'pdfa_parte' => $parte,
            'formato' => $pdfa ? 'PDF/A'.($parte ? '-'.$parte : '') : 'PDF',
        ];
    }
}
