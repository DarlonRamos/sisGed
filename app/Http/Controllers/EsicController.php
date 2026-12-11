<?php

namespace App\Http\Controllers;

use App\Models\PedidoInformacao;
use App\Rules\ValidCpf;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;

class EsicController extends Controller
{
    private const PRAZO_LAI_DIAS = 20;

    public function index(): Response
    {
        return Inertia::render('Esic/Index');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nome_solicitante' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255'],
            'cpf' => ['nullable', 'string', 'max:14', new ValidCpf()],
            'telefone' => ['nullable', 'string', 'max:30'],
            'tipo_pessoa' => ['required', 'in:FISICA,JURIDICA'],
            'assunto' => ['required', 'string', 'max:255'],
            'descricao' => ['required', 'string', 'max:5000'],
        ]);

        $pedido = DB::transaction(function () use ($validated) {
            $protocolo = $this->gerarProtocolo();

            $pedido = PedidoInformacao::create([
                'protocolo' => $protocolo,
                'nome_solicitante' => $validated['nome_solicitante'],
                'email' => Str::lower($validated['email']),
                'cpf' => $validated['cpf'] ?? null,
                'telefone' => $validated['telefone'] ?? null,
                'tipo_pessoa' => $validated['tipo_pessoa'],
                'assunto' => $validated['assunto'],
                'descricao' => $validated['descricao'],
                'data_pedido' => now(),
                'prazo_resposta' => today()->addDays(self::PRAZO_LAI_DIAS),
                'status' => PedidoInformacao::STATUS_RECEBIDO,
                'sigilo' => PedidoInformacao::SIGILO_PUBLICO,
            ]);

            $pedido->registrarEvento(
                'CRIADO',
                'Pedido recebido pelo e-SIC. Prazo de resposta: 20 dias.'
            );

            return $pedido;
        });

        return redirect()
            ->route('esic.protocolo', $pedido->protocolo)
            ->with('toast', [
                'type' => 'success',
                'message' => 'Pedido registrado com sucesso.',
            ]);
    }

    public function protocolo(string $protocolo): Response
    {
        $pedido = PedidoInformacao::query()
            ->where('protocolo', $protocolo)
            ->firstOrFail();

        return Inertia::render('Esic/Protocolo', [
            'protocolo' => $pedido->protocolo,
            'prazo_resposta' => $pedido->prazo_resposta?->format('d/m/Y'),
            'data_pedido' => $pedido->data_pedido?->format('d/m/Y H:i'),
        ]);
    }

    public function paginaAcompanhar(): Response
    {
        return Inertia::render('Esic/Acompanhar', [
            'pedido' => null,
        ]);
    }

    public function acompanhar(Request $request): Response
    {
        $validated = $request->validate([
            'protocolo' => ['required', 'string', 'max:30'],
            'email' => ['required', 'email', 'max:255'],
        ], [
            'protocolo.required' => 'Informe o protocolo.',
            'email.required' => 'Informe o e-mail usado no pedido.',
        ]);

        $pedido = PedidoInformacao::query()
            ->with(['eventos.usuario:id,name'])
            ->where('protocolo', $validated['protocolo'])
            ->where('email', Str::lower($validated['email']))
            ->first();

        if (! $pedido) {
            return back()
                ->withInput($request->only('protocolo'))
                ->withErrors(['protocolo' => 'Nenhum pedido encontrado para este protocolo e e-mail.']);
        }

        return Inertia::render('Esic/Acompanhar', [
            'pedido' => [
                'protocolo' => $pedido->protocolo,
                'assunto' => $pedido->assunto,
                'descricao' => $pedido->descricao,
                'status' => $pedido->status,
                'sigilo' => $pedido->sigilo,
                'contem_dados_pessoais' => $pedido->contem_dados_pessoais,
                'data_pedido' => $pedido->data_pedido?->format('d/m/Y H:i'),
                'prazo_resposta' => $pedido->prazo_resposta?->format('d/m/Y'),
                'prorrogado' => $pedido->prorrogado,
                'prazo_prorrogado' => $pedido->prazo_prorrogado?->format('d/m/Y'),
                'prazo_vigente' => $pedido->prazoVigente()?->format('d/m/Y'),
                'esta_vencido' => $pedido->estaVencido(),
                'resposta' => $pedido->resposta,
                'motivo_negativa' => $pedido->motivo_negativa,
                'respondido_em' => $pedido->respondido_em?->format('d/m/Y H:i'),
                'eventos' => $pedido->eventos->map(fn ($evento) => [
                    'id' => $evento->id,
                    'tipo' => $evento->tipo,
                    'descricao' => $evento->descricao,
                    'usuario' => $evento->usuario?->name,
                    'quando' => $evento->created_at?->format('d/m/Y H:i'),
                ]),
            ],
        ]);
    }

    private function gerarProtocolo(): string
    {
        $ano = (int) now()->format('Y');
        $sequencia = PedidoInformacao::query()->whereYear('created_at', $ano)->count() + 1;

        do {
            $protocolo = sprintf('SIC-%d-%06d', $ano, $sequencia);
            $sequencia++;
        } while (PedidoInformacao::where('protocolo', $protocolo)->exists());

        return $protocolo;
    }
}
