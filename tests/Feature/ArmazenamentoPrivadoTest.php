<?php

namespace Tests\Feature;

use App\Models\DocumentoDigitalizado;
use App\Models\TabelaTemporalidade;
use App\Models\User;
use App\Services\PdfValidationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Laravel\Sanctum\Sanctum;
use RuntimeException;
use Tests\TestCase;

/**
 * F0 do roadmap: o acervo digitalizado fica em disco privado (EDS §4.3)
 * e nunca é servido diretamente pela web.
 */
class ArmazenamentoPrivadoTest extends TestCase
{
    use RefreshDatabase;

    private const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake('public');
        Storage::fake(DocumentoDigitalizado::DISCO);
    }

    private function operador(): User
    {
        $usuario = User::factory()->create();
        $usuario->syncRoles(['Operador de Digitalização']);

        return $usuario;
    }

    private function ttd(): TabelaTemporalidade
    {
        return TabelaTemporalidade::create([
            'tipo_documental' => 'Ofício',
            'prazo_guarda_corrente' => 5,
            'prazo_guarda_intermediaria' => 10,
            'destinacao_final' => 'ELIMINACAO',
        ]);
    }

    private function documentoNoDisco(string $disco, ?string $conteudo = null): DocumentoDigitalizado
    {
        $conteudo ??= self::PDF;
        $hash = hash('sha256', $conteudo);
        $caminho = "documentos/2026/01/01/{$hash}.pdf";

        Storage::disk($disco)->put($caminho, $conteudo);

        return DocumentoDigitalizado::create([
            'titulo' => 'Ofício antigo',
            'tipo_documental' => 'Ofício',
            'caminho_arquivo' => $caminho,
            'hash_sha256' => hash('sha256', self::PDF),
            'tamanho_arquivo' => strlen($conteudo),
            'data_hora_digitalizacao' => now(),
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador',
            'status' => 'DIGITALIZADO',
        ]);
    }

    public function test_disco_do_acervo_e_privado_e_fora_da_pasta_publica(): void
    {
        $config = config('filesystems.disks.'.DocumentoDigitalizado::DISCO);

        $this->assertSame('private', $config['visibility']);
        $this->assertFalse($config['serve'] ?? false);
        $this->assertStringStartsNotWith(storage_path('app/public'), $config['root']);
    }

    public function test_upload_web_grava_no_disco_privado(): void
    {
        $this->actingAs($this->operador())->postJson('/documentos', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDF),
            'titulo' => 'Ofício 1',
            'tipo_documental' => 'Ofício',
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
        ])->assertSuccessful();

        $documento = DocumentoDigitalizado::sole();

        Storage::disk(DocumentoDigitalizado::DISCO)->assertExists($documento->caminho_arquivo);
        Storage::disk('public')->assertMissing($documento->caminho_arquivo);
        $this->assertSame(hash('sha256', self::PDF), $documento->hashDoArquivo());
    }

    public function test_upload_api_grava_no_disco_privado(): void
    {
        Sanctum::actingAs($this->operador());

        $this->postJson('/api/documentos/upload', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDF),
            'titulo' => 'Ofício 2',
            'tabela_temporalidade_id' => $this->ttd()->id,
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
        ])->assertCreated();

        $documento = DocumentoDigitalizado::sole();

        Storage::disk(DocumentoDigitalizado::DISCO)->assertExists($documento->caminho_arquivo);
        Storage::disk('public')->assertMissing($documento->caminho_arquivo);
    }

    public function test_download_e_visualizacao_leem_do_disco_privado_com_auditoria(): void
    {
        $documento = $this->documentoNoDisco(DocumentoDigitalizado::DISCO);
        $operador = $this->operador();

        $download = $this->actingAs($operador)->get("/documentos/{$documento->id}/download")->assertOk();
        $this->assertSame(self::PDF, $download->streamedContent());

        $this->actingAs($operador)->get("/documentos/{$documento->id}/visualizar")
            ->assertOk()
            ->assertHeader('Content-Type', 'application/pdf');

        $this->assertDatabaseHas('trilha_auditorias', ['documento_digitalizado_id' => $documento->id, 'acao' => 'BAIXOU']);
        $this->assertDatabaseHas('trilha_auditorias', ['documento_digitalizado_id' => $documento->id, 'acao' => 'VISUALIZOU']);
    }

    public function test_erro_interno_da_api_nao_expoe_a_mensagem_da_excecao(): void
    {
        Sanctum::actingAs($this->operador());

        $this->mock(PdfValidationService::class)
            ->shouldReceive('analisar')
            ->andThrow(new RuntimeException('SQLSTATE detalhe interno sensivel'));

        $this->postJson('/api/documentos/upload', [
            'arquivo' => UploadedFile::fake()->createWithContent('doc.pdf', self::PDF),
            'titulo' => 'Ofício 3',
            'tabela_temporalidade_id' => $this->ttd()->id,
            'operador_responsavel_cpf' => '111.444.777-35',
            'operador_responsavel_nome' => 'Operador',
            'destinacao_final' => 'GUARDA_TEMPORARIA',
        ])
            ->assertStatus(500)
            ->assertDontSee('detalhe interno sensivel');
    }

    public function test_comando_migra_do_disco_publico_e_apaga_a_origem(): void
    {
        $documento = $this->documentoNoDisco('public');

        $this->artisan('digitalized-docs:migrar-disco-privado')->assertSuccessful();

        Storage::disk(DocumentoDigitalizado::DISCO)->assertExists($documento->caminho_arquivo);
        Storage::disk('public')->assertMissing($documento->caminho_arquivo);
        $this->assertSame($documento->hash_sha256, $documento->hashDoArquivo());

        // Idempotente: segunda execução não falha nem altera nada.
        $this->artisan('digitalized-docs:migrar-disco-privado')->assertSuccessful();
        Storage::disk(DocumentoDigitalizado::DISCO)->assertExists($documento->caminho_arquivo);
    }

    public function test_dry_run_nao_altera_arquivos(): void
    {
        $documento = $this->documentoNoDisco('public');

        $this->artisan('digitalized-docs:migrar-disco-privado', ['--dry-run' => true])->assertSuccessful();

        Storage::disk('public')->assertExists($documento->caminho_arquivo);
        Storage::disk(DocumentoDigitalizado::DISCO)->assertMissing($documento->caminho_arquivo);
    }

    public function test_manter_origem_copia_sem_apagar(): void
    {
        $documento = $this->documentoNoDisco('public');

        $this->artisan('digitalized-docs:migrar-disco-privado', ['--manter-origem' => true])->assertSuccessful();

        Storage::disk('public')->assertExists($documento->caminho_arquivo);
        Storage::disk(DocumentoDigitalizado::DISCO)->assertExists($documento->caminho_arquivo);
    }

    public function test_arquivo_com_hash_divergente_e_migrado_como_evidencia(): void
    {
        $documento = $this->documentoNoDisco('public', self::PDF.'adulterado');

        $this->artisan('digitalized-docs:migrar-disco-privado')
            ->expectsOutputToContain('hash da origem difere')
            ->assertSuccessful();

        Storage::disk(DocumentoDigitalizado::DISCO)->assertExists($documento->caminho_arquivo);
        $this->assertNotSame($documento->hash_sha256, $documento->hashDoArquivo());
    }
}
