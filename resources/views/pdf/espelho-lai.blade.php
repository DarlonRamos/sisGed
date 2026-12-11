<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="utf-8">
    <title>Espelho de Metadados — {{ $documento->titulo }}</title>
    <style>
        @page { margin: 28px 34px 40px 34px; }
        * { box-sizing: border-box; }
        body {
            font-family: "DejaVu Sans", sans-serif;
            font-size: 9.5px;
            color: #1f2937;
            margin: 0;
        }
        .header {
            border-bottom: 3px solid #1d4ed8;
            padding-bottom: 10px;
            margin-bottom: 14px;
        }
        .header table { width: 100%; border-collapse: collapse; }
        .header td { vertical-align: middle; }
        .brand { font-size: 16px; font-weight: bold; color: #1d4ed8; }
        .brand small { display: block; font-size: 8px; font-weight: normal; color: #6b7280; letter-spacing: .5px; }
        .doc-type { text-align: right; font-size: 9px; color: #6b7280; }
        h1 { font-size: 13px; margin: 0 0 2px 0; color: #111827; }
        .subtitle { font-size: 9px; color: #6b7280; margin-bottom: 12px; }
        h2 {
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: .6px;
            color: #1d4ed8;
            border-bottom: 1px solid #dbeafe;
            padding-bottom: 3px;
            margin: 14px 0 6px 0;
        }
        table.dados { width: 100%; border-collapse: collapse; }
        table.dados td {
            padding: 3.5px 6px;
            border-bottom: 1px solid #e5e7eb;
            vertical-align: top;
        }
        table.dados td.label { width: 30%; color: #6b7280; font-size: 8.5px; }
        table.dados td.value { width: 70%; font-weight: bold; word-wrap: break-word; }
        .hash-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 4px;
            padding: 8px;
            margin-top: 4px;
        }
        .hash {
            font-family: "DejaVu Sans Mono", monospace;
            font-size: 8.5px;
            letter-spacing: .2px;
            word-wrap: break-word;
            color: #0f172a;
        }
        .verificacao { width: 100%; border-collapse: collapse; margin-top: 6px; }
        .verificacao td { vertical-align: top; }
        .verificacao .qr { width: 130px; text-align: center; }
        .verificacao .qr img { width: 118px; height: 118px; }
        .verificacao .texto { padding-left: 12px; font-size: 9px; }
        .url {
            font-family: "DejaVu Sans Mono", monospace;
            font-size: 7.6px;
            color: #1d4ed8;
            word-wrap: break-word;
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 4px;
            padding: 5px;
            margin: 4px 0 8px 0;
        }
        .aviso {
            font-size: 8px;
            color: #92400e;
            background: #fffbeb;
            border: 1px solid #fde68a;
            border-radius: 4px;
            padding: 7px 8px;
            margin-top: 12px;
        }
        .footer {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            border-top: 1px solid #e5e7eb;
            padding-top: 5px;
            font-size: 7.5px;
            color: #9ca3af;
        }
        .footer table { width: 100%; border-collapse: collapse; }
        .footer td.right { text-align: right; }
    </style>
</head>
<body>

@php
    $d = $metadados['documento'];
    $fmtData = fn ($v) => $v ? \Carbon\Carbon::parse($v)->format('d/m/Y') : '—';
    $fmtDataHora = fn ($v) => $v ? \Carbon\Carbon::parse($v)->format('d/m/Y H:i:s') : '—';
    $fmtTamanho = function ($bytes) {
        if (! $bytes) return '—';
        if ($bytes < 1024) return $bytes . ' B';
        if ($bytes < 1048576) return number_format($bytes / 1024, 2, ',', '.') . ' KB';
        return number_format($bytes / 1048576, 2, ',', '.') . ' MB';
    };
@endphp

<div class="header">
    <table>
        <tr>
            <td>
                <div class="brand">
                    SisGed
                    <small>PORTAL DA TRANSPARÊNCIA — LAI</small>
                </div>
            </td>
            <td class="doc-type">
                Espelho de Metadados<br>
                Cópia Autenticada
            </td>
        </tr>
    </table>
</div>

<h1>{{ $documento->titulo }}</h1>
<div class="subtitle">
    Documento nº {{ $documento->id }} · {{ $documento->tipo_documental }}
    @if ($documento->assunto)
        · {{ $documento->assunto }}
    @endif
</div>

<h2>Identificação do documento</h2>
<table class="dados">
    <tr>
        <td class="label">Título</td>
        <td class="value">{{ $d['titulo'] }}</td>
    </tr>
    <tr>
        <td class="label">Assunto</td>
        <td class="value">{{ $d['assunto'] ?: 'Não informado' }}</td>
    </tr>
    <tr>
        <td class="label">Tipo documental</td>
        <td class="value">{{ $d['tipo_documental'] }}</td>
    </tr>
    <tr>
        <td class="label">Data do documento original</td>
        <td class="value">{{ $fmtData($d['data_emissao_original_papel']) }}</td>
    </tr>
    <tr>
        <td class="label">Localização física do original</td>
        <td class="value">{{ $d['localizacao_fisica_original'] ?: 'Não informada' }}</td>
    </tr>
    <tr>
        <td class="label">Suporte original</td>
        <td class="value">{{ $d['suporte_original'] }}</td>
    </tr>
    <tr>
        <td class="label">Destinação final</td>
        <td class="value">{{ str_replace('_', ' ', $d['destinacao_final']) }}</td>
    </tr>
    <tr>
        <td class="label">Status</td>
        <td class="value">{{ $d['status'] }}</td>
    </tr>
</table>

<h2>Dados da digitalização</h2>
<table class="dados">
    <tr>
        <td class="label">Data e hora da digitalização</td>
        <td class="value">{{ $fmtDataHora($d['data_hora_digitalizacao']) }}</td>
    </tr>
    <tr>
        <td class="label">Operador responsável</td>
        <td class="value">{{ $d['operador_responsavel_nome'] }}</td>
    </tr>
    <tr>
        <td class="label">CPF do operador</td>
        <td class="value">{{ $d['operador_responsavel_cpf'] }}</td>
    </tr>
    <tr>
        <td class="label">Equipamento (scanner)</td>
        <td class="value">{{ $d['equipamento_scanner'] ?: 'Não informado' }}</td>
    </tr>
    <tr>
        <td class="label">Resolução</td>
        <td class="value">{{ $d['resolucao_dpi'] }} DPI</td>
    </tr>
    <tr>
        <td class="label">Formato do arquivo</td>
        <td class="value">{{ $d['formato_arquivo'] }}</td>
    </tr>
    <tr>
        <td class="label">Tamanho do arquivo</td>
        <td class="value">{{ $fmtTamanho($d['tamanho_arquivo']) }} ({{ $d['tamanho_arquivo'] }} bytes)</td>
    </tr>
    <tr>
        <td class="label">Publicado no Portal em</td>
        <td class="value">{{ $fmtDataHora($d['publicado_em']) }}</td>
    </tr>
</table>

<h2>Integridade — hash SHA-256</h2>
<div class="hash-box">
    <div class="hash">{{ $d['hash_sha256'] }}</div>
</div>

@php($assinatura = $metadados['assinatura'] ?? null)
<h2>Assinatura digital</h2>
@if ($assinatura)
    <table class="dados">
        <tr>
            <td class="label">Tipo</td>
            <td class="value">
                {{ $assinatura['tipo'] === 'ICP_BRASIL' ? 'ICP-Brasil (certificado digital)' : 'SIMULADA — sem validade jurídica' }}
            </td>
        </tr>
        <tr>
            <td class="label">Titular</td>
            <td class="value">{{ $assinatura['titular'] ?: 'Não informado' }}</td>
        </tr>
        <tr>
            <td class="label">Emissor do certificado</td>
            <td class="value">{{ $assinatura['emissor'] ?: 'Não informado' }}</td>
        </tr>
        <tr>
            <td class="label">Data da assinatura</td>
            <td class="value">{{ $fmtDataHora($assinatura['assinado_em']) }}</td>
        </tr>
        <tr>
            <td class="label">Hash assinado (SHA-256)</td>
            <td class="value" style="font-family:'DejaVu Sans Mono',monospace;font-size:8px;word-break:break-all;">{{ $assinatura['hash_documento'] }}</td>
        </tr>
    </table>
    @if (! $assinatura['validade_juridica'])
        <div style="margin-top:6px;padding:6px 8px;border:1px solid #f59e0b;background:#fffbeb;color:#92400e;">
            <strong>Atenção:</strong> esta é uma assinatura simulada, registrada apenas para
            demonstração. Ela NÃO possui validade jurídica e não substitui a assinatura ICP-Brasil.
        </div>
    @endif
@else
    <p>Documento sem assinatura digital registrada.</p>
@endif

<h2>Verificação de autenticidade</h2>
<table class="verificacao">
    <tr>
        <td class="qr">
            <img src="{{ $qrDataUri }}" width="118" height="118" alt="QR Code de verificação">
        </td>
        <td class="texto">
            <strong>Confira se o PDF que você recebeu é o original.</strong><br>
            Acesse o endereço abaixo (ou escaneie o QR Code), envie o arquivo
            <strong>documento.pdf</strong> e confirme se o hash calculado é idêntico ao
            registrado neste espelho.
            <div class="url">{{ $metadados['verificacao']['url'] }}</div>
            <div>Hash SHA-256 do arquivo original:</div>
            <div class="hash" style="margin-top:3px;">{{ $d['hash_sha256'] }}</div>
        </td>
    </tr>
</table>

<div class="aviso">
    <strong>Autenticidade.</strong> Este espelho acompanha a cópia autenticada do documento
    digitalizado e reproduz os metadados exigidos pelo Decreto nº 10.278/2020. O arquivo
    <strong>metadados.json</strong> contém os mesmos dados em formato legível por máquina.
    A integridade do PDF é garantida pelo hash SHA-256 acima.
</div>

<div class="footer">
    <table>
        <tr>
            <td>Gerado em {{ $fmtDataHora($metadados['gerado_em']) }} · {{ $metadados['base_legal'] }}</td>
            <td class="right">SisGed · Portal LAI</td>
        </tr>
    </table>
</div>

</body>
</html>
