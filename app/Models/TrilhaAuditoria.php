<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class TrilhaAuditoria extends Model
{
    use HasFactory;

    protected $table = 'trilha_auditorias';

    protected $fillable = [
        'documento_digitalizado_id',
        'usuario_id',
        'acao', // CRIOU, VISUALIZOU, BAIXOU, ASSINOU, ELIMINOU, VERIFICOU
        'origem', // APP | LAI | API | SISTEMA
        'detalhes',
        'ip_origem',
        'user_agent',
    ];

    protected $casts = [
        'detalhes' => 'array',
    ];

    /**
     * A trilha de auditoria é imutável: não pode ser alterada nem apagada.
     * A proteção vale para operações via Eloquent (a aplicação).
     */
    protected static function booted(): void
    {
        static::updating(function (): void {
            throw new \RuntimeException('A trilha de auditoria é imutável e não pode ser alterada.');
        });

        static::deleting(function (): void {
            throw new \RuntimeException('A trilha de auditoria é imutável e não pode ser excluída.');
        });
    }

    // Relacionamento inverso
    public function documento(): BelongsTo
    {
        return $this->belongsTo(DocumentoDigitalizado::class, 'documento_digitalizado_id');
    }

    // Relacionamento com usuário
    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
