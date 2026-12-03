<?php

namespace App\Http\Controllers;

use App\Models\User;
use Database\Seeders\RolesAndPermissionsSeeder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class UsuarioController extends Controller
{
    /**
     * Lista os usuários e permite ao perfil administrativo trocar o perfil.
     */
    public function index(): Response
    {
        $usuarios = User::query()
            ->with('roles:id,name')
            ->orderBy('name')
            ->get(['id', 'name', 'email', 'created_at'])
            ->map(fn (User $usuario) => [
                'id' => $usuario->id,
                'name' => $usuario->name,
                'email' => $usuario->email,
                'criado_em' => $usuario->created_at?->format('d/m/Y'),
                'perfil' => $usuario->roles->first()?->name,
            ]);

        return Inertia::render('Usuarios/Index', [
            'usuarios' => $usuarios,
            'perfis' => array_keys(RolesAndPermissionsSeeder::PERFIS),
        ]);
    }

    /**
     * Atualiza o perfil de um usuário (um perfil por usuário).
     */
    public function atualizarPerfil(Request $request, User $user): RedirectResponse
    {
        $validated = $request->validate([
            'perfil' => ['required', 'string', Rule::in(array_keys(RolesAndPermissionsSeeder::PERFIS))],
        ]);

        if ($request->user()?->is($user)) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Você não pode alterar o seu próprio perfil. Peça a outro administrador.',
            ]);
        }

        $user->syncRoles([$validated['perfil']]);

        return back()->with('toast', [
            'type' => 'success',
            'message' => "Perfil de {$user->name} alterado para {$validated['perfil']}.",
        ]);
    }
}
