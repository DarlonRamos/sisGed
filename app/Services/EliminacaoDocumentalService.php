<?php

namespace App\Services;

use App\Models\DocumentoDigitalizado;
use App\Models\EditalEliminacao;
use App\Models\EditalEliminacaoDocumento;
use App\Models\ImpugnacaoEliminacao;
use App\Models\TrilhaAuditoria;
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use RuntimeException;

/**
 * Regras do workflow de eliminação do papel original.
 *
 * Referências: Lei 8.159/1991 e Resolução CONARQ 40/2014 (edital com prazo
 * mínimo de 30 dias, ata da CPAD e registro da destruição).
 */
class EliminacaoDocumentalService
{
    public const MENSAGEM_GUARDA_PERMANENTE = 'Documentos de guarda permanente não podem ser eliminados.';

    public const PRAZO_IMPUGNACAO_PADRAO = 30;

    /**
     * Lança exceção quando o documento não pode entrar em um edital.
     */
    public function incluirEmEditalEliminacao(DocumentoDigitalizado $documento): void
    {
        $this->validarElegibilidade($documento);
    }

    public function validarElegibilidade(DocumentoDigitalizado $documento): void
    {
        if ($documento->destinacao_final === 'GUARDA_PERMANENTE') {
            throw new RuntimeException(self::MENSAGEM_GUARDA_PERMANENTE);
        }

        if ($documento->status === 'ELIMINADO') {
            throw new RuntimeException('O papel deste documento já foi eliminado.');
        }

        $ttd = $documento->tabelaTemporalidade;

        if (! $ttd) {
            throw new RuntimeException('O documento não possui Tabela de Temporalidade vinculada.');
        }

        if ($ttd->destinacao_final === 'GUARDA_PERMANENTE') {
            throw new RuntimeException(self::MENSAGEM_GUARDA_PERMANENTE);
        }

        if (! $this->prazoDeGuardaVencido($documento)) {
            throw new RuntimeException(
                'O prazo de guarda ainda não venceu. Data limite: '.
                $this->dataLimiteGuarda($documento)->format('d/m/Y').'.'
            );
        }

        if ($this->emEditalAberto($documento)) {
            throw new RuntimeException('O documento já está em um edital de eliminação em andamento.');
        }
    }

    /**
     * @return array{total_anos: int, data_limite: Carbon, referencia: Carbon}
     */
    public function dadosDeGuarda(DocumentoDigitalizado $documento): array
    {
        $ttd = $documento->tabelaTemporalidade;
        $total = (int) ($ttd?->prazo_guarda_corrente ?? 0)
            + (int) ($ttd?->prazo_guarda_intermediaria ?? 0);

        $referencia = $documento->data_emissao_original_papel
            ?? $documento->data_hora_digitalizacao
            ?? $documento->created_at
            ?? now();

        $referencia = Carbon::parse($referencia)->startOfDay();

        return [
            'total_anos' => $total,
            'data_limite' => $referencia->copy()->addYears($total),
            'referencia' => $referencia,
        ];
    }

    public function dataLimiteGuarda(DocumentoDigitalizado $documento): Carbon
    {
        return $this->dadosDeGuarda($documento)['data_limite'];
    }

    public function prazoDeGuardaVencido(DocumentoDigitalizado $documento): bool
    {
        return $this->dataLimiteGuarda($documento)->lte(today());
    }

    public function emEditalAberto(DocumentoDigitalizado $documento): bool
    {
        return DB::table('edital_eliminacao_documento')
            ->join(
                'editais_eliminacao',
                'editais_eliminacao.id',
                '=',
                'edital_eliminacao_documento.edital_eliminacao_id'
            )
            ->where('edital_eliminacao_documento.documento_digitalizado_id', $documento->id)
            ->where('edital_eliminacao_documento.destruido', false)
            ->whereIn('editais_eliminacao.status', [
                EditalEliminacao::STATUS_RASCUNHO,
                EditalEliminacao::STATUS_PUBLICADO,
                EditalEliminacao::STATUS_ATA_REGISTRADA,
            ])
            ->exists();
    }

    /**
     * Documentos temporários com prazo vencido e ainda fora de editais.
     *
     * @return Collection<int, DocumentoDigitalizado>
     */
    public function documentosElegiveis()
    {
        return DocumentoDigitalizado::query()
            ->with('tabelaTemporalidade')
            ->where('destinacao_final', 'GUARDA_TEMPORARIA')
            ->where('status', '!=', 'ELIMINADO')
            ->whereNotNull('tabela_temporalidade_id')
            ->orderBy('id')
            ->get()
            ->filter(fn (DocumentoDigitalizado $documento) => $this->documentoElegivel($documento))
            ->values();
    }

