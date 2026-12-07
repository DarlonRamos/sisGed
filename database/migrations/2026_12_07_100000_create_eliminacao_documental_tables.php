<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Workflow de eliminação do papel original (Lei 8.159/1991 e Resolução
 * CONARQ 40/2014): edital, prazo de impugnação, ata da CPAD e registro
 * da destruição física. A cópia digital permanece para sempre.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('editais_eliminacao', function (Blueprint $table) {
            $table->id();
            $table->string('numero', 30)->unique();
            $table->string('titulo');
            $table->text('descricao')->nullable();
            $table->date('data_emissao');
            $table->unsignedSmallInteger('prazo_impugnacao_dias')->default(30);
            $table->date('data_limite_impugnacao');
            $table->string('status', 30)->default('RASCUNHO');

            // Ata da Comissão Permanente de Avaliação de Documentos (CPAD)
            $table->longText('ata_conteudo')->nullable();
            $table->timestamp('ata_registrada_em')->nullable();
            $table->text('cpad_membros')->nullable();
            $table->string('responsavel_ata_nome')->nullable();

            // Registro da destruição física
            $table->timestamp('destruicao_realizada_em')->nullable();
            $table->string('destruicao_metodo')->nullable();
            $table->string('destruicao_responsavel')->nullable();
            $table->text('destruicao_observacoes')->nullable();

            $table->timestamp('publicado_em')->nullable();
            $table->foreignId('criado_por_id')->nullable()
                ->constrained('users')->nullOnDelete();
            $table->timestamps();

            $table->index('status');
        });

        Schema::create('edital_eliminacao_documento', function (Blueprint $table) {
            $table->id();
            $table->foreignId('edital_eliminacao_id')
                ->constrained('editais_eliminacao')->cascadeOnDelete();
            $table->foreignId('documento_digitalizado_id')
                ->constrained('documento_digitalizados')->restrictOnDelete();

            // Fotografia do documento no momento da inclusão no edital.
            $table->string('hash_sha256', 64);
            $table->string('destinacao_final', 30);
            $table->unsignedSmallInteger('prazo_guarda_total_anos');
            $table->date('data_limite_guarda');

            $table->boolean('destruido')->default(false);
            $table->timestamp('destruido_em')->nullable();
            $table->timestamps();

            $table->unique(
                ['edital_eliminacao_id', 'documento_digitalizado_id'],
                'edital_documento_unique'
            );
        });

        Schema::create('impugnacoes_eliminacao', function (Blueprint $table) {
            $table->id();
            $table->foreignId('edital_eliminacao_id')
                ->constrained('editais_eliminacao')->cascadeOnDelete();
            $table->foreignId('documento_digitalizado_id')->nullable()
                ->constrained('documento_digitalizados')->nullOnDelete();

            $table->string('nome');
            $table->string('email');
            $table->string('cpf', 14)->nullable();
            $table->text('justificativa');
            $table->string('status', 20)->default('PENDENTE');
            $table->text('resposta')->nullable();
            $table->timestamp('respondido_em')->nullable();
            $table->foreignId('respondido_por_id')->nullable()
                ->constrained('users')->nullOnDelete();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('impugnacoes_eliminacao');
        Schema::dropIfExists('edital_eliminacao_documento');
        Schema::dropIfExists('editais_eliminacao');
    }
};
