<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * e-SIC: pedidos de acesso à informação (LAI, Lei 12.527/2011) com prazo
 * de 20 dias, prorrogação de 10 dias, sigilo e tratamento de dados pessoais.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('pedidos_informacao', function (Blueprint $table) {
            $table->id();
            $table->string('protocolo', 30)->unique();
            $table->string('nome_solicitante');
            $table->string('email');
            $table->string('cpf', 14)->nullable();
            $table->string('telefone', 30)->nullable();
            $table->string('tipo_pessoa', 20)->default('FISICA');
            $table->string('assunto');
            $table->text('descricao');
            $table->timestamp('data_pedido');
            $table->date('prazo_resposta');
            $table->boolean('prorrogado')->default(false);
            $table->date('prazo_prorrogado')->nullable();
            $table->text('justificativa_prorrogacao')->nullable();
            $table->string('status', 30)->default('RECEBIDO');

            // Classificação interna: sigilo e dados pessoais (LGPD).
            $table->string('sigilo', 20)->default('PUBLICO');
            $table->boolean('contem_dados_pessoais')->default(false);
            $table->text('resposta')->nullable();
            $table->timestamp('respondido_em')->nullable();
            $table->foreignId('respondido_por_id')->nullable()
                ->constrained('users')->nullOnDelete();
            $table->text('motivo_negativa')->nullable();
            $table->timestamps();

            $table->index(['status', 'prazo_resposta']);
        });

        Schema::create('pedido_informacao_eventos', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pedido_informacao_id')
                ->constrained('pedidos_informacao')->cascadeOnDelete();
            $table->string('tipo', 30);
            $table->text('descricao')->nullable();
            $table->foreignId('usuario_id')->nullable()
                ->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('pedido_informacao_eventos');
        Schema::dropIfExists('pedidos_informacao');
    }
};
