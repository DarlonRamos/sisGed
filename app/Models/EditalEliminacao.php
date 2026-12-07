<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;

class EditalEliminacao extends Model
{
    public const STATUS_RASCUNHO = 'RASCUNHO';

    public const STATUS_PUBLICADO = 'PUBLICADO';

    public const STATUS_ATA_REGISTRADA = 'ATA_REGISTRADA';

    public const STATUS_CONCLUIDO = 'CONCLUIDO';

    public const STATUS_CANCELADO = 'CANCELADO';

    protected $table = 'editais_eliminacao';

    protected $fillable = [
        'numero',
        'titulo',
        'descricao',
        'data_emissao',
        'prazo_impugnacao_dias',
        'data_limite_impugnacao',
        'status',
        'ata_conteudo',
        'ata_registrada_em',
        'cpad_membros',
        'responsavel_ata_nome',
        'destruicao_realizada_em',
        'destruicao_metodo',
        'destruicao_responsavel',
        'destruicao_observacoes',
        'publicado_em',
        'criado_por_id',
    ];

    protected $casts = [
        'data_emissao' => 'date',
        'data_limite_impugnacao' => 'date',
        'prazo_impugnacao_dias' => 'integer',
        'ata_registrada_em' => 'datetime',
        'destruicao_realizada_em' => 'datetime',
        'publicado_em' => 'datetime',
    ];

    /**
     * Documentos incluídos no edital, com a fotografia dos metadados.
     */
    public function documentos(): BelongsToMany
    {
        return $this->belongsToMany(
            DocumentoDigitalizado::class,
            'edital_eliminacao_documento',
            'edital_eliminacao_id',
            'documento_digitalizado_id'
        )
            ->withPivot([
                'id',
                'hash_sha256',
                'destinacao_final',
                'prazo_guarda_total_anos',
                'data_limite_guarda',
                'destruido',
                'destruido_em',
            ])
            ->withTimestamps();
    }

    public function impugnacoes(): HasMany
    {
        return $this->hasMany(ImpugnacaoEliminacao::class);
    }

    public function criadoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'criado_por_id');
    }

    public function impugnacoesPendentes(): int
    {
        return $this->impugnacoes()
            ->where('status', ImpugnacaoEliminacao::STATUS_PENDENTE)
            ->count();
    }

    public function podePublicar(): bool
    {
        return $this->status === self::STATUS_RASCUNHO
            && $this->documentos()->count() > 0;
    }

    public function podeRegistrarAta(): bool
    {
        return $this->status === self::STATUS_PUBLICADO
            && $this->impugnacoesPendentes() === 0;
    }

    public function podeRegistrarDestruicao(): bool
    {
        return $this->status === self::STATUS_ATA_REGISTRADA;
    }
}
