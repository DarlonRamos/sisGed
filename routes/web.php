<?php

use App\Http\Controllers\AssinaturaController;
use App\Http\Controllers\AuditoriaController;
use App\Http\Controllers\EliminacaoController;
use App\Http\Controllers\EsicAdminController;
use App\Http\Controllers\EsicController;
use App\Http\Controllers\LaiController;
use App\Http\Controllers\TabelaTemporalidadeController;
use App\Http\Controllers\UsuarioController;
use App\Models\DocumentoDigitalizado;
use App\Models\TabelaTemporalidade;
use App\Models\TrilhaAuditoria;
use App\Rules\ValidCpf;
use App\Services\PdfValidationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;

// Rota inicial
Route::inertia('/', 'welcome')->name('home');

// ==========================================
// PORTAL LAI (público — sem autenticação)
// ==========================================
Route::get('/lai', [LaiController::class, 'index'])->name('lai.index');
Route::get('/lai/verificar/{hash}', [LaiController::class, 'verificar'])->where('hash', '[a-fA-F0-9]{64}')->name('lai.verificar');
Route::post('/lai/verificar/{hash}', [LaiController::class, 'verificarArquivo'])->where('hash', '[a-fA-F0-9]{64}')->name('lai.verificar.post');
Route::get('/lai/{id}/download', [LaiController::class, 'download'])->whereNumber('id')->name('lai.download');

// ==========================================
// ELIMINAÇÃO DE PAPEL (consulta pública e impugnação)
// ==========================================
Route::get('/editais', [EliminacaoController::class, 'publicoIndex'])->name('editais.index');
Route::get('/editais/{edital}', [EliminacaoController::class, 'publicoShow'])->name('editais.show');
Route::post('/editais/{edital}/impugnar', [EliminacaoController::class, 'impugnar'])->name('editais.impugnar');

// ==========================================
// e-SIC (LAI - Lei 12.527/2011)
// ==========================================
Route::get('/esic', [EsicController::class, 'index'])->name('esic.index');
Route::post('/esic', [EsicController::class, 'store'])->name('esic.store');
Route::get('/esic/protocolo/{protocolo}', [EsicController::class, 'protocolo'])->name('esic.protocolo');
Route::get('/esic/acompanhar', [EsicController::class, 'paginaAcompanhar'])->name('esic.acompanhar');
Route::post('/esic/acompanhar', [EsicController::class, 'acompanhar'])->name('esic.acompanhar.post');

