<?php

namespace Tests\Feature;

use App\Models\AssinaturaDocumento;
use App\Models\DocumentoDigitalizado;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class AssinaturaTest extends TestCase
{
    use RefreshDatabase;

    private const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";

    private User $usuario;

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(DocumentoDigitalizado::DISCO);
        $this->usuario = User::factory()->create();
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function criarDocumento(array $overrides = []): DocumentoDigitalizado
    {
        $conteudo = $overrides['_conteudo'] ?? self::PDF;
        unset($overrides['_conteudo']);

        $hash = hash('sha256', $conteudo);
        $caminho = 'documentos/'.$hash.'.pdf';

        Storage::disk(DocumentoDigitalizado::DISCO)->put($caminho, $conteudo);

        return DocumentoDigitalizado::create(array_merge([
            'titulo' => 'Ofício de teste',
            'assunto' => 'Assunto de teste',
            'tipo_documental' => 'Ofício',
            'caminho_arquivo' => $caminho,
            'hash_sha256' => $hash,
            'tamanho_arquivo' => strlen($conteudo),
            'data_hora_digitalizacao' => now(),
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador de Teste',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
            'status' => 'DIGITALIZADO',
            'publico' => false,
        ], $overrides));
    }

    private function assinarSimulada(DocumentoDigitalizado $documento)
    {
        return $this->actingAs($this->usuario)
            ->post(route('documentos.assinar', $documento), ['tipo' => 'SIMULADA']);
    }

    public function test_assinatura_simulada_e_registrada_sem_alterar_status(): void
    {
        $documento = $this->criarDocumento();

        $this->assinarSimulada($documento)
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'warning');

        $documento->refresh();
        $this->assertSame('DIGITALIZADO', $documento->status);

        $assinatura = $documento->assinaturaRecente;
        $this->assertNotNull($assinatura);
        $this->assertSame(AssinaturaDocumento::TIPO_SIMULADA, $assinatura->tipo);
        $this->assertSame(AssinaturaDocumento::STATUS_ASSINADA, $assinatura->status);
        $this->assertSame($this->usuario->id, $assinatura->usuario_id);
        $this->assertSame($documento->hash_sha256, $assinatura->hash_documento);
        $this->assertNotNull($assinatura->assinado_em);

        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => $this->usuario->id,
            'acao' => 'ASSINOU',
            'origem' => 'APP',
        ]);
    }

    public function test_assinatura_simulada_nao_libera_publicacao(): void
    {
        $documento = $this->criarDocumento(['destinacao_final' => 'GUARDA_TEMPORARIA']);

        $this->assinarSimulada($documento)->assertRedirect();
        $documento->refresh();

        $this->assertFalse($documento->podeSerPublico());

        $this->actingAs($this->usuario)
            ->patch(route('documentos.publicacao', $documento), ['publico' => true])
            ->assertRedirect();

        $documento->refresh();
        $this->assertFalse($documento->publico);
        $this->assertNull($documento->publicado_em);
    }

    public function test_nao_permite_duas_assinaturas_ativas(): void
    {
        $documento = $this->criarDocumento();

        $this->assinarSimulada($documento)->assertRedirect();
        $this->assinarSimulada($documento)
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'error');

        $this->assertSame(1, $documento->assinaturas()->count());
    }

    public function test_verificacao_confere_arquivo_intacto(): void
    {
        $documento = $this->criarDocumento();
        $this->assinarSimulada($documento);

        $this->actingAs($this->usuario)
            ->post(route('documentos.assinatura.verificar', $documento))
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'success');

        $documento->refresh();
        $this->assertSame(
            AssinaturaDocumento::STATUS_ASSINADA,
            $documento->assinaturaRecente->status
        );

        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'acao' => 'VERIFICOU',
        ]);
    }

    public function test_verificacao_detecta_arquivo_alterado(): void
    {
        $documento = $this->criarDocumento();
        $this->assinarSimulada($documento);

        // Altera o PDF depois da assinatura
        Storage::disk(DocumentoDigitalizado::DISCO)->put(
            $documento->caminho_arquivo,
            self::PDF."arquivo adulterado\n"
        );

        $this->actingAs($this->usuario)
            ->post(route('documentos.assinatura.verificar', $documento))
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'error');

        $documento->refresh();
        $this->assertSame(
            AssinaturaDocumento::STATUS_INVALIDA,
            $documento->assinaturaRecente->status
        );

        $auditoria = $documento->auditorias()->where('acao', 'VERIFICOU')->latest('id')->first();
        $this->assertNotNull($auditoria);
        $this->assertFalse($auditoria->detalhes['confere']);
    }

    public function test_revogar_assinatura(): void
    {
        $documento = $this->criarDocumento();
        $this->assinarSimulada($documento);

        $this->actingAs($this->usuario)
            ->post(route('documentos.assinatura.revogar', $documento))
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'success');

        $documento->refresh();
        $assinatura = $documento->assinaturaRecente;
        $this->assertSame(AssinaturaDocumento::STATUS_REVOGADA, $assinatura->status);
        $this->assertNotNull($assinatura->revogada_em);

        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'acao' => 'REVOGOU',
        ]);
    }

    public function test_verificar_sem_assinatura_retorna_erro(): void
    {
        $documento = $this->criarDocumento();

        $this->actingAs($this->usuario)
            ->post(route('documentos.assinatura.verificar', $documento))
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'error');

        $this->assertDatabaseMissing('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'acao' => 'VERIFICOU',
        ]);
    }

    public function test_assinatura_icp_brasil_sem_certificado_retorna_aviso(): void
    {
        $documento = $this->criarDocumento();

        $this->actingAs($this->usuario)
            ->post(route('documentos.assinar', $documento), ['tipo' => 'ICP_BRASIL'])
            ->assertRedirect()
            ->assertSessionHas('toast.type', 'error');

        $this->assertSame(0, $documento->assinaturas()->count());
    }

    public function test_visitante_nao_pode_assinar(): void
    {
        $documento = $this->criarDocumento();

        $this->post(route('documentos.assinar', $documento), ['tipo' => 'SIMULADA'])
            ->assertRedirect(route('login'));

        $this->assertSame(0, $documento->assinaturas()->count());
    }

    public function test_pagina_do_documento_expoe_assinatura(): void
    {
        $documento = $this->criarDocumento();
        $this->assinarSimulada($documento);

        $this->actingAs($this->usuario)
            ->get(route('documentos.show', $documento))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Documentos/Show')
                ->where('assinatura.tipo', AssinaturaDocumento::TIPO_SIMULADA)
                ->where('assinatura.status', AssinaturaDocumento::STATUS_ASSINADA));
    }
}
