<?php

namespace App\Http\Controllers;

use App\Models\DocumentoDigitalizado;
use App\Models\TrilhaAuditoria;
use BaconQrCode\Renderer\Image\SvgImageBackEnd;
use BaconQrCode\Renderer\ImageRenderer;
use BaconQrCode\Renderer\RendererStyle\RendererStyle;
use BaconQrCode\Writer;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;
use ZipStream\ZipStream;

class LaiController extends Controller
{
    /**
     * Tenant atual. Hoje o sistema é single-tenant ('default'), mas o
     * Portal LAI já nasce com o filtro explícito (EDS §4.2 — multi-tenant).
     */
    private const TENANT = 'default';

    /**
     * Apenas campos públicos vão para o navegador do cidadão.
     * CPF do operador, caminho de storage e tenant_id ficam de fora.
     */
    private const CAMPOS_PUBLICOS = [
        'id',
        'titulo',
        'assunto',
        'tipo_documental',
        'data_emissao_original_papel',
        'data_hora_digitalizacao',
        'destinacao_final',
        'status',
        'formato_arquivo',
        'resolucao_dpi',
        'tamanho_arquivo',
        'hash_sha256',
        'publicado_em',
    ];

    /**
     * Lista pública (sem autenticação) dos documentos publicados.
     */
    public function index(Request $request)
    {
        $query = DocumentoDigitalizado::query()
            ->where('tenant_id', self::TENANT)
            ->where('publico', true);

        if ($request->filled('busca')) {
            $busca = $request->input('busca');

            $query->where(function ($q) use ($busca) {
                $q->where('titulo', 'like', "%{$busca}%")
                    ->orWhere('assunto', 'like', "%{$busca}%")
                    ->orWhere('tipo_documental', 'like', "%{$busca}%")
                    ->orWhere('hash_sha256', 'like', "%{$busca}%");
            });
        }

        if ($request->filled('tipo_documental')) {
            $query->where('tipo_documental', $request->input('tipo_documental'));
        }

        $documentos = $query
            ->orderByDesc('publicado_em')
            ->paginate(12)
            ->withQueryString()
            ->through(fn (DocumentoDigitalizado $documento) => $documento->only(self::CAMPOS_PUBLICOS));

        // Tipos documentais disponíveis no portal (para o filtro)
        $tiposDocumentais = DocumentoDigitalizado::query()
            ->where('tenant_id', self::TENANT)
            ->where('publico', true)
            ->distinct()
            ->pluck('tipo_documental')
            ->filter()
            ->sort()
            ->values();

        return Inertia::render('Lai/Index', [
            'documentos' => $documentos,
            'tiposDocumentais' => $tiposDocumentais,
            'filtros' => $request->only(['busca', 'tipo_documental']),
        ]);
    }

    /**
     * Download da cópia autenticada (EDS §6.1):
     * ZIP com documento.pdf + espelho.pdf + metadados.json.
     */
    public function download(Request $request, int $id)
    {
        $documento = DocumentoDigitalizado::query()
            ->where('tenant_id', self::TENANT)
            ->where('publico', true)
            ->findOrFail($id);

        if (! $documento->arquivoExiste()) {
            abort(404, 'Arquivo original não encontrado.');
        }

        $caminho = $documento->caminho_arquivo;

        // Auditoria pública: sem usuário autenticado, origem LAI e IP.
        $this->registrarAuditoria($documento, 'BAIXOU', $request);

        $metadados = $this->montarMetadados($documento);

        $espelho = Pdf::loadView('pdf.espelho-lai', [
            'documento' => $documento,
            'metadados' => $metadados,
            'qrDataUri' => $this->qrDataUri($metadados['verificacao']['url']),
        ])->setPaper('a4')->output();

        $json = json_encode(
            $metadados,
            JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
        );

        $nomeZip = 'copia-autenticada-'.Str::slug($documento->titulo).'-'.$documento->id.'.zip';

        return response()->streamDownload(function () use ($caminho, $espelho, $json, $nomeZip) {
            $original = DocumentoDigitalizado::disco()->readStream($caminho);

            $zip = new ZipStream(
                outputName: $nomeZip,
                sendHttpHeaders: false,
                defaultEnableZeroHeader: false,
            );

            $zip->addFileFromStream(fileName: 'documento.pdf', stream: $original);
            $zip->addFile(fileName: 'espelho.pdf', data: $espelho);
            $zip->addFile(fileName: 'metadados.json', data: $json);

            $zip->finish();

            if (is_resource($original)) {
                fclose($original);
            }
        }, $nomeZip, [
            'Content-Type' => 'application/zip',
            'Cache-Control' => 'no-store, no-cache, must-revalidate',
        ]);
    }

    /**
     * Página pública de verificação do hash (QR Code do espelho).
     * Mostra o documento e o formulário de conferência.
     */
    public function verificar(Request $request, string $hash)
    {
        $hash = strtolower($hash);

        $documento = $this->buscarDocumentoPublicoPorHash($hash);

        if ($documento) {
            $this->registrarAuditoria($documento, 'VISUALIZOU', $request);
        }

        return $this->paginaVerificacao($hash, $documento, null);
    }

