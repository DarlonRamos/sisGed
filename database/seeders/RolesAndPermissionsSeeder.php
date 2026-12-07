<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Perfis de acesso previstos na EDS (Fase B).
 *
 * Os nomes são usados em middleware `permission:` e nas telas. O seeder é
 * idempotente: pode rodar várias vezes sem duplicar registros.
 */
class RolesAndPermissionsSeeder extends Seeder
{
    /**
     * Permissões granulares por ação.
     *
     * @var list<string>
     */
    public const PERMISSOES = [
        'documentos.visualizar',
        'documentos.criar',
        'documentos.baixar',
        'documentos.assinar',
        'lai.publicar',
        'ttd.gerenciar',
        'auditoria.visualizar',
        'usuarios.gerenciar',
        'eliminacao.gerenciar',
        'esic.gerenciar',
    ];

    /**
     * Mapa perfil => permissões.
     *
     * @var array<string, list<string>>
     */
    public const PERFIS = [
        'Operador de Digitalização' => [
            'documentos.visualizar',
            'documentos.criar',
            'documentos.baixar',
        ],
        'Arquivista Chefe' => [
            'documentos.visualizar',
            'documentos.criar',
            'documentos.baixar',
            'documentos.assinar',
            'lai.publicar',
            'ttd.gerenciar',
            'auditoria.visualizar',
            'usuarios.gerenciar',
            'eliminacao.gerenciar',
            'esic.gerenciar',
        ],
        'Comissão de Descarte' => [
            'documentos.visualizar',
            'documentos.baixar',
            'eliminacao.gerenciar',
        ],
        'Auditor' => [
            'documentos.visualizar',
            'auditoria.visualizar',
        ],
        // O Portal LAI é público (sem login). O perfil existe para manter
        // o mapa completo da EDS e para futuras contas de consulta.
        'Usuário Público' => [],
    ];

    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (self::PERMISSOES as $permissao) {
            Permission::findOrCreate($permissao, 'web');
        }

        foreach (self::PERFIS as $perfil => $permissoes) {
            $role = Role::findOrCreate($perfil, 'web');
            $role->syncPermissions($permissoes);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
