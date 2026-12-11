<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PedidoInformacao extends Model
{
    public const STATUS_RECEBIDO = 'RECEBIDO';

    public const STATUS_EM_ANALISE = 'EM_ANALISE';

    public const STATUS_RESPONDIDO = 'RESPONDIDO';

    public const STATUS_NEGADO = 'NEGADO';

    public const STATUS_CANCELADO = 'CANCELADO';

    public const SIGILO_PUBLICO = 'PUBLICO';

    public const SIGILO_RESTRITO = 'RESTRITO';

    protected $table = 'pedidos_informacao';

    protected $fillable = [
        'protocolo',
        'nome_solicitante',
        'email',
        'cpf',
        'telefone',
        'tipo_pessoa',
        'assunto',
        'descricao',
        'data_pedido',
        'prazo_resposta',
        'prorrogado',
        'prazo_prorrogado',
        'justificativa_prorrogacao',
        'status',
        'sigilo',
        'contem_dados_pessoais',
        'resposta',
        'respondido_em',
        'respondido_por_id',
        'motivo_negativa',
    ];

    protected $casts = [
        'data_pedido' => 'datetime',
        'prazo_resposta' => 'date',
        'prazo_prorrogado' => 'date',
        'prorrogado' => 'boolean',
        'contem_dados_pessoais' => 'boolean',
        'respondido_em' => 'datetime',
    ];

    public function eventos(): HasMany
    {
        return $this->hasMany(PedidoInformacaoEvento::class)->latest();
    }

    public function respondidoPor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'respondido_por_id');
    }

    public function prazoVigente(): ?CarbonInterface
    {
        return $this->prazo_prorrogado ?? $this->prazo_resposta;
    }

    public function estaVencido(): bool
    {
        if (in_array($this->status, [
            self::STATUS_RESPONDIDO,
            self::STATUS_NEGADO,
            self::STATUS_CANCELADO,
        ], true)) {
            return false;
        }

        return $this->prazoVigente()?->isBefore(today()) ?? false;
    }

    public function registrarEvento(string $tipo, ?string $descricao = null, ?int $usuarioId = null): PedidoInformacaoEvento
    {
        return $this->eventos()->create([
            'tipo' => $tipo,
            'descricao' => $descricao,
            'usuario_id' => $usuarioId,
        ]);
    }
}
