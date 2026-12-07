<?php

namespace App\Http\Controllers;

use App\Models\DocumentoDigitalizado;
use App\Models\EditalEliminacao;
use App\Models\ImpugnacaoEliminacao;
use App\Services\EliminacaoDocumentalService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use RuntimeException;

class EliminacaoController extends Controller
{
    public function __construct(private readonly EliminacaoDocumentalService $service) {}

    /**
     * Lista pública dos editais já publicados (transparência ativa).
     */
    public function publicoIndex(): Response
    {
        $editais = EditalEliminacao::query()
            ->whereIn('status', [
                EditalEliminacao::STATUS_PUBLICADO,
                EditalEliminacao::STATUS_ATA_REGISTRADA,
                EditalEliminacao::STATUS_CONCLUIDO,
            ])
            ->withCount('documentos')
            ->latest('publicado_em')
            ->get()
            ->map(fn (EditalEliminacao $edital) => [
                'id' => $edital->id,
                'numero' => $edital->numero,
                'titulo' => $edital->titulo,
                'data_emissao' => $edital->data_emissao?->format('d/m/Y'),
                'data_limite_impugnacao' => $edital->data_limite_impugnacao?->format('d/m/Y'),
                'status' => $edital->status,
                'documentos_count' => $edital->documentos_count,
            ]);

        return Inertia::render('Eliminacao/EditaisPublicos', [
            'editais' => $editais,
        ]);
    }

    /**
     * Página pública de um edital, com formulário de impugnação.
     */
    public function publicoShow(EditalEliminacao $edital): Response
    {
        abort_unless(in_array($edital->status, [
            EditalEliminacao::STATUS_PUBLICADO,
            EditalEliminacao::STATUS_ATA_REGISTRADA,
            EditalEliminacao::STATUS_CONCLUIDO,
        ], true), 404);

        $edital->load('documentos');

        return Inertia::render('Eliminacao/Publico', [
            'edital' => [
                'id' => $edital->id,
                'numero' => $edital->numero,
                'titulo' => $edital->titulo,
                'descricao' => $edital->descricao,
                'data_emissao' => $edital->data_emissao?->format('d/m/Y'),
                'data_limite_impugnacao' => $edital->data_limite_impugnacao?->format('d/m/Y'),
                'status' => $edital->status,
            ],
            'documentos' => $edital->documentos->map(fn (DocumentoDigitalizado $documento) => [
                'id' => $documento->id,
                'titulo' => $documento->titulo,
                'tipo_documental' => $documento->tipo_documental,
            ]),
            'aberto_para_impugnacao' => $edital->status === EditalEliminacao::STATUS_PUBLICADO
                && today()->lte($edital->data_limite_impugnacao),
        ]);
    }

    public function index(): Response
    {
        $editais = EditalEliminacao::query()
            ->with('criadoPor:id,name')
            ->withCount('documentos')
            ->withCount(['impugnacoes as impugnacoes_pendentes_count' => fn ($query) => $query
                ->where('status', ImpugnacaoEliminacao::STATUS_PENDENTE)])
            ->latest('id')
            ->get()
            ->map(fn (EditalEliminacao $edital) => [
                'id' => $edital->id,
                'numero' => $edital->numero,
                'titulo' => $edital->titulo,
                'data_emissao' => $edital->data_emissao?->format('d/m/Y'),
                'data_limite_impugnacao' => $edital->data_limite_impugnacao?->format('d/m/Y'),
                'status' => $edital->status,
                'documentos_count' => $edital->documentos_count,
                'impugnacoes_pendentes_count' => $edital->impugnacoes_pendentes_count,
                'criado_por' => $edital->criadoPor?->name,
            ]);

        return Inertia::render('Eliminacao/Index', [
            'editais' => $editais,
            'elegiveis_count' => $this->service->documentosElegiveis()->count(),
        ]);
    }

