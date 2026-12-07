<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * Linha do edital com a fotografia do documento no momento da inclusão.
 * Preserva o hash e o prazo mesmo se a TTD ou o documento mudarem depois.
 */
class EditalEliminacaoDocumento extends Model
{
    protected $table = 'edital_eliminacao_documento';

    protected $fillable = [
        'edital_eliminacao_id',
        'documento_digitalizado_id',
        'hash_sha256',
        'destinacao_final',
        'prazo_guarda_total_anos',
        'data_limite_guarda',
        'destruido',
        'destruido_em',
    ];

    protected $casts = [
        'prazo_guarda_total_anos' => 'integer',
        'data_limite_guarda' => 'date',
        'destruido' => 'boolean',
        'destruido_em' => 'datetime',
    ];

    public function edital(): BelongsTo
    {
        return $this->belongsTo(EditalEliminacao::class, 'edital_eliminacao_id');
    }

    public function documento(): BelongsTo
    {
        return $this->belongsTo(DocumentoDigitalizado::class, 'documento_digitalizado_id');
    }
}
