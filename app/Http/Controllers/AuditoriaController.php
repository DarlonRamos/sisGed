<?php

namespace App\Http\Controllers;

use App\Models\TrilhaAuditoria;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AuditoriaController extends Controller
{
    /**
     * Lista a trilha de auditoria com filtros e paginação.
     */
    public function index(Request $request)
    {
        $query = TrilhaAuditoria::query()
            ->with([
                'documento:id,titulo',
                'usuario:id,name,email',
            ]);

        // Busca livre: título do documento, nome/e-mail do usuário ou IP
        if ($request->filled('busca')) {
            $busca = $request->input('busca');

            $query->where(function ($q) use ($busca) {
                $q->where('ip_origem', 'like', "%{$busca}%")
                    ->orWhereHas('documento', function ($d) use ($busca) {
                        $d->where('titulo', 'like', "%{$busca}%");
                    })
                    ->orWhereHas('usuario', function ($u) use ($busca) {
                        $u->where('name', 'like', "%{$busca}%")
                            ->orWhere('email', 'like', "%{$busca}%");
                    });
            });
        }

        // Filtro por ação (CRIOU, VISUALIZOU, BAIXOU, VERIFICOU...)
        if ($request->filled('acao')) {
            $query->where('acao', $request->input('acao'));
        }

        // Filtro por usuário
        if ($request->filled('usuario_id')) {
            $query->where('usuario_id', $request->input('usuario_id'));
        }

        // Filtro por período
        if ($request->filled('data_inicio')) {
            $query->whereDate('created_at', '>=', $request->input('data_inicio'));
        }

        if ($request->filled('data_fim')) {
            $query->whereDate('created_at', '<=', $request->input('data_fim'));
        }

        // Ordenação (padrão: mais recentes primeiro)
        $ordem = $request->input('ordem', 'desc') === 'asc' ? 'asc' : 'desc';

        $registros = $query
            ->orderBy('created_at', $ordem)
            ->orderBy('id', $ordem)
            ->paginate(20)
            ->withQueryString();

        // Totais por ação (para os cards de estatística)
        $acoes = TrilhaAuditoria::query()
            ->selectRaw('acao, COUNT(*) as total')
            ->groupBy('acao')
            ->pluck('total', 'acao');

        return Inertia::render('Auditoria/Index', [
            'registros' => $registros,
            'acoes' => $acoes,
            'usuarios' => User::orderBy('name')->get(['id', 'name']),
            'totalGeral' => TrilhaAuditoria::count(),
            'filtros' => $request->only([
                'busca',
                'acao',
                'usuario_id',
                'data_inicio',
                'data_fim',
                'ordem',
            ]),
        ]);
    }
}