    public function documentoElegivel(DocumentoDigitalizado $documento): bool
    {
        try {
            $this->validarElegibilidade($documento);

            return true;
        } catch (RuntimeException) {
            return false;
        }
    }

    /**
     * @param  list<int>  $documentoIds
     */
    public function criarEdital(
        array $documentoIds,
        ?int $usuarioId = null,
        int $prazoImpugnacaoDias = self::PRAZO_IMPUGNACAO_PADRAO,
        ?string $descricao = null
    ): EditalEliminacao {
        $documentoIds = array_values(array_unique(array_map('intval', $documentoIds)));

        if ($documentoIds === []) {
            throw new RuntimeException('Selecione pelo menos um documento para o edital.');
        }

        $documentos = DocumentoDigitalizado::query()
            ->with('tabelaTemporalidade')
            ->whereIn('id', $documentoIds)
            ->get();

        if ($documentos->count() !== count($documentoIds)) {
            throw new RuntimeException('Um ou mais documentos selecionados não existem.');
        }

        foreach ($documentos as $documento) {
            $this->validarElegibilidade($documento);
        }

        return DB::transaction(function () use (
            $documentos,
            $usuarioId,
            $prazoImpugnacaoDias,
            $descricao
        ) {
            $ano = (int) now()->format('Y');
            $sequencia = EditalEliminacao::query()
                ->whereYear('created_at', $ano)
                ->count() + 1;
            $numero = sprintf('ED-%d-%04d', $ano, $sequencia);

            $edital = EditalEliminacao::create([
                'numero' => $numero,
                'titulo' => 'Edital de Ciência de Eliminação de Documentos nº '.$numero,
                'descricao' => $descricao,
                'data_emissao' => today(),
                'prazo_impugnacao_dias' => $prazoImpugnacaoDias,
                'data_limite_impugnacao' => today()->addDays($prazoImpugnacaoDias),
                'status' => EditalEliminacao::STATUS_RASCUNHO,
                'criado_por_id' => $usuarioId,
            ]);

            foreach ($documentos as $documento) {
                $guarda = $this->dadosDeGuarda($documento);

                EditalEliminacaoDocumento::create([
                    'edital_eliminacao_id' => $edital->id,
                    'documento_digitalizado_id' => $documento->id,
                    'hash_sha256' => $documento->hash_sha256,
                    'destinacao_final' => $documento->destinacao_final,
                    'prazo_guarda_total_anos' => $guarda['total_anos'],
                    'data_limite_guarda' => $guarda['data_limite'],
                ]);
            }

            return $edital;
        });
    }

    public function publicar(EditalEliminacao $edital): EditalEliminacao
    {
        if (! $edital->podePublicar()) {
            throw new RuntimeException('Somente editais em rascunho, com documentos, podem ser publicados.');
        }

        $edital->update([
            'status' => EditalEliminacao::STATUS_PUBLICADO,
            'publicado_em' => now(),
        ]);

        return $edital->fresh();
    }

    /**
     * @param  array{cpad_membros: string, responsavel_ata_nome: string, ata_conteudo: string}  $dados
     */
    public function registrarAta(EditalEliminacao $edital, array $dados): EditalEliminacao
    {
        if ($edital->status !== EditalEliminacao::STATUS_PUBLICADO) {
            throw new RuntimeException('A ata só pode ser registrada depois da publicação do edital.');
        }

        if ($edital->impugnacoesPendentes() > 0) {
            throw new RuntimeException('Existem impugnações pendentes. Julgue todas antes de registrar a ata.');
        }

        if (today()->lt($edital->data_limite_impugnacao)) {
            throw new RuntimeException(
                'O prazo de impugnação termina em '.
                $edital->data_limite_impugnacao->format('d/m/Y').
                '. Aguarde o encerramento do prazo.'
            );
        }

        $edital->update([
            'status' => EditalEliminacao::STATUS_ATA_REGISTRADA,
            'ata_conteudo' => $dados['ata_conteudo'],
            'cpad_membros' => $dados['cpad_membros'],
            'responsavel_ata_nome' => $dados['responsavel_ata_nome'],
            'ata_registrada_em' => now(),
        ]);

        return $edital->fresh();
    }

