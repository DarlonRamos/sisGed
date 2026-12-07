<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PedidoInformacaoEvento extends Model
{
    protected $table = 'pedido_informacao_eventos';

    protected $fillable = [
        'pedido_informacao_id',
        'tipo',
        'descricao',
        'usuario_id',
    ];

    public function pedido(): BelongsTo
    {
        return $this->belongsTo(PedidoInformacao::class, 'pedido_informacao_id');
    }

    public function usuario(): BelongsTo
    {
        return $this->belongsTo(User::class, 'usuario_id');
    }
}
