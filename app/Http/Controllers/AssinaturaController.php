<?php

namespace App\Http\Controllers;

use App\Models\AssinaturaDocumento;
use App\Models\DocumentoDigitalizado;
use App\Models\TrilhaAuditoria;
use App\Services\AssinaturaService;
use Illuminate\Http\Request;
use RuntimeException;

class AssinaturaController extends Controller
{
    /**
     * Registra uma assinatura no documento.
     * Hoje só a simulada é permitida; ICP_BRASIL retorna aviso de certificado ausente.
     */
    public function assinar(Request $request, int $id, AssinaturaService $service)
    {
        $request->validate([
            'tipo' => 'sometimes|in:SIMULADA,ICP_BRASIL',
        ]);

        $documento = DocumentoDigitalizado::findOrFail($id);
        $tipo = $request->input('tipo', AssinaturaDocumento::TIPO_SIMULADA);

        try {
            $assinatura = $tipo === AssinaturaDocumento::TIPO_ICP_BRASIL
                ? $service->assinarComCertificado($documento, $request->user())
                : $service->assinarSimulada($documento, $request->user());
        } catch (RuntimeException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
        }

        $this->registrarAuditoria($documento, 'ASSINOU', $request, [
            'assinatura_id' => $assinatura->id,
            'tipo' => $assinatura->tipo,
            'status' => $assinatura->status,
            'hash_documento' => $assinatura->hash_documento,
        ]);

        return back()->with('toast', [
            'type' => $assinatura->ehSimulada() ? 'warning' : 'success',
            'message' => $assinatura->ehSimulada()
                ? 'Assinatura simulada registrada (sem validade jurídica). O status do documento não foi alterado.'
                : 'Documento assinado digitalmente (ICP-Brasil).',
        ]);
    }

    /**
     * Revoga a assinatura ativa do documento.
     */
    public function revogar(Request $request, int $id, AssinaturaService $service)
    {
        $documento = DocumentoDigitalizado::with('assinaturaAtiva')->findOrFail($id);
        $assinatura = $documento->assinaturaAtiva;

        if (! $assinatura) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Este documento não possui assinatura ativa.',
            ]);
        }

        try {
            $service->revogar($assinatura);
        } catch (RuntimeException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
        }

        $this->registrarAuditoria($documento, 'REVOGOU', $request, [
            'assinatura_id' => $assinatura->id,
            'tipo' => $assinatura->tipo,
            'hash_documento' => $assinatura->hash_documento,
        ]);

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Assinatura revogada.',
        ]);
    }

    /**
     * Confere se o arquivo atual ainda corresponde ao hash assinado.
     */
    public function verificar(Request $request, int $id, AssinaturaService $service)
    {
        $documento = DocumentoDigitalizado::with('assinaturaAtiva')->findOrFail($id);
        $assinatura = $documento->assinaturaAtiva;

        if (! $assinatura) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Este documento não possui assinatura ativa para conferir.',
            ]);
        }

        try {
            $resultado = $service->conferir($assinatura);
        } catch (RuntimeException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $e->getMessage(),
            ]);
        }

        $this->registrarAuditoria($documento, 'VERIFICOU', $request, [
            'assinatura_id' => $assinatura->id,
            'tipo' => $assinatura->tipo,
            'hash_assinado' => $resultado['hash_assinado'],
            'hash_atual' => $resultado['hash_atual'],
            'confere' => $resultado['confere'],
        ]);

        return back()->with('toast', [
            'type' => $resultado['confere'] ? 'success' : 'error',
            'message' => $resultado['confere']
                ? 'Assinatura íntegra: o arquivo confere com o hash assinado.'
                : 'ALERTA: o arquivo foi alterado depois da assinatura.',
        ]);
    }

    /**
     * @param  array<string, mixed>  $detalhes
     */
    private function registrarAuditoria(DocumentoDigitalizado $documento, string $acao, Request $request, array $detalhes = []): void
    {
        TrilhaAuditoria::create([
            'documento_digitalizado_id' => $documento->id,
            'usuario_id' => $request->user()?->id,
            'acao' => $acao,
            'origem' => 'APP',
            'detalhes' => $detalhes ?: null,
            'ip_origem' => $request->ip(),
            'user_agent' => substr((string) $request->userAgent(), 0, 255),
        ]);
    }
}
