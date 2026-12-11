<?php

namespace App\Console\Commands;

use App\Models\DocumentoDigitalizado;
use Illuminate\Console\Command;
use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Support\Facades\Storage;

/**
 * Move os PDFs digitalizados do disco "public" (servido pela web sem
 * autenticação) para o disco privado "digitalized_documents".
 *
 * Idempotente: documentos já presentes no destino são ignorados.
 * A origem só é apagada depois que o SHA-256 da cópia confere com o da origem.
 */
class MigrarDocumentosParaDiscoPrivado extends Command
{
    protected $signature = 'digitalized-docs:migrar-disco-privado
        {--dry-run : Apenas lista o que seria feito}
        {--manter-origem : Não apaga o arquivo do disco público após copiar}';

    protected $description = 'Move os PDFs do disco público para o disco privado do acervo (EDS §4.3).';

    public function handle(): int
    {
        $origem = Storage::disk('public');
        $destino = DocumentoDigitalizado::disco();
        $dryRun = (bool) $this->option('dry-run');
        $manterOrigem = (bool) $this->option('manter-origem');

        $contagem = ['migrados' => 0, 'ja_no_destino' => 0, 'ausentes' => 0, 'falhas' => 0, 'divergentes' => 0];

        DocumentoDigitalizado::query()
            ->whereNotNull('caminho_arquivo')
            ->chunkById(200, function ($documentos) use ($origem, $destino, $dryRun, $manterOrigem, &$contagem) {
                foreach ($documentos as $documento) {
                    $caminho = $documento->caminho_arquivo;

                    if ($destino->exists($caminho)) {
                        $contagem['ja_no_destino']++;

                        // Execução anterior interrompida após a cópia: só falta limpar a origem.
                        if (! $dryRun && ! $manterOrigem && $origem->exists($caminho)
                            && $this->hash($origem, $caminho) === $this->hash($destino, $caminho)) {
                            $origem->delete($caminho);
                        }

                        continue;
                    }

                    if (! $origem->exists($caminho)) {
                        $contagem['ausentes']++;
                        $this->warn("#{$documento->id}: arquivo ausente nos dois discos ({$caminho}).");

                        continue;
                    }

                    $hashOrigem = $this->hash($origem, $caminho);

                    // O arquivo é migrado mesmo divergente: é evidência, e a
                    // verificação de integridade vai acusá-lo.
                    if (! hash_equals((string) $documento->hash_sha256, $hashOrigem)) {
                        $contagem['divergentes']++;
                        $this->warn("#{$documento->id}: hash da origem difere do registrado no banco.");
                    }

                    if ($dryRun) {
                        $this->line("#{$documento->id}: seria migrado ({$caminho}).");
                        $contagem['migrados']++;

                        continue;
                    }

                    $stream = $origem->readStream($caminho);

                    try {
                        $destino->writeStream($caminho, $stream);
                    } finally {
                        if (is_resource($stream)) {
                            fclose($stream);
                        }
                    }

                    if ($this->hash($destino, $caminho) !== $hashOrigem) {
                        $destino->delete($caminho);
                        $contagem['falhas']++;
                        $this->error("#{$documento->id}: cópia corrompida, origem preservada.");

                        continue;
                    }

                    if (! $manterOrigem) {
                        $origem->delete($caminho);
                    }

                    $contagem['migrados']++;
                }
            });

        $this->table(
            ['Migrados', 'Já no destino', 'Ausentes', 'Hash divergente', 'Falhas'],
            [[$contagem['migrados'], $contagem['ja_no_destino'], $contagem['ausentes'], $contagem['divergentes'], $contagem['falhas']]]
        );

        if ($dryRun) {
            $this->info('Simulação: nenhum arquivo foi alterado.');
        }

        return $contagem['falhas'] > 0 ? self::FAILURE : self::SUCCESS;
    }

    private function hash(Filesystem $disco, string $caminho): string
    {
        $stream = $disco->readStream($caminho);

        try {
            $contexto = hash_init('sha256');
            hash_update_stream($contexto, $stream);

            return hash_final($contexto);
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }
    }
}
