<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('assinaturas_documentos', function (Blueprint $table) {
            $table->id();

            $table->foreignId('documento_digitalizado_id')
                ->constrained('documento_digitalizados')
                ->cascadeOnDelete();

            $table->foreignId('usuario_id')
                ->nullable()
                ->constrained('users')
                ->nullOnDelete();

            // SIMULADA = demonstração (sem validade jurídica) | ICP_BRASIL = certificado digital
            $table->string('tipo')->default('SIMULADA');
            // ASSINADA | INVALIDA | REVOGADA
            $table->string('status')->default('ASSINADA');
            $table->string('algoritmo')->default('SHA256withRSA');

            // Hash do PDF no momento da assinatura (o que foi assinado)
            $table->string('hash_documento', 64);
            // Valor da assinatura (CMS/PKCS#7 em base64). Null na simulação.
            $table->text('hash_assinatura')->nullable();

            // Dados do certificado (preenchidos quando houver ICP-Brasil de verdade)
            $table->string('certificado_titular')->nullable();
            $table->string('certificado_cpf', 14)->nullable();
            $table->string('certificado_emissor')->nullable();
            $table->string('certificado_serial')->nullable();
            $table->dateTime('certificado_valido_de')->nullable();
            $table->dateTime('certificado_valido_ate')->nullable();

            $table->dateTime('carimbo_tempo')->nullable();
            $table->dateTime('assinado_em')->nullable();
            $table->dateTime('revogada_em')->nullable();
            $table->string('motivo_revogacao')->nullable();

            // Fingerprint, aviso de simulação, origem etc.
            $table->json('detalhes')->nullable();

            $table->timestamps();

            $table->index(['documento_digitalizado_id', 'status']);
            $table->index('tipo');
            $table->index('assinado_em');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('assinaturas_documentos');
    }
};
