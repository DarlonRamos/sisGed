<?php

namespace Tests\Feature;

use App\Models\DocumentoDigitalizado;
use App\Models\EditalEliminacao;
use App\Models\ImpugnacaoEliminacao;
use App\Models\TabelaTemporalidade;
use App\Models\TrilhaAuditoria;
use App\Models\User;
use App\Services\EliminacaoDocumentalService;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Tests\TestCase;

class EliminacaoTest extends TestCase
{
    use RefreshDatabase;

    private EliminacaoDocumentalService $service;

    private TabelaTemporalidade $ttdTemporaria;

    private TabelaTemporalidade $ttdPermanente;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(DocumentoDigitalizado::DISCO);
        $this->seed(RolesAndPermissionsSeeder::class);

        $this->service = new EliminacaoDocumentalService;

        $this->ttdTemporaria = TabelaTemporalidade::create([
            'tipo_documental' => 'Processo Administrativo',
            'prazo_guarda_corrente' => 1,
            'prazo_guarda_intermediaria' => 1,
            'destinacao_final' => 'ELIMINACAO',
        ]);

        $this->ttdPermanente = TabelaTemporalidade::create([
            'tipo_documental' => 'Ata de Conselho',
            'prazo_guarda_corrente' => 0,
            'prazo_guarda_intermediaria' => 0,
            'destinacao_final' => 'GUARDA_PERMANENTE',
        ]);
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
    private function documento(
        TabelaTemporalidade $ttd,
        array $overrides = []
    ): DocumentoDigitalizado {
        return DocumentoDigitalizado::create(array_merge([
            'titulo' => 'Documento de teste',
            'assunto' => 'Assunto de teste',
            'tipo_documental' => $ttd->tipo_documental,
            'tabela_temporalidade_id' => $ttd->id,
            'data_emissao_original_papel' => now()->subYears(5)->toDateString(),
            'caminho_arquivo' => 'documentos/teste.pdf',
            'hash_sha256' => str_repeat('a', 64),
            'tamanho_arquivo' => 100,
            'data_hora_digitalizacao' => now(),
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador de Teste',
            'destinacao_final' => $ttd->destinacao_final === 'ELIMINACAO'
                ? 'GUARDA_TEMPORARIA'
                : 'GUARDA_PERMANENTE',
            'status' => 'DIGITALIZADO',
        ], $overrides));
    }

    public function test_impede_geracao_de_edital_para_documentos_de_guarda_permanente(): void
    {
        $documento = $this->documento($this->ttdPermanente);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage(
            EliminacaoDocumentalService::MENSAGEM_GUARDA_PERMANENTE
        );

        $this->service->incluirEmEditalEliminacao($documento);
    }

    public function test_impede_edital_quando_prazo_de_guarda_ainda_nao_venceu(): void
    {
        $documento = $this->documento($this->ttdTemporaria, [
            'data_emissao_original_papel' => now()->toDateString(),
        ]);

        $this->expectException(RuntimeException::class);
        $this->expectExceptionMessage('prazo de guarda ainda não venceu');

        $this->service->incluirEmEditalEliminacao($documento);
    }

    public function test_cria_edital_com_documentos_elegiveis_e_fotografia_do_hash(): void
    {
        $usuario = $this->usuarioComPerfil();
        $documento = $this->documento($this->ttdTemporaria);

        $this->actingAs($usuario)
            ->post('/eliminacao', [
                'documento_ids' => [$documento->id],
                'prazo_impugnacao_dias' => 30,
                'descricao' => 'Lote de teste',
            ])
            ->assertRedirect();

        $edital = EditalEliminacao::firstOrFail();

        $this->assertSame(EditalEliminacao::STATUS_RASCUNHO, $edital->status);
        $this->assertSame(30, $edital->prazo_impugnacao_dias);
        $this->assertDatabaseHas('edital_eliminacao_documento', [
            'edital_eliminacao_id' => $edital->id,
            'documento_digitalizado_id' => $documento->id,
            'hash_sha256' => $documento->hash_sha256,
        ]);
    }

    public function test_rejeita_prazo_de_impugnacao_menor_que_30_dias(): void
    {
        $usuario = $this->usuarioComPerfil();
        $documento = $this->documento($this->ttdTemporaria);

        $this->actingAs($usuario)
            ->post('/eliminacao', [
                'documento_ids' => [$documento->id],
                'prazo_impugnacao_dias' => 10,
            ])
            ->assertSessionHasErrors('prazo_impugnacao_dias');
    }

