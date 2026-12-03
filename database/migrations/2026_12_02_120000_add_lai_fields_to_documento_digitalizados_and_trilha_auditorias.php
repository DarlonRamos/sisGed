<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Campos de publicação do Portal LAI (EDS §6.1) e origem da auditoria.
     *
     * NOTA: o backfill de tenant_id é intencionalmente irreversível.
     * Reverter para NULL apagaria a informação de tenant de registros
     * legítimos; por isso o down() não desfaz o backfill.
     */
    public function up(): void
    {
        // a) Publicação no Portal LAI
        Schema::table('documento_digitalizados', function (Blueprint $table) {
            $table->boolean('publico')->default(false)->after('status');
            $table->timestamp('publicado_em')->nullable()->after('publico');

            $table->index('publico');
        });

        // b) Backfill: tenant_id NULL -> 'default' (NULL proibido daqui em diante)
        DB::table('documento_digitalizados')
            ->whereNull('tenant_id')
            ->update(['tenant_id' => 'default']);

        // c) Origem da ação: APP | LAI | API | SISTEMA
        Schema::table('trilha_auditorias', function (Blueprint $table) {
            $table->string('origem', 20)->nullable()->default('APP')->after('acao');
            $table->index('origem');
        });

        // d) Ações públicas (LAI) não têm usuário autenticado
        Schema::table('trilha_auditorias', function (Blueprint $table) {
            $table->foreignId('usuario_id')->nullable()->change();
        });
    }

    /**
     * Reverte na ordem inversa.
     *
     * ATENÇÃO: linhas de auditoria pública (usuario_id NULL) precisam ser
     * tratadas antes de voltar a coluna para NOT NULL, senão o rollback
     * quebra. Como a trilha é imutável em produção, o rollback é uma
     * operação de desenvolvimento e remove apenas os registros públicos.
     */
    public function down(): void
    {
        // d) Tratar auditorias públicas antes de restaurar o NOT NULL
        DB::table('trilha_auditorias')->whereNull('usuario_id')->delete();

        Schema::table('trilha_auditorias', function (Blueprint $table) {
            $table->foreignId('usuario_id')->nullable(false)->change();
        });

        // c) Origem
        Schema::table('trilha_auditorias', function (Blueprint $table) {
            $table->dropIndex(['origem']);
            $table->dropColumn('origem');
        });

        // b) Backfill NÃO é revertido (ver nota no up()).

        // a) Publicação
        Schema::table('documento_digitalizados', function (Blueprint $table) {
            $table->dropIndex(['publico']);
            $table->dropColumn(['publico', 'publicado_em']);
        });
    }
};
