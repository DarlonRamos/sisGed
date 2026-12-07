<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ImpugnacaoEliminacao extends Model
{
    public const STATUS_PENDENTE = 'PENDENTE';

    public const STATUS_DEFERIDA = 'DEFERIDA';

    public const STATUS_INDEFERIDA = 'INDEFERIDA';

    protected $table = 'impugnacoes_eliminacao';

    protected $fillable = [
        'edital_eliminacao_id',
        'documento_digitalizado_id',
        'nome',
        'email',
        'cpf',
        'justificativa',
        'status',
        'resposta',
        'respondido_em',
        'respondido_por_id',
    ];

    protected $casts = [
        'respondido_em' => 'datetime',
    ];

    public function edital(): BelongsTo
    {
        return $this->belongsTo(EditalEliminacao::class, 'edital_eliminacao_id');
    }

    public function documento(): BelongsTo
    {
        return $this->belongsTo(DocumentoDigitalizado::class, 'documento_digitalizado_id');
    }

    public function respondidoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'respondido_por_id');
    }
}
