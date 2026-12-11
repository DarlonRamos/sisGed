<?php

namespace Tests\Feature;

use App\Models\DocumentoDigitalizado;
use App\Models\User;
use App\Services\AssinaturaService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;
use ZipArchive;

class LaiTest extends TestCase
{
    use RefreshDatabase;

    private const PDF = "%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n";

    protected function setUp(): void
    {
        parent::setUp();

        Storage::fake(DocumentoDigitalizado::DISCO);
    }

    /**
     * Cria um documento com o PDF de teste gravado no disco fake.
     *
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
            'destinacao_final' => 'GUARDA_PERMANENTE',
            'status' => 'DIGITALIZADO',
            'publico' => true,
        ], $overrides));
    }

    public function test_lista_publica_mostra_apenas_documentos_publicos_do_tenant(): void
    {
        $this->criarDocumento();

        $this->criarDocumento([
            'titulo' => 'Documento privado',
            'publico' => false,
        ]);

        $this->criarDocumento([
            'titulo' => 'Documento de outro tenant',
            'tenant_id' => 'outro',
        ]);

        $this->get(route('lai.index'))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Lai/Index')
                ->where('documentos.total', 1)
                ->where('documentos.data.0.titulo', 'Ofício de teste')
                // Dados sensíveis não vão para o cidadão
                ->missing('documentos.data.0.operador_responsavel_cpf')
                ->missing('documentos.data.0.caminho_arquivo')
                ->missing('documentos.data.0.tenant_id'));
    }

    public function test_pagina_publica_nao_expoe_cpf_do_operador(): void
    {
        $this->criarDocumento();

        $this->get(route('lai.index'))
            ->assertOk()
            ->assertDontSee('111.444.777-35');
    }

    public function test_download_de_documento_publico_gera_zip_e_auditoria_lai(): void
    {
        $documento = $this->criarDocumento();

        $this->get(route('lai.download', $documento))
            ->assertOk()
            ->assertHeader('Content-Type', 'application/zip');

        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => null,
            'acao' => 'BAIXOU',
            'origem' => 'LAI',
        ]);

        $auditoria = $documento->auditorias()->where('acao', 'BAIXOU')->first();

        $this->assertNotNull($auditoria);
        $this->assertSame('127.0.0.1', $auditoria->ip_origem);
        $this->assertArrayHasKey('ip', $auditoria->detalhes);
        $this->assertArrayHasKey('user_agent', $auditoria->detalhes);
    }

    public function test_zip_do_lai_inclui_assinatura_simulada_nos_metadados(): void
    {
        $documento = $this->criarDocumento();

        $service = app(AssinaturaService::class);
        $usuario = User::factory()->create();
        $service->assinarSimulada($documento, $usuario);

        $resposta = $this->get(route('lai.download', $documento))->assertOk();

        $arquivoTemp = tempnam(sys_get_temp_dir(), 'lai-zip-');
        file_put_contents($arquivoTemp, $resposta->streamedContent());

        $zip = new ZipArchive;
        $this->assertTrue($zip->open($arquivoTemp));
        $json = $zip->getFromName('metadados.json');
        $zip->close();
        @unlink($arquivoTemp);

        $this->assertIsString($json);
        $metadados = json_decode($json, true);

        $this->assertSame('SIMULADA', $metadados['assinatura']['tipo']);
        $this->assertSame('ASSINADA', $metadados['assinatura']['status']);
        $this->assertFalse($metadados['assinatura']['validade_juridica']);
        $this->assertSame($documento->hash_sha256, $metadados['assinatura']['hash_documento']);
    }

    public function test_download_de_documento_nao_publico_retorna_404(): void
    {
        $documento = $this->criarDocumento([
            'titulo' => 'Privado',
            'publico' => false,
        ]);

        $this->get(route('lai.download', $documento))->assertNotFound();
        $this->assertDatabaseMissing('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'acao' => 'BAIXOU',
        ]);
    }

    public function test_download_de_outro_tenant_retorna_404(): void
    {
        $documento = $this->criarDocumento([
            'tenant_id' => 'outro',
        ]);

        $this->get(route('lai.download', $documento))->assertNotFound();
    }

    public function test_verificacao_de_hash_confere_arquivo_original(): void
    {
        $documento = $this->criarDocumento();

        $this->get(route('lai.verificar', $documento->hash_sha256))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Lai/Verificar')
                ->where('encontrado', true)
                ->where('documento.titulo', 'Ofício de teste'));

        $arquivo = UploadedFile::fake()->createWithContent('documento.pdf', self::PDF);

        $this->post(route('lai.verificar.post', $documento->hash_sha256), [
            'arquivo' => $arquivo,
        ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Lai/Verificar')
                ->where('resultado.confere', true)
                ->where('resultado.hash_calculado', $documento->hash_sha256));

        $this->assertDatabaseHas('trilha_auditorias', [
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => null,
            'acao' => 'VERIFICOU',
            'origem' => 'LAI',
        ]);
    }

    public function test_verificacao_detecta_arquivo_alterado(): void
    {
        $documento = $this->criarDocumento();
        $alterado = self::PDF."arquivo adulterado\n";

        $arquivo = UploadedFile::fake()->createWithContent('alterado.pdf', $alterado);

        $this->post(route('lai.verificar.post', $documento->hash_sha256), [
            'arquivo' => $arquivo,
        ])
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->where('resultado.confere', false));
    }

    public function test_verificacao_de_hash_inexistente_retorna_pagina_sem_documento(): void
    {
        $hash = str_repeat('a', 64);

        $this->get(route('lai.verificar', $hash))
            ->assertOk()
            ->assertInertia(fn (Assert $page) => $page
                ->component('Lai/Verificar')
                ->where('encontrado', false)
                ->where('documento', null));
    }

    public function test_trava_de_destinacao_impede_publicacao(): void
    {
        // GUARDA_TEMPORARIA + DIGITALIZADO não pode ser público
        $documento = $this->criarDocumento([
            'destinacao_final' => 'GUARDA_TEMPORARIA',
            'status' => 'DIGITALIZADO',
            'publico' => true,
        ]);

        $documento->refresh();
        $this->assertFalse($documento->publico);
        $this->assertNull($documento->publicado_em);
    }

    public function test_publicacao_grava_data_e_despublica_ao_mudar_destinacao(): void
    {
        $documento = $this->criarDocumento();
        $documento->refresh();

        $this->assertTrue($documento->publico);
        $this->assertNotNull($documento->publicado_em);

        $documento->destinacao_final = 'GUARDA_TEMPORARIA';
        $documento->save();
        $documento->refresh();

        $this->assertFalse($documento->publico);
        $this->assertNull($documento->publicado_em);
    }

    public function test_publicacao_despublica_ao_mudar_status_assinado(): void
    {
        $documento = $this->criarDocumento([
            'destinacao_final' => 'GUARDA_TEMPORARIA',
            'status' => 'ASSINADO',
            'publico' => true,
        ]);

        $documento->refresh();
        $this->assertTrue($documento->publico);

        $documento->status = 'DIGITALIZADO';
        $documento->save();
        $documento->refresh();

        $this->assertFalse($documento->publico);
        $this->assertNull($documento->publicado_em);
    }
}
