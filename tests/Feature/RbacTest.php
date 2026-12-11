<?php

namespace Tests\Feature;

use App\Models\DocumentoDigitalizado;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RbacTest extends TestCase
{
    use RefreshDatabase;

    private const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(DocumentoDigitalizado::DISCO);
    }

    private function usuarioComPerfil(string $perfil): User
    {
        $usuario = User::factory()->create();
        $usuario->syncRoles([$perfil]);

        return $usuario;
    }

    public function test_operador_acessa_documentos_mas_nao_administra(): void
    {
        $operador = $this->usuarioComPerfil('Operador de Digitalização');

        $this->actingAs($operador)->get('/documentos')->assertOk();
        $this->actingAs($operador)->get('/documentos/upload')->assertOk();

        $this->actingAs($operador)->get('/auditoria')->assertForbidden();
        $this->actingAs($operador)->get('/ttd')->assertForbidden();
        $this->actingAs($operador)->get('/usuarios')->assertForbidden();
    }

    public function test_operador_nao_publica_no_lai(): void
    {
        $operador = $this->usuarioComPerfil('Operador de Digitalização');

        $this->actingAs($operador)
            ->patch('/documentos/1/publicacao', ['publico' => true])
            ->assertForbidden();
    }

    public function test_auditor_consulta_mas_nao_digitaliza(): void
    {
        $auditor = $this->usuarioComPerfil('Auditor');

        $this->actingAs($auditor)->get('/documentos')->assertOk();
        $this->actingAs($auditor)->get('/auditoria')->assertOk();

        $this->actingAs($auditor)->get('/documentos/upload')->assertForbidden();
        $this->actingAs($auditor)->get('/ttd')->assertForbidden();
    }

    public function test_arquivista_chefe_acessa_administracao(): void
    {
        $arquivista = $this->usuarioComPerfil('Arquivista Chefe');

        $this->actingAs($arquivista)->get('/ttd')->assertOk();
        $this->actingAs($arquivista)->get('/auditoria')->assertOk();
        $this->actingAs($arquivista)->get('/usuarios')->assertOk();
    }

    public function test_usuario_sem_perfil_nao_acessa_documentos(): void
    {
        $usuario = User::factory()->create();
        $usuario->syncRoles([]);

        $this->actingAs($usuario)->get('/documentos')->assertForbidden();
    }

    public function test_administrador_troca_o_perfil_de_outro_usuario(): void
    {
        $admin = $this->usuarioComPerfil('Arquivista Chefe');
        $outro = $this->usuarioComPerfil('Operador de Digitalização');

        $this->actingAs($admin)
            ->patch("/usuarios/{$outro->id}/perfil", ['perfil' => 'Auditor'])
            ->assertRedirect();

        $this->assertTrue($outro->fresh()->hasRole('Auditor'));
        $this->assertFalse($outro->fresh()->hasRole('Operador de Digitalização'));
    }

    public function test_administrador_nao_altera_o_proprio_perfil(): void
    {
        $admin = $this->usuarioComPerfil('Arquivista Chefe');

        $this->actingAs($admin)
            ->patch("/usuarios/{$admin->id}/perfil", ['perfil' => 'Auditor'])
            ->assertRedirect();

        $this->assertTrue($admin->fresh()->hasRole('Arquivista Chefe'));
    }

    public function test_perfil_invalido_e_rejeitado(): void
    {
        $admin = $this->usuarioComPerfil('Arquivista Chefe');
        $outro = $this->usuarioComPerfil('Operador de Digitalização');

        $this->actingAs($admin)
            ->patch("/usuarios/{$outro->id}/perfil", ['perfil' => 'Superusuário'])
            ->assertSessionHasErrors('perfil');
    }

    public function test_api_respeita_as_perfis(): void
    {
        $auditor = $this->usuarioComPerfil('Auditor');
        Sanctum::actingAs($auditor);

        $this->getJson('/api/documentos')->assertOk();

        $this->postJson('/api/documentos/upload', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDF),
            'titulo' => 'Documento do auditor',
            'tabela_temporalidade_id' => 1,
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Auditor',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
        ])->assertForbidden();
    }

    public function test_perfis_e_permissoes_sao_compartilhados_com_o_frontend(): void
    {
        $operador = $this->usuarioComPerfil('Operador de Digitalização');

        $this->actingAs($operador)
            ->get('/dashboard')
            ->assertInertia(fn ($page) => $page
                ->where('auth.roles', ['Operador de Digitalização'])
                ->where('auth.permissions', fn ($permissoes) => collect($permissoes)->contains('documentos.criar')
                    && ! collect($permissoes)->contains('auditoria.visualizar'))
            );
    }

    public function test_seeder_cria_exatamente_os_cinco_perfis_da_eds(): void
    {
        (new RolesAndPermissionsSeeder)->run();

        $this->assertCount(5, RolesAndPermissionsSeeder::PERFIS);

        foreach (RolesAndPermissionsSeeder::PERFIS as $perfil => $permissoes) {
            $this->assertEqualsCanonicalizing(
                $permissoes,
                Role::findByName($perfil)
                    ->permissions
                    ->pluck('name')
                    ->all()
            );
        }
    }
}
