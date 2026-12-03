<?php

namespace App\Services;

use App\Models\AssinaturaDocumento;
use App\Models\DocumentoDigitalizado;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

/**
 * Assinatura digital de documentos.
 *
 * Hoje o sistema registra apenas assinaturas SIMULADAS (sem validade jurídica),
 * úteis para demonstrar o fluxo. A assinatura real ICP-Brasil entra pelo método
 * assinarComCertificado(), que hoje apenas informa que falta o certificado.
 */
class AssinaturaService
{
    /**
     * Calcula o SHA-256 do PDF que está no storage.
     */
    public function hashDoArquivo(DocumentoDigitalizado $documento): string
    {
        $disco = Storage::disk('public');

        if (! $disco->exists($documento->caminho_arquivo)) {
            throw new RuntimeException('Arquivo do documento não encontrado no storage.');
        }

        return hash('sha256', $disco->get($documento->caminho_arquivo));
    }

    /**
     * Registra uma assinatura simulada (sem validade jurídica).
     *
     * Importante: NÃO altera o status do documento para ASSINADO.
     * Portanto não libera a publicação no Portal LAI.
     */
    public function assinarSimulada(DocumentoDigitalizado $documento, User $usuario): AssinaturaDocumento
    {
        if ($documento->assinaturaAtiva()->exists()) {
            throw new RuntimeException('O documento já possui uma assinatura ativa.');
        }

        $hash = $this->hashDoArquivo($documento);

        return DB::transaction(function () use ($documento, $usuario, $hash) {
            return $documento->assinaturas()->create([
                'usuario_id' => $usuario->id,
                'tipo' => AssinaturaDocumento::TIPO_SIMULADA,
                'status' => AssinaturaDocumento::STATUS_ASSINADA,
                'algoritmo' => 'SHA-256 (simulada)',
                'hash_documento' => $hash,
                'hash_assinatura' => null,
                'certificado_titular' => 'Assinatura simulada — sem certificado digital',
                'assinado_em' => now(),
                'detalhes' => [
                    'simulada' => true,
                    'aviso' => 'Sem validade jurídica. Registro criado para demonstração/teste do fluxo.',
                    'usuario_nome' => $usuario->name,
                    'usuario_email' => $usuario->email,
                ],
            ]);
        });
    }

    /**
     * Ponto de extensão para a assinatura real ICP-Brasil.
     *
     * Quando houver certificado A1/A3 configurado, este método deverá:
     *  1. abrir o certificado (.pfx) com a senha;
     *  2. assinar o PDF (PAdES/CAdES) e obter o carimbo do tempo;
     *  3. gravar certificado_titular/emissor/serial/validade e hash_assinatura;
     *  4. marcar o documento como status = ASSINADO.
     *
     * @param  array<string, mixed>  $opcoes
     */
    public function assinarComCertificado(DocumentoDigitalizado $documento, User $usuario, array $opcoes = []): AssinaturaDocumento
    {
        throw new RuntimeException(
            'Assinatura ICP-Brasil ainda não configurada: é necessário um certificado digital A1 (.pfx) ou A3 (token).'
        );
    }

    /**
     * Revoga uma assinatura ativa.
     */
    public function revogar(AssinaturaDocumento $assinatura, ?string $motivo = null): void
    {
        if (! $assinatura->estaAtiva()) {
            throw new RuntimeException('Esta assinatura não está ativa.');
        }

        $assinatura->update([
            'status' => AssinaturaDocumento::STATUS_REVOGADA,
            'revogada_em' => now(),
            'motivo_revogacao' => $motivo ?? 'Removida pelo usuário.',
        ]);
    }

    /**
     * Confere se o arquivo atual ainda corresponde ao que foi assinado.
     *
     * @return array{confere: bool, hash_assinado: string, hash_atual: string}
     */
    public function conferir(AssinaturaDocumento $assinatura): array
    {
        $hashAtual = $this->hashDoArquivo($assinatura->documento);
        $confere = hash_equals($assinatura->hash_documento, $hashAtual);

        if (! $confere && $assinatura->estaAtiva()) {
            $assinatura->update(['status' => AssinaturaDocumento::STATUS_INVALIDA]);
        }

        return [
            'confere' => $confere,
            'hash_assinado' => $assinatura->hash_documento,
            'hash_atual' => $hashAtual,
        ];
    }
}