    /**
     * Calcula o SHA-256 do PDF enviado e compara com o hash da URL.
     */
    public function verificarArquivo(Request $request, string $hash)
    {
        $hash = strtolower($hash);

        $documento = $this->buscarDocumentoPublicoPorHash($hash);

        $request->validate([
            'arquivo' => 'required|file|mimes:pdf|max:51200',
        ]);

        $arquivo = $request->file('arquivo');
        $hashCalculado = hash_file('sha256', $arquivo->getRealPath());
        $confere = hash_equals($hash, $hashCalculado);

        $resultado = [
            'confere' => $confere,
            'hash_calculado' => $hashCalculado,
            'nome_arquivo' => $arquivo->getClientOriginalName(),
            'tamanho_arquivo' => $arquivo->getSize(),
        ];

        if ($documento) {
            $this->registrarAuditoria($documento, 'VERIFICOU', $request, [
                'hash_informado' => $hash,
                'hash_calculado' => $hashCalculado,
                'confere' => $confere,
                'nome_arquivo' => $arquivo->getClientOriginalName(),
            ]);
        }

        return $this->paginaVerificacao($hash, $documento, $resultado);
    }

    private function buscarDocumentoPublicoPorHash(string $hash): ?DocumentoDigitalizado
    {
        return DocumentoDigitalizado::query()
            ->where('tenant_id', self::TENANT)
            ->where('publico', true)
            ->where('hash_sha256', $hash)
            ->first();
    }

    private function paginaVerificacao(string $hash, ?DocumentoDigitalizado $documento, ?array $resultado)
    {
        return Inertia::render('Lai/Verificar', [
            'hash' => $hash,
            'encontrado' => $documento !== null,
            'documento' => $documento?->only([
                'id',
                'titulo',
                'assunto',
                'tipo_documental',
                'data_hora_digitalizacao',
                'destinacao_final',
                'status',
                'formato_arquivo',
                'tamanho_arquivo',
                'hash_sha256',
                'publicado_em',
            ]),
            'resultado' => $resultado,
        ]);
    }

    /**
     * Espelho de metadados (Decreto 10.278/2020 — EDS §5.2).
     * O mesmo array alimenta o espelho.pdf e o metadados.json.
     */
    private function montarMetadados(DocumentoDigitalizado $documento): array
    {
        $urlVerificacao = url('/lai/verificar/'.$documento->hash_sha256);
        $assinatura = $documento->assinaturaAtiva;

        return [
            'portal' => 'SisGED — Portal da Transparência (LAI)',
            'gerado_em' => now()->toIso8601String(),
            'documento' => [
                'id' => $documento->id,
                'titulo' => $documento->titulo,
                'assunto' => $documento->assunto,
                'tipo_documental' => $documento->tipo_documental,
                'suporte_original' => $documento->suporte_original,
                'data_emissao_original_papel' => optional($documento->data_emissao_original_papel)->toDateString(),
                'localizacao_fisica_original' => $documento->localizacao_fisica_original,
                'data_hora_digitalizacao' => optional($documento->data_hora_digitalizacao)->toIso8601String(),
                'operador_responsavel_nome' => $documento->operador_responsavel_nome,
                'operador_responsavel_cpf' => $documento->operador_responsavel_cpf,
                'equipamento_scanner' => $documento->equipamento_scanner,
                'resolucao_dpi' => $documento->resolucao_dpi,
                'formato_arquivo' => $documento->formato_arquivo,
                'tamanho_arquivo' => $documento->tamanho_arquivo,
                'hash_sha256' => $documento->hash_sha256,
                'destinacao_final' => $documento->destinacao_final,
                'status' => $documento->status,
                'publicado_em' => optional($documento->publicado_em)->toIso8601String(),
            ],
            'arquivo' => [
                'nome' => 'documento.pdf',
                'sha256' => $documento->hash_sha256,
                'tamanho_bytes' => $documento->tamanho_arquivo,
                'formato' => $documento->formato_arquivo,
            ],
            'assinatura' => $assinatura ? [
                'tipo' => $assinatura->tipo,
                'status' => $assinatura->status,
                'validade_juridica' => $assinatura->temValidadeJuridica(),
                'titular' => $assinatura->certificado_titular,
                'emissor' => $assinatura->certificado_emissor,
                'assinado_em' => optional($assinatura->assinado_em)->toIso8601String(),
                'hash_documento' => $assinatura->hash_documento,
            ] : null,
            'verificacao' => [
                'url' => $urlVerificacao,
                'instrucoes' => 'Acesse a URL, envie o PDF e confirme se o hash SHA-256 confere com o original.',
            ],
            'base_legal' => 'Decreto nº 10.278/2020, art. 5º e Lei nº 12.527/2011 (LAI)',
        ];
    }

    /**
     * QR Code em SVG (data URI). Sem GD: o dompdf desenha o SVG.
     */
    private function qrDataUri(string $conteudo): string
    {
        $renderer = new ImageRenderer(
            new RendererStyle(240, 1),
            new SvgImageBackEnd
        );

        $svg = (new Writer($renderer))->writeString($conteudo);

        return 'data:image/svg+xml;base64,'.base64_encode($svg);
    }

    /**
     * Trilha de auditoria de acesso público (EDS §8).
     *
     * @param  array<string, mixed>  $extras  Dados adicionais do evento.
     */
    private function registrarAuditoria(
        DocumentoDigitalizado $documento,
        string $acao,
        Request $request,
        array $extras = []
    ): void {
        // user_agent real pode passar de 255 caracteres (coluna varchar(255)).
        $userAgent = substr((string) $request->userAgent(), 0, 255);
        $ip = $request->ip();

        TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => null,
            'acao' => $acao,
            'origem' => 'LAI',
            'ip_origem' => $ip,
            'user_agent' => $userAgent,
            'detalhes' => array_merge([
                'ip' => $ip,
                'user_agent' => $userAgent,
                'url' => $request->fullUrl(),
                'motivo' => 'Acesso público via Portal LAI',
            ], $extras),
        ]);
    }
}
