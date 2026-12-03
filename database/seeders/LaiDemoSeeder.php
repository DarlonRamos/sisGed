<?php

namespace Database\Seeders;

use App\Models\DocumentoDigitalizado;
use App\Models\TabelaTemporalidade;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * Cria uma TTD e um documento público de demonstração para testar o Portal LAI.
 *
 * Uso: php artisan db:seed --class=LaiDemoSeeder
 * É idempotente: rodar de novo não duplica os registros.
 */
class LaiDemoSeeder extends Seeder
{
    public function run(): void
    {
        $ttd = TabelaTemporalidade::firstOrCreate(
            ['tipo_documental' => 'Ofício'],
            [
                'prazo_guarda_corrente' => 5,
                'prazo_guarda_intermediaria' => 10,
                'destinacao_final' => 'GUARDA_PERMANENTE',
                'base_legal' => 'Decreto nº 10.278/2020',
                'observacoes' => 'TTD de demonstração do Portal LAI',
            ]
        );

        if (DocumentoDigitalizado::where('titulo', 'Ofício de Exemplo 001/2026')->exists()) {
            $this->command?->info('Documento de demonstração já existe.');

            return;
        }

        $html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><style>
            body{font-family:DejaVu Sans,sans-serif;font-size:13px;color:#111827}
            h1{color:#1d4ed8;font-size:20px} .box{margin-top:20px;padding:12px;background:#eff6ff;border:1px solid #bfdbfe}
        </style></head><body>
            <h1>SisGED — Documento de Exemplo</h1>
            <p><strong>Ofício de Exemplo 001/2026</strong></p>
            <p>Este PDF foi gerado apenas para demonstração do Portal da Transparência (LAI).</p>
            <div class="box">
                <p>Ele serve para testar o download da cópia autenticada (ZIP), o espelho de metadados
                e a verificação do hash SHA-256 pelo QR Code.</p>
            </div>
            <p>Data de geração: '.now()->format('d/m/Y H:i:s').'</p>
        </body></html>';

        $pdf = Pdf::loadHTML($html)->setPaper('a4')->output();
        $hash = hash('sha256', $pdf);
        $caminho = 'documentos/2026/12/02/'.$hash.'.pdf';

        Storage::disk('public')->put($caminho, $pdf);

        DocumentoDigitalizado::create([
            'titulo' => 'Ofício de Exemplo 001/2026',
            'assunto' => 'Documento de demonstração do Portal LAI',
            'data_emissao_original_papel' => now()->toDateString(),
            'localizacao_fisica_original' => 'Arquivo Central — Caixa 001',
            'tipo_documental' => 'Ofício',
            'tabela_temporalidade_id' => $ttd->id,
            'suporte_original' => 'PAPEL',
            'caminho_arquivo' => $caminho,
            'hash_sha256' => $hash,
            'tamanho_arquivo' => strlen($pdf),
            'formato_arquivo' => 'PDF/A-1b',
            'resolucao_dpi' => 300,
            'data_hora_digitalizacao' => now(),
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador de Demonstração',
            'equipamento_scanner' => 'Scanner de Mesa',
            'destinacao_final' => 'GUARDA_PERMANENTE',
            'status' => 'DIGITALIZADO',
            'publico' => true,
            'tenant_id' => 'default',
        ]);

        $this->command?->info('Documento de demonstração criado e publicado no Portal LAI.');
    }
}