    /**
     * @param  array{metodo: string, responsavel: string, observacoes?: ?string}  $dados
     */
    public function registrarDestruicao(EditalEliminacao $edital, array $dados, ?int $usuarioId = null): EditalEliminacao
    {
        if ($edital->status !== EditalEliminacao::STATUS_ATA_REGISTRADA) {
            throw new RuntimeException('Registre a ata da CPAD antes de registrar a destruição.');
        }

        return DB::transaction(function () use ($edital, $dados, $usuarioId) {
            $vinculos = $edital->documentos()->with('tabelaTemporalidade')->get();

            foreach ($vinculos as $documento) {
                if ($documento->destinacao_final === 'GUARDA_PERMANENTE'
                    || $documento->tabelaTemporalidade?->destinacao_final === 'GUARDA_PERMANENTE') {
                    throw new RuntimeException(self::MENSAGEM_GUARDA_PERMANENTE);
                }
            }

            foreach ($vinculos as $documento) {
                $edital->documentos()->updateExistingPivot($documento->id, [
                    'destruido' => true,
                    'destruido_em' => now(),
                ]);

                $documento->update(['status' => 'ELIMINADO']);

                TrilhaAuditoria::create([
                    'documento_digitalizado_id' => $documento->id,
                    'usuario_id' => $usuarioId,
                    'acao' => 'ELIMINOU',
                    'detalhes' => [
                        'edital' => $edital->numero,
                        'metodo' => $dados['metodo'],
                        'responsavel' => $dados['responsavel'],
                    ],
                    'ip_origem' => request()->ip(),
                    'user_agent' => request()->userAgent(),
                ]);
            }

            $edital->update([
                'status' => EditalEliminacao::STATUS_CONCLUIDO,
                'destruicao_realizada_em' => now(),
                'destruicao_metodo' => $dados['metodo'],
                'destruicao_responsavel' => $dados['responsavel'],
                'destruicao_observacoes' => $dados['observacoes'] ?? null,
            ]);

            return $edital->fresh();
        });
    }

    /**
     * @param  array{nome: string, email: string, cpf?: ?string, documento_digitalizado_id?: ?int, justificativa: string}  $dados
     */
    public function registrarImpugnacao(EditalEliminacao $edital, array $dados): ImpugnacaoEliminacao
    {
        if ($edital->status !== EditalEliminacao::STATUS_PUBLICADO) {
            throw new RuntimeException('O edital não está aberto para impugnações.');
        }

        if (today()->gt($edital->data_limite_impugnacao)) {
            throw new RuntimeException('O prazo de impugnação deste edital já encerrou.');
        }

        return $edital->impugnacoes()->create([
            'documento_digitalizado_id' => $dados['documento_digitalizado_id'] ?? null,
            'nome' => $dados['nome'],
            'email' => $dados['email'],
            'cpf' => $dados['cpf'] ?? null,
            'justificativa' => $dados['justificativa'],
            'status' => ImpugnacaoEliminacao::STATUS_PENDENTE,
        ]);
    }

    public function julgarImpugnacao(
        ImpugnacaoEliminacao $impugnacao,
        string $status,
        string $resposta,
        int $usuarioId
    ): ImpugnacaoEliminacao {
        if (! in_array($status, [
            ImpugnacaoEliminacao::STATUS_DEFERIDA,
            ImpugnacaoEliminacao::STATUS_INDEFERIDA,
        ], true)) {
            throw new RuntimeException('Resultado de julgamento inválido.');
        }

        if ($impugnacao->status !== ImpugnacaoEliminacao::STATUS_PENDENTE) {
            throw new RuntimeException('Esta impugnação já foi julgada.');
        }

        return DB::transaction(function () use ($impugnacao, $status, $resposta, $usuarioId) {
            $impugnacao->update([
                'status' => $status,
                'resposta' => $resposta,
                'respondido_em' => now(),
                'respondido_por_id' => $usuarioId,
            ]);

            if ($status === ImpugnacaoEliminacao::STATUS_DEFERIDA) {
                $edital = $impugnacao->edital;

                if ($impugnacao->documento_digitalizado_id) {
                    $edital->documentos()->detach($impugnacao->documento_digitalizado_id);
                }

                if ($edital->documentos()->count() === 0) {
                    $edital->update(['status' => EditalEliminacao::STATUS_CANCELADO]);
                }
            }

            return $impugnacao->fresh();
        });
    }
}
