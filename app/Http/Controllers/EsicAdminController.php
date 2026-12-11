<?php

namespace App\Http\Controllers;

use App\Models\PedidoInformacao;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class EsicAdminController extends Controller
{
    public function index(Request $request): Response
    {
        $query = PedidoInformacao::query()->latest('id');

        if ($request->filled('busca')) {
            $busca = $request->input('busca');
            $query->where(function ($q) use ($busca) {
                $q->where('protocolo', 'like', "%{$busca}%")
                    ->orWhere('nome_solicitante', 'like', "%{$busca}%")
                    ->orWhere('email', 'like', "%{$busca}%")
                    ->orWhere('assunto', 'like', "%{$busca}%");
            });
        }

        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        if ($request->input('situacao') === 'vencidos') {
            $this->somenteVencidos($query);
        }

        $pedidos = $query->paginate(15)->withQueryString()->through(
            fn (PedidoInformacao $pedido) => [
                'id' => $pedido->id,
                'protocolo' => $pedido->protocolo,
                'nome_solicitante' => $pedido->nome_solicitante,
                'email' => $pedido->email,
                'assunto' => $pedido->assunto,
                'status' => $pedido->status,
                'sigilo' => $pedido->sigilo,
                'contem_dados_pessoais' => $pedido->contem_dados_pessoais,
                'data_pedido' => $pedido->data_pedido?->format('d/m/Y'),
                'prazo_vigente' => $pedido->prazoVigente()?->format('d/m/Y'),
                'esta_vencido' => $pedido->estaVencido(),
            ]
        );

        return Inertia::render('Esic/Admin/Index', [
            'pedidos' => $pedidos,
            'totais' => [
                'geral' => PedidoInformacao::count(),
                'por_status' => PedidoInformacao::query()
                    ->selectRaw('status, COUNT(*) as total')
                    ->groupBy('status')
                    ->pluck('total', 'status'),
                'vencidos' => $this->somenteVencidos(PedidoInformacao::query())->count(),
            ],
            'filtros' => $request->only(['busca', 'status', 'situacao']),
            'status_disponiveis' => [
                PedidoInformacao::STATUS_RECEBIDO,
                PedidoInformacao::STATUS_EM_ANALISE,
                PedidoInformacao::STATUS_RESPONDIDO,
                PedidoInformacao::STATUS_NEGADO,
                PedidoInformacao::STATUS_CANCELADO,
            ],
        ]);
    }

    public function show(PedidoInformacao $pedido): Response
    {
        $pedido->load([
            'eventos.usuario:id,name',
            'respondidoPor:id,name',
        ]);

        return Inertia::render('Esic/Admin/Show', [
            'pedido' => [
                'id' => $pedido->id,
                'protocolo' => $pedido->protocolo,
                'nome_solicitante' => $pedido->nome_solicitante,
                'email' => $pedido->email,
                'cpf' => $pedido->cpf,
                'telefone' => $pedido->telefone,
                'tipo_pessoa' => $pedido->tipo_pessoa,
                'assunto' => $pedido->assunto,
                'descricao' => $pedido->descricao,
                'data_pedido' => $pedido->data_pedido?->format('d/m/Y H:i'),
                'prazo_resposta' => $pedido->prazo_resposta?->format('d/m/Y'),
                'prorrogado' => $pedido->prorrogado,
                'prazo_prorrogado' => $pedido->prazo_prorrogado?->format('d/m/Y'),
                'justificativa_prorrogacao' => $pedido->justificativa_prorrogacao,
                'prazo_vigente' => $pedido->prazoVigente()?->format('d/m/Y'),
                'esta_vencido' => $pedido->estaVencido(),
                'status' => $pedido->status,
                'sigilo' => $pedido->sigilo,
                'contem_dados_pessoais' => $pedido->contem_dados_pessoais,
                'resposta' => $pedido->resposta,
                'motivo_negativa' => $pedido->motivo_negativa,
                'respondido_em' => $pedido->respondido_em?->format('d/m/Y H:i'),
                'respondido_por' => $pedido->respondidoPor?->name,
                'eventos' => $pedido->eventos->map(fn ($evento) => [
                    'id' => $evento->id,
                    'tipo' => $evento->tipo,
                    'descricao' => $evento->descricao,
                    'usuario' => $evento->usuario?->name,
                    'quando' => $evento->created_at?->format('d/m/Y H:i'),
                ]),
            ],
            'pode_responder' => ! in_array($pedido->status, [
                PedidoInformacao::STATUS_RESPONDIDO,
                PedidoInformacao::STATUS_NEGADO,
                PedidoInformacao::STATUS_CANCELADO,
            ], true),
        ]);
    }

    public function classificar(Request $request, PedidoInformacao $pedido): RedirectResponse
    {
        $validated = $request->validate([
            'sigilo' => ['required', 'in:PUBLICO,RESTRITO'],
            'contem_dados_pessoais' => ['required', 'boolean'],
        ]);

        $pedido->update($validated);

        $pedido->registrarEvento(
            'CLASSIFICADO',
            'Sigilo: '.$validated['sigilo'].'. Dados pessoais: '.($validated['contem_dados_pessoais'] ? 'sim' : 'não').'.',
            (int) $request->user()->id
        );

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Classificação de sigilo/LGPD atualizada.',
        ]);
    }

    public function prorrogar(Request $request, PedidoInformacao $pedido): RedirectResponse
    {
        if (! in_array($pedido->status, [
            PedidoInformacao::STATUS_RECEBIDO,
            PedidoInformacao::STATUS_EM_ANALISE,
        ], true)) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Este pedido não pode mais ser prorrogado.',
            ]);
        }

        if ($pedido->prorrogado) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Este pedido já foi prorrogado uma vez.',
            ]);
        }

        $validated = $request->validate([
            'justificativa' => ['required', 'string', 'max:2000'],
        ]);

        $pedido->update([
            'prorrogado' => true,
            'prazo_prorrogado' => $pedido->prazo_resposta->copy()->addDays(10),
            'justificativa_prorrogacao' => $validated['justificativa'],
            'status' => PedidoInformacao::STATUS_EM_ANALISE,
        ]);

        $pedido->registrarEvento(
            'PRORROGADO',
            'Prazo prorrogado por 10 dias. Justificativa: '.$validated['justificativa'],
            (int) $request->user()->id
        );

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Prazo prorrogado por 10 dias.',
        ]);
    }

    public function responder(Request $request, PedidoInformacao $pedido): RedirectResponse
    {
        if (in_array($pedido->status, [
            PedidoInformacao::STATUS_RESPONDIDO,
            PedidoInformacao::STATUS_NEGADO,
            PedidoInformacao::STATUS_CANCELADO,
        ], true)) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Este pedido já foi encerrado.',
            ]);
        }

        $validated = $request->validate([
            'resposta' => ['required', 'string', 'max:20000'],
        ]);

        $pedido->update([
            'status' => PedidoInformacao::STATUS_RESPONDIDO,
            'resposta' => $validated['resposta'],
            'respondido_em' => now(),
            'respondido_por_id' => $request->user()->id,
        ]);

        $pedido->registrarEvento(
            'RESPONDIDO',
            'Pedido respondido ao solicitante.',
            (int) $request->user()->id
        );

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Resposta registrada.',
        ]);
    }

    public function negar(Request $request, PedidoInformacao $pedido): RedirectResponse
    {
        if (in_array($pedido->status, [
            PedidoInformacao::STATUS_RESPONDIDO,
            PedidoInformacao::STATUS_NEGADO,
            PedidoInformacao::STATUS_CANCELADO,
        ], true)) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Este pedido já foi encerrado.',
            ]);
        }

        $validated = $request->validate([
            'motivo_negativa' => ['required', 'string', 'max:5000'],
        ]);

        $pedido->update([
            'status' => PedidoInformacao::STATUS_NEGADO,
            'motivo_negativa' => $validated['motivo_negativa'],
            'respondido_em' => now(),
            'respondido_por_id' => $request->user()->id,
        ]);

        $pedido->registrarEvento(
            'NEGADO',
            'Acesso negado. Motivo: '.$validated['motivo_negativa'],
            (int) $request->user()->id
        );

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Negativa registrada.',
        ]);
    }

    /**
     * Pedidos em aberto cujo prazo (prorrogado ou original) já passou.
     *
     * @param  Builder<PedidoInformacao>  $query
     * @return Builder<PedidoInformacao>
     */
    private function somenteVencidos($query)
    {
        return $query->where(function ($q) {
            $q->whereDate('prazo_prorrogado', '<', today())
                ->orWhere(function ($q2) {
                    $q2->whereNull('prazo_prorrogado')
                        ->whereDate('prazo_resposta', '<', today());
                });
        })->whereNotIn('status', [
            PedidoInformacao::STATUS_RESPONDIDO,
            PedidoInformacao::STATUS_NEGADO,
            PedidoInformacao::STATUS_CANCELADO,
        ]);
    }
}
