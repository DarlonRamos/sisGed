<?php

namespace App\Console\Commands;

use App\Models\DocumentoDigitalizado;
use App\Models\TrilhaAuditoria;
use Illuminate\Console\Command;

class VerifyDocumentIntegrity extends Command
{
    protected $signature = 'digitalized-docs:verify-integrity
                            {--tenant=default : Tenant a verificar (use * para todos)}
                            {--json : Saída em JSON}
                            {--sem-auditoria : Não grava o resultado na trilha}';

    protected $description = 'Recalcula o SHA-256 dos documentos e compara com o hash gravado.';

    public function handle(): int
    {
        $tenant = $this->option('tenant');
        $comoJson = (bool) $this->option('json');
        $registrarAuditoria = ! $this->option('sem-auditoria');

        $resultados = [];
        $falhas = 0;

        DocumentoDigitalizado::query()
            ->when($tenant && $tenant !== '*', fn ($query) => $query->where('tenant_id', $tenant))
            ->chunkById(200, function ($documentos) use (&$resultados, &$falhas, $registrarAuditoria) {
                foreach ($documentos as $documento) {
                    $hashAtual = $documento->hashDoArquivo();

                    if ($hashAtual === null) {
                        $status = 'ARQUIVO_AUSENTE';
                        $confere = false;
                    } else {
                        $confere = hash_equals((string) $documento->hash_sha256, $hashAtual);
                        $status = $confere ? 'OK' : 'ALTERADO';
                    }

                    if (! $confere) {
                        $falhas++;
                    }

                    if ($registrarAuditoria) {
                        TrilhaAuditoria::create([
                            'documento_digitalizado_id' => $documento->id,
                            'usuario_id' => null,
                            'acao' => 'VERIFICOU',
                            'origem' => 'SISTEMA',
                            'detalhes' => [
                                'verificacao' => 'PERIODICA',
                                'confere' => $confere,
                                'status' => $status,
                                'hash_gravado' => $documento->hash_sha256,
                                'hash_calculado' => $hashAtual,
                            ],
                            'ip_origem' => null,
                            'user_agent' => null,
                        ]);
                    }

                    $resultados[] = [
                        'id' => $documento->id,
                        'titulo' => $documento->titulo,
                        'status' => $status,
                        'confere' => $confere,
                        'hash_calculado' => $hashAtual,
                    ];
                }
            });

        if ($comoJson) {
            $this->output->writeln(json_encode([
                'total' => count($resultados),
                'falhas' => $falhas,
                'resultados' => $resultados,
            ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

            return $falhas === 0 ? self::SUCCESS : self::FAILURE;
        }

        if ($resultados === []) {
            $this->info('Nenhum documento encontrado para verificar.');

            return self::SUCCESS;
        }

        $this->table(
            ['ID', 'Título', 'Status', 'Confere'],
            array_map(fn (array $r) => [
                $r['id'],
                $r['titulo'],
                $r['status'],
                $r['confere'] ? 'sim' : 'NÃO',
            ], $resultados)
        );

        if ($falhas > 0) {
            $this->error("{$falhas} documento(s) com problema de integridade.");

            return self::FAILURE;
        }

        $this->info('Todos os documentos estão íntegros.');

        return self::SUCCESS;
    }
}