// Rotas autenticadas
Route::middleware(['auth', 'verified'])->group(function () {

    Route::get('dashboard', function () {
        $totalDocumentos = DocumentoDigitalizado::count();

        $porStatus = DocumentoDigitalizado::selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status')
            ->toArray();

        $porDestinacao = DocumentoDigitalizado::selectRaw('destinacao_final, COUNT(*) as total')
            ->groupBy('destinacao_final')
            ->pluck('total', 'destinacao_final')
            ->toArray();

        $porTipo = DocumentoDigitalizado::selectRaw('tipo_documental, COUNT(*) as total')
            ->groupBy('tipo_documental')
            ->orderByDesc('total')
            ->limit(5)
            ->pluck('total', 'tipo_documental')
            ->toArray();

        $ultimosDocumentos = DocumentoDigitalizado::latest()
            ->limit(5)
            ->get(['id', 'titulo', 'tipo_documental', 'status', 'created_at']);

        $tamanhoTotal = DocumentoDigitalizado::sum('tamanho_arquivo');

        return Inertia::render('dashboard', [
            'stats' => [
                'total' => $totalDocumentos,
                'por_status' => $porStatus,
                'por_destinacao' => $porDestinacao,
                'por_tipo' => $porTipo,
                'tamanho_total' => $tamanhoTotal,
            ],
            'ultimos_documentos' => $ultimosDocumentos,
        ]);
    })->name('dashboard');

    // ==========================================
    // DOCUMENTOS DIGITALIZADOS
    // ==========================================

    // Listagem de documentos
    Route::get('/documentos', function (Request $request) {
        $query = DocumentoDigitalizado::query();

        // Filtro: busca por texto (título, assunto, operador)
        if ($request->filled('busca')) {
            $busca = $request->input('busca');
            $query->where(function ($q) use ($busca) {
                $q->where('titulo', 'like', "%{$busca}%")
                    ->orWhere('assunto', 'like', "%{$busca}%")
                    ->orWhere('operador_responsavel_nome', 'like', "%{$busca}%");
            });
        }

        // Filtro: status
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        // Filtro: tipo documental
        if ($request->filled('tipo_documental')) {
            $query->where('tipo_documental', $request->input('tipo_documental'));
        }

        // Filtro: destinação final
        if ($request->filled('destinacao_final')) {
            $query->where('destinacao_final', $request->input('destinacao_final'));
        }

        // Filtro: data inicial
        if ($request->filled('data_inicio')) {
            $query->whereDate('created_at', '>=', $request->input('data_inicio'));
        }

        // Filtro: data final
        if ($request->filled('data_fim')) {
            $query->whereDate('created_at', '<=', $request->input('data_fim'));
        }

        // Ordenação pelo cabeçalho da tabela (lista fechada de colunas).
        $colunasOrdenaveis = ['titulo', 'tipo_documental', 'data_hora_digitalizacao', 'tamanho_arquivo', 'status', 'created_at'];
        $ordenar = in_array($request->input('ordenar'), $colunasOrdenaveis, true)
            ? $request->input('ordenar')
            : 'created_at';
        $ordem = $request->input('ordem', 'desc') === 'asc' ? 'asc' : 'desc';
        $query->orderBy($ordenar, $ordem)->orderBy('id', $ordem);

        // Paginação (mantém os filtros na URL)
        $porPagina = in_array((int) $request->input('por_pagina'), [10, 15, 25, 50], true)
            ? (int) $request->input('por_pagina')
            : 15;
        $documentos = $query->paginate($porPagina)->withQueryString();

        // Totais do acervo inteiro (pílulas e cards), independentes da página.
        $totaisPorStatus = DocumentoDigitalizado::query()
            ->selectRaw('status, COUNT(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        // Lista de tipos documentais únicos (para o select)
        $tiposDocumentais = DocumentoDigitalizado::distinct()
            ->pluck('tipo_documental')
            ->filter()
            ->sort()
            ->values();

        return Inertia::render('Documentos/Index', [
            'documentos' => $documentos,
            'tiposDocumentais' => $tiposDocumentais,
            'totais' => [
                'geral' => $totaisPorStatus->sum(),
                'por_status' => $totaisPorStatus,
                'guarda_permanente' => DocumentoDigitalizado::where('destinacao_final', 'GUARDA_PERMANENTE')->count(),
            ],
            'filtros' => $request->only([
                'busca',
                'status',
                'tipo_documental',
                'destinacao_final',
                'data_inicio',
                'data_fim',
                'ordenar',
                'ordem',
                'por_pagina',
            ]),
        ]);
    })->name('documentos.index')->middleware('permission:documentos.visualizar');

    // Autocomplete da busca de documentos e da busca global (Ctrl+K).
    Route::get('/documentos/sugestoes', function (Request $request) {
        $termo = trim((string) $request->input('q'));

        if (mb_strlen($termo) < 2) {
            return response()->json([]);
        }

        return response()->json(
            DocumentoDigitalizado::query()
                ->where(fn ($q) => $q
                    ->where('titulo', 'like', "%{$termo}%")
                    ->orWhere('assunto', 'like', "%{$termo}%")
                    ->orWhere('tipo_documental', 'like', "%{$termo}%"))
                ->orderByRaw('CASE WHEN titulo LIKE ? THEN 0 ELSE 1 END', ["{$termo}%"])
                ->orderByDesc('created_at')
                ->limit(8)
                ->get(['id', 'titulo', 'tipo_documental', 'status'])
        );
    })->name('documentos.sugestoes')->middleware(['permission:documentos.visualizar', 'throttle:60,1']);

    Route::get('/documentos/upload', function () {
        $ttds = TabelaTemporalidade::orderBy('tipo_documental')->get([
            'id',
            'tipo_documental',
            'prazo_guarda_corrente',
            'prazo_guarda_intermediaria',
            'destinacao_final',
        ]);

        return Inertia::render('Documentos/Upload', [
            'ttds' => $ttds,
        ]);
    })->name('documentos.upload')->middleware('permission:documentos.criar');

    Route::post('/documentos', function (Request $request) {
        try {
            $validated = $request->validate([
                'arquivo' => 'required|file|mimes:pdf|max:51200',
                'titulo' => 'required|string|max:255',
                'assunto' => 'nullable|string',
                'data_emissao_original_papel' => 'nullable|date',
                'localizacao_fisica_original' => 'nullable|string|max:255',
                'tipo_documental' => 'required|string|max:100',
                'operador_responsavel_cpf' => ['required', 'string', 'max:14', new ValidCpf],
                'operador_responsavel_nome' => 'required|string|max:255',
                'equipamento_scanner' => 'nullable|string|max:100',
                'resolucao_dpi' => 'nullable|integer|min:300|max:1200',
                'destinacao_final' => 'required|in:GUARDA_PERMANENTE,GUARDA_TEMPORARIA',
            ]);

            $arquivo = $request->file('arquivo');
            $validacaoPdf = app(PdfValidationService::class)->analisar($arquivo->getRealPath());
            $hash = hash_file('sha256', $arquivo->getRealPath());
            $nomeArquivo = $hash.'.pdf';

            $caminhoSalvo = $arquivo->storeAs(
                'documentos/'.date('Y/m/d'),
                $nomeArquivo,
                DocumentoDigitalizado::DISCO
            );

            $cpfFormatado = preg_replace(
                '/(\d{3})(\d{3})(\d{3})(\d{2})/',
                '$1.$2.$3-$4',
                preg_replace('/[^0-9]/', '', $validated['operador_responsavel_cpf'])
            );

            $documento = DocumentoDigitalizado::create([
                'titulo' => $validated['titulo'],
                'assunto' => $validated['assunto'] ?? null,
                'data_emissao_original_papel' => $validated['data_emissao_original_papel'] ?? null,
                'localizacao_fisica_original' => $validated['localizacao_fisica_original'] ?? null,
                'tipo_documental' => $validated['tipo_documental'],
                'suporte_original' => 'PAPEL',
                'caminho_arquivo' => $caminhoSalvo,
                'hash_sha256' => $hash,
                'tamanho_arquivo' => $arquivo->getSize(),
                'formato_arquivo' => $validacaoPdf['formato'],
                'resolucao_dpi' => $validated['resolucao_dpi'] ?? 300,
                'data_hora_digitalizacao' => now(),
                'operador_responsavel_cpf' => $cpfFormatado,
                'operador_responsavel_nome' => $validated['operador_responsavel_nome'],
                'equipamento_scanner' => $validated['equipamento_scanner'] ?? null,
                'destinacao_final' => $validated['destinacao_final'],
                'status' => 'DIGITALIZADO',
                'tenant_id' => 'default',
            ]);

            TrilhaAuditoria::create([
                'documento_digitalizado_id' => $documento->id,
                'usuario_id' => Auth::id(),
                'acao' => 'CRIOU',
                'detalhes' => [
                    'titulo' => $documento->titulo,
                    'hash' => $hash,
                    'pdfa' => $validacaoPdf['pdfa'],
                    'formato' => $validacaoPdf['formato'],
                ],
                'ip_origem' => $request->ip(),
                'user_agent' => $request->userAgent(),
            ]);

            // ⚠️ Retornar JSON se for requisição AJAX/Axios
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Documento digitalizado com sucesso!',
                    'documento' => $documento,
                    'aviso' => $validacaoPdf['pdfa']
                        ? null
                        : 'O arquivo não foi identificado como PDF/A. O formato foi registrado como PDF.',
                ], 201);
            }

            return redirect()->route('documentos.index')
                ->with('toast', [
                    'type' => $validacaoPdf['pdfa'] ? 'success' : 'warning',
                    'message' => $validacaoPdf['pdfa']
                        ? 'Documento digitalizado com sucesso!'
                        : 'Documento salvo, mas não foi identificado como PDF/A. O formato foi registrado como PDF.',
                ]);

        } catch (ValidationException $e) {
            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'success' => false,
                    'errors' => $e->errors(),
                ], 422);
            }
            throw $e;
        }
    })->name('documentos.store')->middleware('permission:documentos.criar');

    // ==========================================
    // VISUALIZAR DOCUMENTO
    // ==========================================
    Route::get('/documentos/{id}', function ($id) {
        $documento = DocumentoDigitalizado::with(['tabelaTemporalidade', 'assinaturaRecente'])->findOrFail($id);

        // Registrar visualização na auditoria
        TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => Auth::id(),
            'acao' => 'VISUALIZOU',
            'ip_origem' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);

        return Inertia::render('Documentos/Show', [
            'documento' => $documento,
            'assinatura' => $documento->assinaturaRecente,
        ]);
    })->name('documentos.show')->middleware('permission:documentos.visualizar');

    // ==========================================
    // DOWNLOAD DO ARQUIVO
    // ==========================================
    Route::get('/documentos/{id}/download', function (int $id) {
        $documento = DocumentoDigitalizado::findOrFail($id);

        if (! $documento->arquivoExiste()) {
            abort(404, 'Arquivo não encontrado');
        }

        // Registrar download na auditoria
        TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => Auth::id(),
            'acao' => 'BAIXOU',
            'ip_origem' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);

        // Nome amigável para o download
        $nomeArquivo = Str::slug($documento->titulo).'.pdf';

        // Força o download (stream do disco privado: local ou S3)
        return DocumentoDigitalizado::disco()->download($documento->caminho_arquivo, $nomeArquivo);
    })->name('documentos.download')->middleware('permission:documentos.baixar');

    Route::get('/documentos/{id}/visualizar', function (int $id) {
        $documento = DocumentoDigitalizado::findOrFail($id);

        if (! $documento->arquivoExiste()) {
            abort(404, 'Arquivo não encontrado');
        }

        TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => Auth::id(),
            'acao' => 'VISUALIZOU',
            'ip_origem' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);

        $nomeArquivo = Str::slug($documento->titulo).'.pdf';

        return DocumentoDigitalizado::disco()->response(
            $documento->caminho_arquivo,
            $nomeArquivo,
            ['Content-Type' => 'application/pdf'],
            'inline'
        );
    })->name('documentos.visualizar')->middleware('permission:documentos.visualizar');

    // ==========================================
    // VERIFICAR INTEGRIDADE
    // ==========================================
    Route::get('/documentos/{id}/verificar', function (int $id) {
        $documento = DocumentoDigitalizado::findOrFail($id);

        $hashAtual = $documento->hashDoArquivo();

        if ($hashAtual === null) {
            return response()->json([
                'integro' => false,
                'mensagem' => 'Arquivo não encontrado no storage',
            ], 404);
        }
        $integro = $hashAtual === $documento->hash_sha256;

        // Registrar verificação na auditoria
        TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => Auth::id(),
            'acao' => 'VERIFICOU',
            'detalhes' => [
                'hash_original' => $documento->hash_sha256,
                'hash_atual' => $hashAtual,
                'integro' => $integro,
            ],
            'ip_origem' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);

        return Inertia::render('Documentos/Verificar', [
            'documento' => $documento,
            'integro' => $integro,
            'hash_atual' => $hashAtual,
        ]);
    })->name('documentos.verificar')->middleware('permission:documentos.visualizar');

    // ==========================================
    // PUBLICAÇÃO NO PORTAL LAI
    // ==========================================
    Route::patch('/documentos/{id}/publicacao', function (Request $request, $id) {
        $documento = DocumentoDigitalizado::findOrFail($id);
        $publicar = $request->boolean('publico');

        // Trava de destinação: GUARDA_PERMANENTE (destinação) ou ASSINADO (status)
        if ($publicar && ! $documento->podeSerPublico()) {
            return redirect()
                ->route('documentos.show', $documento->id)
                ->with('toast', [
                    'type' => 'error',
                    'message' => 'Só é possível publicar documentos com destinação GUARDA_PERMANENTE ou status ASSINADO.',
                ]);
        }

        // O model limpa/seta publicado_em automaticamente (invariante).
        $documento->publico = $publicar;
        $documento->save();

        return redirect()
            ->route('documentos.show', $documento->id)
            ->with('toast', [
                'type' => 'success',
                'message' => $publicar
                    ? 'Documento publicado no Portal LAI.'
                    : 'Documento removido do Portal LAI.',
            ]);
    })->name('documentos.publicacao')->middleware('permission:lai.publicar');

    // ==========================================
    // ASSINATURA DIGITAL
    // ==========================================
    Route::post('/documentos/{id}/assinar', [AssinaturaController::class, 'assinar'])
        ->name('documentos.assinar')
        ->middleware('permission:documentos.assinar');
    Route::post('/documentos/{id}/assinatura/revogar', [AssinaturaController::class, 'revogar'])
        ->name('documentos.assinatura.revogar')
        ->middleware('permission:documentos.assinar');
    Route::post('/documentos/{id}/assinatura/verificar', [AssinaturaController::class, 'verificar'])
        ->name('documentos.assinatura.verificar')
        ->middleware('permission:documentos.assinar');

    // ==========================================
    // TABELA DE TEMPORALIDADE DOCUMENTAL (TTD)
    // ==========================================
    Route::resource('ttd', TabelaTemporalidadeController::class)
        ->except(['show'])
        ->middleware('permission:ttd.gerenciar');

    // ==========================================
    // ELIMINAÇÃO DO PAPEL ORIGINAL (interno)
    // ==========================================
    Route::middleware('permission:eliminacao.gerenciar')->group(function () {
        Route::get('/eliminacao', [EliminacaoController::class, 'index'])->name('eliminacao.index');
        Route::get('/eliminacao/create', [EliminacaoController::class, 'create'])->name('eliminacao.create');
        Route::post('/eliminacao', [EliminacaoController::class, 'store'])->name('eliminacao.store');
        Route::get('/eliminacao/{edital}', [EliminacaoController::class, 'show'])->name('eliminacao.show');
        Route::post('/eliminacao/{edital}/publicar', [EliminacaoController::class, 'publicar'])->name('eliminacao.publicar');
        Route::post('/eliminacao/{edital}/ata', [EliminacaoController::class, 'registrarAta'])->name('eliminacao.ata');
        Route::post('/eliminacao/{edital}/destruicao', [EliminacaoController::class, 'registrarDestruicao'])->name('eliminacao.destruicao');
        Route::post('/eliminacao/impugnacoes/{impugnacao}/julgar', [EliminacaoController::class, 'julgar'])->name('eliminacao.julgar');
    });

    // ==========================================
    // e-SIC (gestão interna)
    // ==========================================
    Route::middleware('permission:esic.gerenciar')->group(function () {
        Route::get('/esic/admin', [EsicAdminController::class, 'index'])->name('esic.admin.index');
        Route::get('/esic/admin/{pedido}', [EsicAdminController::class, 'show'])->name('esic.admin.show');
        Route::patch('/esic/admin/{pedido}/classificar', [EsicAdminController::class, 'classificar'])->name('esic.admin.classificar');
        Route::post('/esic/admin/{pedido}/prorrogar', [EsicAdminController::class, 'prorrogar'])->name('esic.admin.prorrogar');
        Route::post('/esic/admin/{pedido}/responder', [EsicAdminController::class, 'responder'])->name('esic.admin.responder');
        Route::post('/esic/admin/{pedido}/negar', [EsicAdminController::class, 'negar'])->name('esic.admin.negar');
    });

    // ==========================================
    // AUDITORIA
    // ==========================================
    Route::get('/auditoria', [AuditoriaController::class, 'index'])
        ->name('auditoria.index')
        ->middleware('permission:auditoria.visualizar');

    // ==========================================
    // USUÁRIOS E PERFIS DE ACESSO
    // ==========================================
    Route::get('/usuarios', [UsuarioController::class, 'index'])
        ->name('usuarios.index')
        ->middleware('permission:usuarios.gerenciar');

    Route::patch('/usuarios/{user}/perfil', [UsuarioController::class, 'atualizarPerfil'])
        ->name('usuarios.perfil')
        ->middleware('permission:usuarios.gerenciar');
});

// Rotas de configurações (settings)
require __DIR__.'/settings.php';
