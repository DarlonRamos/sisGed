<?php

use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/**
 * Cria os perfis/permissões da EDS e garante que ninguém fique trancado
 * fora após a atualização.
 *
 * Em um banco que já possui usuários (caso do ambiente atual), todos os
 * usuários ainda sem perfil recebem "Arquivista Chefe" — o perfil
 * administrativo. A partir daí os perfis podem ser ajustados na tela
 * "Usuários". Em um banco novo, o DatabaseSeeder cria o usuário inicial.
 */
return new class extends Migration
{
    public function up(): void
    {
        (new RolesAndPermissionsSeeder)->run();

        $usuariosSemPerfil = DB::table('users')
            ->whereNotIn('id', DB::table('model_has_roles')
                ->where('model_type', 'App\\Models\\User')
                ->select('model_id'))
            ->pluck('id');

        $roleId = DB::table('roles')
            ->where('name', 'Arquivista Chefe')
            ->where('guard_name', 'web')
            ->value('id');

        if ($roleId === null) {
            return;
        }

        foreach ($usuariosSemPerfil as $usuarioId) {
            DB::table('model_has_roles')->insertOrIgnore([
                'role_id' => $roleId,
                'model_type' => 'App\\Models\\User',
                'model_id' => $usuarioId,
            ]);
        }
    }

    public function down(): void
    {
        // Sem down intencional: reverter apagaria a atribuição de perfis
        // legítimos. As tabelas do spatie são removidas pela migration delas.
    }
};