    public function create(): Response
    {
        $documentos = $this->service->documentosElegiveis()
            ->map(fn (DocumentoDigitalizado $documento) => [
                'id' => $documento->id,
                'titulo' => $documento->titulo,
                'tipo_documental' => $documento->tipo_documental,
                'data_emissao_original_papel' => $documento->data_emissao_original_papel?->format('d/m/Y'),
                'data_limite_guarda' => $this->service->dataLimiteGuarda($documento)->format('d/m/Y'),
                'hash_sha256' => $documento->hash_sha256,
            ]);

        return Inertia::render('Eliminacao/Create', [
            'documentos' => $documentos,
            'prazo_padrao' => EliminacaoDocumentalService::PRAZO_IMPUGNACAO_PADRAO,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'documento_ids' => ['required', 'array', 'min:1'],
            'documento_ids.*' => ['integer', 'exists:documento_digitalizados,id'],
            'prazo_impugnacao_dias' => ['required', 'integer', 'min:30', 'max:60'],
            'descricao' => ['nullable', 'string', 'max:2000'],
        ], [
            'documento_ids.required' => 'Selecione pelo menos um documento.',
            'documento_ids.min' => 'Selecione pelo menos um documento.',
            'prazo_impugnacao_dias.min' => 'O prazo de impugnação deve ser de no mínimo 30 dias.',
        ]);

        try {
            $edital = $this->service->criarEdital(
                $validated['documento_ids'],
                $request->user()?->id,
                (int) $validated['prazo_impugnacao_dias'],
                $validated['descricao'] ?? null
            );
        } catch (RuntimeException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
        }

        return redirect()
            ->route('eliminacao.show', $edital)
            ->with('toast', [
                'type' => 'success',
                'message' => "Edital {$edital->numero} criado em rascunho.",
            ]);
    }

    public function show(EditalEliminacao $edital): Response
    {
        $edital->load([
            'criadoPor:id,name',
            'documentos' => fn ($query) => $query->with('tabelaTemporalidade'),
            'impugnacoes' => fn ($query) => $query
                ->with(['documento:id,titulo', 'respondidoPor:id,name'])
                ->latest('id'),
        ]);

        return Inertia::render('Eliminacao/Show', [
            'edital' => [
                'id' => $edital->id,
                'numero' => $edital->numero,
                'titulo' => $edital->titulo,
                'descricao' => $edital->descricao,
                'data_emissao' => $edital->data_emissao?->format('d/m/Y'),
                'data_limite_impugnacao' => $edital->data_limite_impugnacao?->format('d/m/Y'),
                'prazo_impugnacao_dias' => $edital->prazo_impugnacao_dias,
                'status' => $edital->status,
                'publicado_em' => $edital->publicado_em?->format('d/m/Y H:i'),
                'criado_por' => $edital->criadoPor?->name,
                'ata_conteudo' => $edital->ata_conteudo,
                'ata_registrada_em' => $edital->ata_registrada_em?->format('d/m/Y H:i'),
                'cpad_membros' => $edital->cpad_membros,
                'responsavel_ata_nome' => $edital->responsavel_ata_nome,
                'destruicao_realizada_em' => $edital->destruicao_realizada_em?->format('d/m/Y H:i'),
                'destruicao_metodo' => $edital->destruicao_metodo,
                'destruicao_responsavel' => $edital->destruicao_responsavel,
                'destruicao_observacoes' => $edital->destruicao_observacoes,
            ],
            'documentos' => $edital->documentos->map(fn (DocumentoDigitalizado $documento) => [
                'id' => $documento->id,
                'titulo' => $documento->titulo,
                'tipo_documental' => $documento->tipo_documental,
                'hash_sha256' => $documento->pivot->hash_sha256,
                'prazo_guarda_total_anos' => $documento->pivot->prazo_guarda_total_anos,
                'data_limite_guarda' => $documento->pivot->data_limite_guarda
                    ? \Illuminate\Support\Carbon::parse($documento->pivot->data_limite_guarda)->format('d/m/Y')
                    : null,
                'destruido' => (bool) $documento->pivot->destruido,
                'destruido_em' => $documento->pivot->destruido_em
                    ? \Illuminate\Support\Carbon::parse($documento->pivot->destruido_em)->format('d/m/Y H:i')
                    : null,
            ]),
            'impugnacoes' => $edital->impugnacoes->map(fn (ImpugnacaoEliminacao $impugnacao) => [
                'id' => $impugnacao->id,
                'nome' => $impugnacao->nome,
                'email' => $impugnacao->email,
                'cpf' => $impugnacao->cpf,
                'documento' => $impugnacao->documento?->titulo,
                'documento_id' => $impugnacao->documento_digitalizado_id,
                'justificativa' => $impugnacao->justificativa,
                'status' => $impugnacao->status,
                'resposta' => $impugnacao->resposta,
                'respondido_em' => $impugnacao->respondido_em?->format('d/m/Y H:i'),
                'respondido_por' => $impugnacao->respondidoPor?->name,
            ]),
            'pode_publicar' => $edital->podePublicar(),
            'pode_registrar_ata' => $edital->podeRegistrarAta(),
            'pode_registrar_destruicao' => $edital->podeRegistrarDestruicao(),
            'impugnacoes_pendentes' => $edital->impugnacoesPendentes(),
            'hoje' => today()->format('Y-m-d'),
        ]);
    }

