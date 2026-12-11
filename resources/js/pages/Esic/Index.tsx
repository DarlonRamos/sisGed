import { Head, Link, useForm } from '@inertiajs/react';
import {
    Building2,
    Clock,
    Lock,
    MessageSquareText,
    Search,
    Send,
    ShieldCheck,
    User,
    UserRound,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { toast } from 'sonner';
import {
    Field,
    FieldGrid,
    FormSection,
    MaskedInput,
} from '@/components/sis/form';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import LaiLayout from '@/layouts/lai-layout';
import { cpfValido, emailValido } from '@/lib/masks';
import { cn } from '@/lib/utils';

type Dados = {
    nome_solicitante: string;
    email: string;
    cpf: string;
    telefone: string;
    tipo_pessoa: 'FISICA' | 'JURIDICA';
    assunto: string;
    descricao: string;
};

const LIMITE_DESCRICAO = 5000;

function validar(d: Dados): Partial<Record<keyof Dados, string>> {
    const erros: Partial<Record<keyof Dados, string>> = {};

    if (!d.nome_solicitante.trim())
        erros.nome_solicitante = 'Informe seu nome.';
    if (!d.email.trim())
        erros.email = 'Informe um e-mail para receber a resposta.';
    else if (!emailValido(d.email)) erros.email = 'E-mail inválido.';
    if (d.cpf && !cpfValido(d.cpf))
        erros.cpf = 'CPF inválido. Confira os dígitos.';
    if (!d.assunto.trim()) erros.assunto = 'Informe o assunto.';
    if (!d.descricao.trim())
        erros.descricao = 'Descreva a informação desejada.';

    return erros;
}

const PRAZOS = [
    {
        icone: Clock,
        titulo: '20 dias',
        texto: 'prazo de resposta, prorrogável por mais 10',
    },
    {
        icone: Lock,
        titulo: 'Sigilo LGPD',
        texto: 'seus dados pessoais não são publicados',
    },
    {
        icone: Search,
        titulo: 'Protocolo',
        texto: 'acompanhe o andamento com e-mail e número',
    },
];

export default function Index() {
    const { data, setData, post, processing, errors, clearErrors } =
        useForm<Dados>({
            nome_solicitante: '',
            email: '',
            cpf: '',
            telefone: '',
            tipo_pessoa: 'FISICA',
            assunto: '',
            descricao: '',
        });
    const [tocados, setTocados] = useState<Set<keyof Dados>>(new Set());
    const [tentou, setTentou] = useState(false);

    const locais = validar(data);
    const erro = (campo: keyof Dados) =>
        errors[campo] ??
        (tentou || tocados.has(campo) ? locais[campo] : undefined);
    const tocar = (campo: keyof Dados) => () =>
        setTocados((t) => new Set(t).add(campo));
    const alterar = (
        campo: Exclude<keyof Dados, 'tipo_pessoa'>,
        valor: string,
    ) => {
        setData((atual) => ({ ...atual, [campo]: valor }));
        clearErrors(campo);
    };

    const enviar = (e: FormEvent) => {
        e.preventDefault();
        setTentou(true);

        if (Object.keys(locais).length > 0) {
            toast.error('Revise os campos destacados.');
            document
                .querySelector('[aria-invalid="true"]')
                ?.scrollIntoView({ behavior: 'smooth', block: 'center' });

            return;
        }

        post('/esic', {
            preserveScroll: true,
            onError: () =>
                toast.error(
                    'Não foi possível registrar o pedido. Revise os campos.',
                ),
        });
    };

    const identificacaoOk =
        !locais.nome_solicitante && !locais.email && !locais.cpf;
    const pedidoOk = !locais.assunto && !locais.descricao;

    return (
        <LaiLayout>
            <Head title="e-SIC: pedido de acesso à informação" />

            <section className="border-b bg-gradient-to-b from-indigo-500/[0.06] to-transparent">
                <div className="animate-in-up mx-auto max-w-4xl px-4 py-10 sm:py-14">
                    <span className="bg-primary/10 text-primary inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold">
                        <MessageSquareText className="size-3.5" aria-hidden />
                        Serviço de Informação ao Cidadão
                    </span>
                    <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
                        Faça um pedido de acesso à informação
                    </h1>
                    <p className="text-muted-foreground mt-3 max-w-2xl text-pretty">
                        Com base na Lei de Acesso à Informação (Lei nº
                        12.527/2011), qualquer pessoa pode solicitar informações
                        públicas, sem precisar justificar o motivo.
                    </p>
                    <ul className="mt-6 grid gap-3 sm:grid-cols-3">
                        {PRAZOS.map((p) => (
                            <li
                                key={p.titulo}
                                className="bg-card/70 flex items-start gap-3 rounded-xl border p-3 backdrop-blur"
                            >
                                <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
                                    <p.icone className="size-4" aria-hidden />
                                </span>
                                <span className="text-sm">
                                    <span className="block font-semibold">
                                        {p.titulo}
                                    </span>
                                    <span className="text-muted-foreground text-xs">
                                        {p.texto}
                                    </span>
                                </span>
                            </li>
                        ))}
                    </ul>
                </div>
            </section>

            <form
                onSubmit={enviar}
                noValidate
                className="mx-auto max-w-4xl space-y-5 px-4 py-8"
            >
                <FormSection
                    step={1}
                    icon={UserRound}
                    title="Quem está pedindo"
                    description="Usamos estes dados apenas para responder ao pedido."
                    complete={identificacaoOk}
                    errorCount={
                        (
                            [
                                'nome_solicitante',
                                'email',
                                'cpf',
                                'telefone',
                            ] as const
                        ).filter((c) => erro(c)).length
                    }
                >
                    <div className="space-y-5">
                        <fieldset>
                            <legend className="mb-2 text-sm font-medium">
                                Tipo de pessoa
                            </legend>
                            <div
                                className="grid grid-cols-2 gap-2 sm:max-w-sm"
                                role="radiogroup"
                            >
                                {(
                                    [
                                        {
                                            valor: 'FISICA',
                                            rotulo: 'Pessoa física',
                                            icone: User,
                                        },
                                        {
                                            valor: 'JURIDICA',
                                            rotulo: 'Pessoa jurídica',
                                            icone: Building2,
                                        },
                                    ] as const
                                ).map((op) => (
                                    <label
                                        key={op.valor}
                                        className="cursor-pointer"
                                    >
                                        <input
                                            type="radio"
                                            name="tipo_pessoa"
                                            className="peer sr-only"
                                            checked={
                                                data.tipo_pessoa === op.valor
                                            }
                                            onChange={() => {
                                                // CPF só se aplica a pessoa física.
                                                setData((atual) => ({
                                                    ...atual,
                                                    tipo_pessoa: op.valor,
                                                    cpf:
                                                        op.valor === 'JURIDICA'
                                                            ? ''
                                                            : atual.cpf,
                                                }));
                                                clearErrors('cpf');
                                            }}
                                        />
                                        <span className="peer-checked:border-primary peer-checked:bg-primary/5 peer-checked:text-primary peer-focus-visible:ring-ring/40 hover:bg-accent flex items-center justify-center gap-2 rounded-lg border-2 px-3 py-2.5 text-sm font-medium transition-all peer-focus-visible:ring-[3px]">
                                            <op.icone
                                                className="size-4"
                                                aria-hidden
                                            />
                                            {op.rotulo}
                                        </span>
                                    </label>
                                ))}
                            </div>
                        </fieldset>

                        <FieldGrid>
                            <Field
                                label={
                                    data.tipo_pessoa === 'JURIDICA'
                                        ? 'Nome / razão social'
                                        : 'Nome completo'
                                }
                                required
                                error={erro('nome_solicitante')}
                            >
                                <Input
                                    autoComplete={
                                        data.tipo_pessoa === 'JURIDICA'
                                            ? 'organization'
                                            : 'name'
                                    }
                                    maxLength={255}
                                    value={data.nome_solicitante}
                                    onChange={(e) =>
                                        alterar(
                                            'nome_solicitante',
                                            e.target.value,
                                        )
                                    }
                                    onBlur={tocar('nome_solicitante')}
                                />
                            </Field>
                            <Field
                                label="E-mail"
                                required
                                error={erro('email')}
                                success={
                                    !locais.email && tocados.has('email')
                                        ? 'A resposta será enviada para este e-mail'
                                        : undefined
                                }
                            >
                                <Input
                                    type="email"
                                    autoComplete="email"
                                    maxLength={255}
                                    value={data.email}
                                    onChange={(e) =>
                                        alterar('email', e.target.value)
                                    }
                                    onBlur={tocar('email')}
                                />
                            </Field>
                            {data.tipo_pessoa === 'FISICA' && (
                                <Field
                                    label="CPF"
                                    hint="Opcional."
                                    error={erro('cpf')}
                                    success={
                                        data.cpf && cpfValido(data.cpf)
                                            ? 'CPF válido'
                                            : undefined
                                    }
                                >
                                    <MaskedInput
                                        mask="cpf"
                                        placeholder="000.000.000-00"
                                        value={data.cpf}
                                        onValueChange={(v) => alterar('cpf', v)}
                                        onBlur={tocar('cpf')}
                                    />
                                </Field>
                            )}
                            <Field
                                label="Telefone"
                                hint="Opcional."
                                error={erro('telefone')}
                            >
                                <MaskedInput
                                    mask="telefone"
                                    autoComplete="tel"
                                    placeholder="(00) 00000-0000"
                                    value={data.telefone}
                                    onValueChange={(v) =>
                                        alterar('telefone', v)
                                    }
                                />
                            </Field>
                        </FieldGrid>
                    </div>
                </FormSection>

                <FormSection
                    step={2}
                    icon={MessageSquareText}
                    title="O que você quer saber"
                    description="Seja claro e específico: isso agiliza a resposta."
                    complete={pedidoOk}
                    errorCount={
                        (['assunto', 'descricao'] as const).filter((c) =>
                            erro(c),
                        ).length
                    }
                >
                    <div className="space-y-5">
                        <Field label="Assunto" required error={erro('assunto')}>
                            <Input
                                maxLength={255}
                                placeholder="Ex.: Contratos de limpeza urbana em 2024"
                                value={data.assunto}
                                onChange={(e) =>
                                    alterar('assunto', e.target.value)
                                }
                                onBlur={tocar('assunto')}
                            />
                        </Field>
                        <Field
                            label="Descrição do pedido"
                            required
                            error={erro('descricao')}
                            aside={
                                <span
                                    className={cn(
                                        'text-xs tabular-nums',
                                        data.descricao.length >
                                            LIMITE_DESCRICAO * 0.9
                                            ? 'text-amber-600'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    {data.descricao.length}/{LIMITE_DESCRICAO}
                                </span>
                            }
                        >
                            <Textarea
                                rows={7}
                                maxLength={LIMITE_DESCRICAO}
                                value={data.descricao}
                                onChange={(e) =>
                                    alterar('descricao', e.target.value)
                                }
                                onBlur={tocar('descricao')}
                                placeholder="Descreva com clareza a informação desejada, o período e, se souber, o órgão responsável."
                            />
                        </Field>
                    </div>
                </FormSection>

                <div className="bg-card flex flex-col gap-4 rounded-2xl border p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-muted-foreground flex items-start gap-2 text-xs sm:max-w-md">
                        <ShieldCheck
                            className="text-primary mt-0.5 size-4 shrink-0"
                            aria-hidden
                        />
                        Pedidos com dados pessoais ou informações restritas são
                        tratados com sigilo, conforme a LGPD.
                    </p>
                    <div className="flex flex-col-reverse gap-2 sm:flex-row">
                        <Button variant="ghost" asChild>
                            <Link href="/esic/acompanhar">
                                <Search />
                                Acompanhar pedido
                            </Link>
                        </Button>
                        <Button
                            type="submit"
                            size="lg"
                            loading={processing}
                            loadingText="Enviando…"
                        >
                            <Send />
                            Registrar pedido
                        </Button>
                    </div>
                </div>
            </form>
        </LaiLayout>
    );
}
