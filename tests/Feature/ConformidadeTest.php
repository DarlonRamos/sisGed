<?php

namespace Tests\Feature;

use App\Models\DocumentoDigitalizado;
use App\Models\TabelaTemporalidade;
use App\Models\TrilhaAuditoria;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ConformidadeTest extends TestCase
{
    use RefreshDatabase;

    private const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";

    private const PDFA = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n<rdf:Description><pdfaid:part>1</pdfaid:part><pdfaid:conformance>B</pdfaid:conformance></rdf:Description>\ntrailer<</Root 1 0 R>>\n%%EOF\n";

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(DocumentoDigitalizado::DISCO);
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
            'titulo' => 'Documento de conformidade',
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
            'tenant_id' => 'default',
        ], $overrides));
    }

    private function criarTtd(): TabelaTemporalidade
    {
        return TabelaTemporalidade::create([
            'tipo_documental' => 'Ofício',
            'prazo_guarda_corrente' => 5,
            'prazo_guarda_intermediaria' => 10,
            'destinacao_final' => 'GUARDA_PERMANENTE',
            'base_legal' => 'Decreto 10.278/2020',
        ]);
    }

    public function test_auditoria_nao_pode_ser_alterada(): void
    {
        $documento = $this->criarDocumento();
        $usuario = User::factory()->create();

        $auditoria = TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => $usuario->id,
            'acao' => 'CRIOU',
            'origem' => 'APP',
        ]);

        $this->expectException(\RuntimeException::class);
        $auditoria->update(['acao' => 'BAIXOU']);
    }

    public function test_auditoria_nao_pode_ser_excluida(): void
    {
        $documento = $this->criarDocumento();
        $usuario = User::factory()->create();

        $auditoria = TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => $usuario->id,
            'acao' => 'CRIOU',
            'origem' => 'APP',
        ]);

        $this->expectException(\RuntimeException::class);
        $auditoria->delete();
    }

    public function test_comando_de_integridade_aprova_arquivo_intacto(): void
    {
        $documento = $this->criarDocumento();

        $this->artisan('digitalized-docs:verify-integrity')
            ->assertExitCode(0);

        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'acao' => 'VERIFICOU',
            'origem' => 'SISTEMA',
        ]);
    }

    public function test_comando_de_integridade_detecta_arquivo_alterado(): void
    {
        $documento = $this->criarDocumento();

        Storage::disk(DocumentoDigitalizado::DISCO)->put(
            $documento->caminho_arquivo,
            self::PDF."conteudo adulterado\n"
        );

        $this->artisan('digitalized-docs:verify-integrity')
            ->assertExitCode(1);

        $auditoria = TrilhaAuditoria::query()
            ->where('documento_digitalizado_id', $documento->id)
            ->where('acao', 'VERIFICOU')
            ->latest('id')
            ->first();

        $this->assertNotNull($auditoria);
        $this->assertFalse($auditoria->detalhes['confere']);
        $this->assertSame('ALTERADO', $auditoria->detalhes['status']);
    }

    public function test_upload_registra_pdf_a_quando_identificado(): void
    {
        $usuario = User::factory()->create();
        $ttd = $this->criarTtd();
        Sanctum::actingAs($usuario);

        $response = $this->post('/api/documentos/upload', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDFA),
            'titulo' => 'Documento PDF/A',
            'tabela_temporalidade_id' => $ttd->id,
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador de Teste',
            'destinacao_final' => 'GUARDA_PERMANENTE',
            'resolucao_dpi' => 300,
        ]);

        $response->assertCreated();
        $this->assertDatabaseHas('documento_digitalizados', [
            'titulo' => 'Documento PDF/A',
            'formato_arquivo' => 'PDF/A-1',
            'resolucao_dpi' => 300,
        ]);
    }

    public function test_upload_registra_pdf_comum_como_pdf_e_avisa(): void
    {
        $usuario = User::factory()->create();
        $ttd = $this->criarTtd();
        Sanctum::actingAs($usuario);

        $response = $this->post('/api/documentos/upload', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDF),
            'titulo' => 'Documento PDF comum',
            'tabela_temporalidade_id' => $ttd->id,
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador de Teste',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
            'resolucao_dpi' => 300,
        ]);

        $response->assertCreated();
        $response->assertJsonPath('aviso', fn ($valor) => is_string($valor) && $valor !== '');
        $this->assertDatabaseHas('documento_digitalizados', [
            'titulo' => 'Documento PDF comum',
            'formato_arquivo' => 'PDF',
        ]);
    }

    public function test_upload_rejeita_resolucao_menor_que_300_dpi(): void
    {
        $usuario = User::factory()->create();
        $ttd = $this->criarTtd();
        Sanctum::actingAs($usuario);

        $response = $this->post('/api/documentos/upload', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDFA),
            'titulo' => 'Documento com DPI baixo',
            'tabela_temporalidade_id' => $ttd->id,
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador de Teste',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
            'resolucao_dpi' => 150,
        ]);

        $response->assertStatus(422);
        $response->assertJsonValidationErrors('resolucao_dpi');
    }
}
