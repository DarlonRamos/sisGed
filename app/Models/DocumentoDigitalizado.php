<?php

namespace App\Models;

use Illuminate\Contracts\Filesystem\Filesystem;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Support\Facades\Storage;

class DocumentoDigitalizado extends Model
{
    use HasFactory;

    protected $table = 'documento_digitalizados';

    /**
     * Disco privado onde ficam os PDFs digitalizados (config/filesystems.php).
     */
    public const DISCO = 'digitalized_documents';

    protected $fillable = [
        'titulo',
        'assunto',
        'data_emissao_original_papel',
        'localizacao_fisica_original',
        'tipo_documental',
        'tabela_temporalidade_id', // ← ADICIONADO
        'suporte_original',
        'caminho_arquivo',
        'hash_sha256',
        'tamanho_arquivo',
        'formato_arquivo',
        'resolucao_dpi',
        'data_hora_digitalizacao',
        'operador_responsavel_cpf',
        'operador_responsavel_nome',
        'equipamento_scanner',
        'destinacao_final', // GUARDA_PERMANENTE ou GUARDA_TEMPORARIA
        'status', // PENDENTE, DIGITALIZADO, ASSINADO, ELIMINADO
        'publico', // Portal LAI: exposto publicamente?
        'publicado_em', // Data/hora da publicação (null = não publicado)
        'tenant_id', // Para multi-tenant
    ];

    protected $casts = [
        'data_emissao_original_papel' => 'date',
        'data_hora_digitalizacao' => 'datetime',
        'tamanho_arquivo' => 'integer',
        'resolucao_dpi' => 'integer',
        'publico' => 'boolean',
        'publicado_em' => 'datetime',
    ];

    /**
     * Garante tenant_id preenchido (NULL é proibido a partir da migration LAI).
     */
    protected static function booted(): void
    {
        static::creating(function (DocumentoDigitalizado $documento) {
            $documento->tenant_id ??= 'default';
        });

        // Invariante de publicação: vale para qualquer caminho de escrita
        // (web, API, scripts), garantindo que nunca exista janela de exposição.
        static::saving(function (DocumentoDigitalizado $documento) {
            if (! $documento->publico) {
                $documento->publicado_em = null;

                return;
            }

            if (! $documento->podeSerPublico()) {
                $documento->publico = false;
                $documento->publicado_em = null;

                return;
            }

            $documento->publicado_em ??= now();
        });
    }

    /**
     * Regra de publicação do Portal LAI:
     * somente GUARDA_PERMANENTE (destinação) ou ASSINADO (status).
     */
    public static function disco(): Filesystem
    {
        return Storage::disk(self::DISCO);
    }

    public function arquivoExiste(): bool
    {
        return filled($this->caminho_arquivo)
            && self::disco()->exists($this->caminho_arquivo);
    }

    /**
     * SHA-256 do arquivo no storage, calculado em stream (funciona em
     * disco local e S3 sem carregar o PDF inteiro em memória).
     * Retorna null se o arquivo não existir.
     */
    public function hashDoArquivo(): ?string
    {
        if (! $this->arquivoExiste()) {
            return null;
        }

        $stream = self::disco()->readStream($this->caminho_arquivo);

        try {
            $contexto = hash_init('sha256');
            hash_update_stream($contexto, $stream);

            return hash_final($contexto);
        } finally {
            if (is_resource($stream)) {
                fclose($stream);
            }
        }
    }

    public function podeSerPublico(): bool
    {
        return $this->destinacao_final === 'GUARDA_PERMANENTE'
            || $this->status === 'ASSINADO';
    }

    /**
     * Relacionamento: Um documento tem um metadado.
     */
    public function metadado(): HasOne
    {
        return $this->hasOne(MetadadoDigitalizacao::class);
    }

    /**
     * Relacionamento: Um documento tem várias trilhas de auditoria.
     */
    public function auditorias(): HasMany
    {
        return $this->hasMany(TrilhaAuditoria::class);
    }

    /**
     * Assinaturas digitais registradas para o documento.
     */
    public function assinaturas(): HasMany
    {
        return $this->hasMany(AssinaturaDocumento::class);
    }

    /**
     * Assinatura ativa mais recente (se houver).
     */
    public function assinaturaAtiva(): HasOne
    {
        return $this->hasOne(AssinaturaDocumento::class)
            ->where('status', AssinaturaDocumento::STATUS_ASSINADA)
            ->latestOfMany();
    }

    /**
     * Assinatura mais recente, independente do status (para exibir histórico).
     */
    public function assinaturaRecente(): HasOne
    {
        return $this->hasOne(AssinaturaDocumento::class)->latestOfMany();
    }

    /**
     * Relacionamento: Um documento pertence a uma TTD.
     */
    public function tabelaTemporalidade(): BelongsTo
    {
        return $this->belongsTo(TabelaTemporalidade::class, 'tabela_temporalidade_id');
    }
}
