<?php

namespace Tests\Feature;

use App\Models\PedidoInformacao;
use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class EsicTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(RolesAndPermissionsSeeder::class);
    }

    private function usuarioComPerfil(string $perfil = 'Arquivista Chefe'): User
    {
        $usuario = User::factory()->create();
        $usuario->syncRoles([$perfil]);

        return $usuario;
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function pedido(array $overrides = []): PedidoInformacao
    {
        return PedidoInformacao::create(array_merge([
            'protocolo' => 'SIC-2026-'.str_pad((string) random_int(1, 999999), 6, '0', STR_PAD_LEFT),
            'nome_solicitante' => 'Cidadão de Teste',
            'email' => 'cidadao@example.com',
            'tipo_pessoa' => 'FISICA',
            'assunto' => 'Pedido de teste',
            'descricao' => 'Gostaria de acessar os documentos.',
            'data_pedido' => now(),
            'prazo_resposta' => today()->addDays(20),
            'status' => PedidoInformacao::STATUS_RECEBIDO,
            'sigilo' => PedidoInformacao::SIGILO_PUBLICO,
        ], $overrides));
    }

    public function test_formulario_publico_do_esic_esta_disponivel(): void
    {
        $this->get('/esic')->assertOk();
        $this->get('/esic/acompanhar')->assertOk();
    }

    public function test_registra_pedido_com_protocolo_e_prazo_de_20_dias(): void
    {
        $this->post('/esic', [
            'nome_solicitante' => 'Maria Silva',
            'email' => 'MARIA@example.com',
            'cpf' => '111.444.777-35',
            'tipo_pessoa' => 'FISICA',
            'assunto' => 'Contratos',
            'descricao' => 'Solicito cópia dos contratos.',
        ])->assertRedirect();

        $pedido = PedidoInformacao::firstOrFail();

        $this->assertStringStartsWith('SIC-', $pedido->protocolo);
        $this->assertSame('maria@example.com', $pedido->email);
        $this->assertSame(PedidoInformacao::STATUS_RECEBIDO, $pedido->status);
        $this->assertSame(
            today()->addDays(20)->toDateString(),
            $pedido->prazo_resposta->toDateString()
        );
        $this->assertDatabaseHas('pedido_informacao_eventos', [
            'pedido_informacao_id' => $pedido->id,
            'tipo' => 'CRIADO',
        ]);

        $this->get("/esic/protocolo/{$pedido->protocolo}")->assertOk();
    }

    public function test_acompanhamento_exige_protocolo_e_email_corretos(): void
    {
        $pedido = $this->pedido();

        $this->post('/esic/acompanhar', [
            'protocolo' => $pedido->protocolo,
            'email' => 'outro@example.com',
        ])->assertSessionHasErrors('protocolo');

        $this->post('/esic/acompanhar', [
            'protocolo' => $pedido->protocolo,
            'email' => $pedido->email,
        ])->assertOk();
    }

    public function test_auditor_nao_gerencia_esic_mas_arquivista_sim(): void
    {
        $auditor = $this->usuarioComPerfil('Auditor');
        $arquivista = $this->usuarioComPerfil('Arquivista Chefe');

        $this->actingAs($auditor)->get('/esic/admin')->assertForbidden();
        $this->actingAs($arquivista)->get('/esic/admin')->assertOk();
    }

    public function test_prorroga_o_prazo_uma_unica_vez(): void
    {
        $arquivista = $this->usuarioComPerfil();
        $pedido = $this->pedido();

        $this->actingAs($arquivista)
            ->post("/esic/admin/{$pedido->id}/prorrogar", [
                'justificativa' => 'Necessidade de análise adicional.',
            ])
            ->assertRedirect();

        $pedido->refresh();
        $this->assertTrue($pedido->prorrogado);
        $this->assertSame(
            $pedido->prazo_resposta->copy()->addDays(10)->toDateString(),
            $pedido->prazo_prorrogado->toDateString()
        );
        $this->assertSame(PedidoInformacao::STATUS_EM_ANALISE, $pedido->status);

        $this->actingAs($arquivista)
            ->post("/esic/admin/{$pedido->id}/prorrogar", [
                'justificativa' => 'Segunda tentativa.',
            ])
            ->assertRedirect();

        $this->assertDatabaseCount('pedido_informacao_eventos', 1);
    }

    public function test_responde_pedido_e_registra_evento(): void
    {
        $arquivista = $this->usuarioComPerfil();
        $pedido = $this->pedido();

        $this->actingAs($arquivista)
            ->post("/esic/admin/{$pedido->id}/responder", [
                'resposta' => 'Segue a informação solicitada.',
            ])
            ->assertRedirect();

        $pedido->refresh();
        $this->assertSame(PedidoInformacao::STATUS_RESPONDIDO, $pedido->status);
        $this->assertSame('Segue a informação solicitada.', $pedido->resposta);
        $this->assertSame($arquivista->id, $pedido->respondido_por_id);
        $this->assertDatabaseHas('pedido_informacao_eventos', [
            'pedido_informacao_id' => $pedido->id,
            'tipo' => 'RESPONDIDO',
        ]);
    }

    public function test_nega_pedido_com_motivo_legal(): void
    {
        $arquivista = $this->usuarioComPerfil();
        $pedido = $this->pedido();

        $this->actingAs($arquivista)
            ->post("/esic/admin/{$pedido->id}/negar", [
                'motivo_negativa' => 'Informação pessoal de terceiro (LGPD).',
            ])
            ->assertRedirect();

        $pedido->refresh();
        $this->assertSame(PedidoInformacao::STATUS_NEGADO, $pedido->status);
        $this->assertSame(
            'Informação pessoal de terceiro (LGPD).',
            $pedido->motivo_negativa
        );
    }

    public function test_classifica_sigilo_e_dados_pessoais(): void
    {
        $arquivista = $this->usuarioComPerfil();
        $pedido = $this->pedido();

        $this->actingAs($arquivista)
            ->patch("/esic/admin/{$pedido->id}/classificar", [
                'sigilo' => 'RESTRITO',
                'contem_dados_pessoais' => true,
            ])
            ->assertRedirect();

        $pedido->refresh();
        $this->assertSame('RESTRITO', $pedido->sigilo);
        $this->assertTrue($pedido->contem_dados_pessoais);
        $this->assertDatabaseHas('pedido_informacao_eventos', [
            'pedido_informacao_id' => $pedido->id,
            'tipo' => 'CLASSIFICADO',
        ]);
    }

    public function test_area_administrativa_exige_autenticacao(): void
    {
        $this->get('/esic/admin')->assertRedirect('/login');
    }
}
