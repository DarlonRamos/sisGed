<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AssinaturaDocumento extends Model
{
    use HasFactory;

    public const TIPO_SIMULADA = 'SIMULADA';

    public const TIPO_ICP_BRASIL = 'ICP_BRASIL';

    public const STATUS_ASSINADA = 'ASSINADA';

    public const STATUS_INVALIDA = 'INVALIDA';

    public const STATUS_REVOGADA = 'REVOGADA';

    protected $table = 'assinaturas_documentos';

    protected $fillable = [
        'documento_digitalizado_id',
        'usuario_id',
        'tipo',
        'status',
        'algoritmo',
        'hash_documento',
        'hash_assinatura',
        'certificado_titular',
        'certificado_cpf',
        'certificado_emissor',
        'certificado_serial',
        'certificado_valido_de',
        'certificado_valido_ate',
        'carimbo_tempo',
        'assinado_em',
        'revogada_em',
        'motivo_revogacao',
        'detalhes',
    ];

    protected $casts = [
        'certificado_valido_de' => 'datetime',
        'certificado_valido_ate' => 'datetime',
        'carimbo_tempo' => 'datetime',
        'assinado_em' => 'datetime',
        'revogada_em' => 'datetime',
        'detalhes' => 'array',
    ];

    public function documento(): BelongsTo
    {
        return $this->belongsTo(DocumentoDigitalizado::class, 'documento_digitalizado_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function ehSimulada(): bool
    {
        return $this->tipo === self::TIPO_SIMULADA;
    }

    public function estaAtiva(): bool
    {
        return $this->status === self::STATUS_ASSINADA;
    }

    /**
     * Assinatura com valor jurídico: ICP-Brasil ativa.
     * (Simulada nunca conta, mesmo estando "ASSINADA".)
     */
    public function temValidadeJuridica(): bool
    {
        return $this->tipo === self::TIPO_ICP_BRASIL && $this->estaAtiva();
    }

    public function scopeAtivas(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_ASSINADA);
    }
}
