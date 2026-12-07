<?php

use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Database\Migrations\Migration;

/**
 * Adiciona a permissão do e-SIC aos bancos já existentes.
 *
 * O seeder é idempotente e sincroniza os perfis; rodá-lo aqui garante que
 * quem já usava o sistema receba "esic.gerenciar" sem perder ajustes.
 */
return new class extends Migration
{
    public function up(): void
    {
        (new RolesAndPermissionsSeeder)->run();
    }

    public function down(): void
    {
        // Sem down: remover a permissão poderia trancar usuários fora do e-SIC.
    }
};