    public function test_fluxo_completo_publica_ata_e_registra_destruicao(): void
    {
        $usuario = $this->usuarioComPerfil();
        $documento = $this->documento($this->ttdTemporaria);

        $edital = $this->service->criarEdital([$documento->id], $usuario->id);
        $this->service->publicar($edital);

        // Antes do prazo, a ata é bloqueada.
        try {
            $this->service->registrarAta($edital->fresh(), [
                'cpad_membros' => 'Membro A, Membro B',
                'responsavel_ata_nome' => 'Presidente da CPAD',
                'ata_conteudo' => 'Ata de teste',
            ]);
            $this->fail('A ata deveria ser bloqueada antes do prazo.');
        } catch (RuntimeException $e) {
            $this->assertStringContainsString('prazo de impugnação', $e->getMessage());
        }

        $this->travel(31)->days();

        $edital = $this->service->registrarAta($edital->fresh(), [
            'cpad_membros' => 'Membro A, Membro B',
            'responsavel_ata_nome' => 'Presidente da CPAD',
            'ata_conteudo' => 'Ata de teste',
        ]);

        $this->assertSame(EditalEliminacao::STATUS_ATA_REGISTRADA, $edital->status);

        $edital = $this->service->registrarDestruicao($edital, [
            'metodo' => 'Fragmentação',
            'responsavel' => 'Equipe de arquivo',
        ], $usuario->id);

        $this->assertSame(EditalEliminacao::STATUS_CONCLUIDO, $edital->status);
        $this->assertSame('ELIMINADO', $documento->fresh()->status);
        $this->assertDatabaseHas('edital_eliminacao_documento', [
            'edital_eliminacao_id' => $edital->id,
            'documento_digitalizado_id' => $documento->id,
            'destruido' => true,
        ]);
        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => $usuario->id,
            'acao' => 'ELIMINOU',
        ]);

        // A cópia digital continua existindo (não é excluída).
        $this->assertDatabaseHas('documento_digitalizados', [
            'id' => $documento->id,
        ]);
    }

    public function test_impugnacao_deferida_retira_documento_do_edital(): void
    {
        $usuario = $this->usuarioComPerfil();
        $documentoA = $this->documento($this->ttdTemporaria);
        $documentoB = $this->documento($this->ttdTemporaria);

        $edital = $this->service->criarEdital(
            [$documentoA->id, $documentoB->id],
            $usuario->id
        );
        $this->service->publicar($edital);

        // Impugnação é pública (sem login).
        $this->post("/editais/{$edital->id}/impugnar", [
            'nome' => 'Cidadão',
            'email' => 'cidadao@example.com',
            'documento_digitalizado_id' => $documentoA->id,
            'justificativa' => 'Documento ainda é necessário.',
        ])->assertRedirect();

        $impugnacao = ImpugnacaoEliminacao::firstOrFail();
        $this->assertSame(ImpugnacaoEliminacao::STATUS_PENDENTE, $impugnacao->status);

        $this->actingAs($usuario)
            ->post("/eliminacao/impugnacoes/{$impugnacao->id}/julgar", [
                'resultado' => ImpugnacaoEliminacao::STATUS_DEFERIDA,
                'resposta' => 'Deferido: documento permanece no arquivo.',
            ])
            ->assertRedirect();

        $this->assertDatabaseMissing('edital_eliminacao_documento', [
            'edital_eliminacao_id' => $edital->id,
            'documento_digitalizado_id' => $documentoA->id,
        ]);
        $this->assertDatabaseHas('edital_eliminacao_documento', [
            'edital_eliminacao_id' => $edital->id,
            'documento_digitalizado_id' => $documentoB->id,
        ]);
    }

    public function test_pagina_publica_do_edital_so_aparece_depois_de_publicado(): void
    {
        $usuario = $this->usuarioComPerfil();
        $documento = $this->documento($this->ttdTemporaria);
        $edital = $this->service->criarEdital([$documento->id], $usuario->id);

        $this->get("/editais/{$edital->id}")->assertNotFound();

        $this->service->publicar($edital);

        $this->get("/editais/{$edital->id}")->assertOk();
        $this->get('/editais')->assertOk();
    }

    public function test_perfil_sem_permissao_nao_gerencia_eliminacao(): void
    {
        $auditor = $this->usuarioComPerfil('Auditor');

        $this->actingAs($auditor)->get('/eliminacao')->assertForbidden();
    }

    public function test_trilha_de_auditoria_continua_imutavel(): void
    {
        $registro = TrilhaAuditoria::create([
            'documento_digitalizado_id' => $this->documento($this->ttdTemporaria)->id,
            'usuario_id' => $this->usuarioComPerfil()->id,
            'acao' => 'VISUALIZOU',
        ]);

        $this->expectException(RuntimeException::class);

        $registro->update(['acao' => 'BAIXOU']);
    }
}