    public function publicar(EditalEliminacao $edital): RedirectResponse
    {
        try {
            $this->service->publicar($edital);
        } catch (RuntimeException $e) {
            return back()->with('toast', ['type' => 'error', 'message' => $e->getMessage()]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Edital publicado. Inicia-se o prazo de impugnação.',
        ]);
    }

    public function impugnar(Request $request, EditalEliminacao $edital): RedirectResponse
    {
        $validated = $request->validate([
            'nome' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'cpf' => ['nullable', 'string', 'max:14'],
            'documento_digitalizado_id' => ['nullable', 'integer',
                Rule::exists('edital_eliminacao_documento', 'documento_digitalizado_id')
                    ->where('edital_eliminacao_id', $edital->id)],
            'justificativa' => ['required', 'string', 'max:5000'],
        ]);

        try {
            $this->service->registrarImpugnacao($edital, $validated);
        } catch (RuntimeException $e) {
            return back()->with('toast', ['type' => 'error', 'message' => $e->getMessage()]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Impugnação registrada. Aguarda julgamento da Comissão.',
        ]);
    }

    public function julgar(Request $request, ImpugnacaoEliminacao $impugnacao): RedirectResponse
    {
        $validated = $request->validate([
            'resultado' => ['required', Rule::in([
                ImpugnacaoEliminacao::STATUS_DEFERIDA,
                ImpugnacaoEliminacao::STATUS_INDEFERIDA,
            ])],
            'resposta' => ['required', 'string', 'max:5000'],
        ]);

        try {
            $this->service->julgarImpugnacao(
                $impugnacao,
                $validated['resultado'],
                $validated['resposta'],
                (int) $request->user()->id
            );
        } catch (RuntimeException $e) {
            return back()->with('toast', ['type' => 'error', 'message' => $e->getMessage()]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Impugnação julgada.',
        ]);
    }

    public function registrarAta(Request $request, EditalEliminacao $edital): RedirectResponse
    {
        $validated = $request->validate([
            'cpad_membros' => ['required', 'string', 'max:2000'],
            'responsavel_ata_nome' => ['required', 'string', 'max:255'],
            'ata_conteudo' => ['required', 'string', 'max:20000'],
        ]);

        try {
            $this->service->registrarAta($edital, $validated);
        } catch (RuntimeException $e) {
            return back()->with('toast', ['type' => 'error', 'message' => $e->getMessage()]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Ata da CPAD registrada.',
        ]);
    }

    public function registrarDestruicao(Request $request, EditalEliminacao $edital): RedirectResponse
    {
        $validated = $request->validate([
            'metodo' => ['required', 'string', 'max:255'],
            'responsavel' => ['required', 'string', 'max:255'],
            'observacoes' => ['nullable', 'string', 'max:2000'],
        ]);

        try {
            $this->service->registrarDestruicao($edital, $validated, (int) $request->user()->id);
        } catch (RuntimeException $e) {
            return back()->with('toast', ['type' => 'error', 'message' => $e->getMessage()]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Destruição física registrada. A cópia digital foi preservada.',
        ]);
    }
}
