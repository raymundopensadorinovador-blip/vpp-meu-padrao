"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/lib/supabase";

type Role = "paciente" | "terapeuta" | "ambos";

type PacienteDetalhe = {
  patient_id: string;
  patient_name: string;
  patient_email: string;
  linked_at: string;
  predominant_profile: string | null;
  attention_point: string | null;
  observation_focus: string | null;
  self_observation_question: string | null;
  test_created_at: string | null;
};

type SituacaoPaciente = {
  id: string;
  situation: string;
  expected: string;
  thought: string;
  action_taken: string;
  outcome: string;
  area: string;
  predominant_response: string;
  emotional_intensity: number;
  pattern_note: string | null;
  created_at: string;
};

type VersaoAnamnese = {
  id: string;
  anamnesis_id: string;
  patient_id: string;
  version_number: number;
  main_complaint: Record<string, unknown>;
  symptoms_and_risks: Record<string, unknown>;
  perceived_patterns: Record<string, unknown>;
  trusted_contact: Record<string, unknown>;
  final_notes: Record<string, unknown>;
  submitted_at: string;
  created_at: string;
};

type SonhoPaciente = {
  id: string;
  patient_id: string;
  dream_date: string;
  title: string;
  dream_report: string;
  main_emotions: string | null;
  recurring_people: string | null;
  recurring_places: string | null;
  symbols_or_images: string | null;
  waking_feeling: string | null;
  possible_context: string | null;
  created_at: string;
};

type RegistroEmocionalPaciente = {
  id: string;
  primary_emotion: string;
  secondary_emotions: string[] | null;
  body_signal: string | null;
  dominant_thought: string | null;
  action_impulse: string | null;
  context_trigger: string | null;
  intensity: number;
  duration: string | null;
  risk_level: "none" | "moderate" | "high" | string;
  risk_reason: string | null;
  created_at: string;
};

type ItemResumo = {
  nome: string;
  total: number;
};

type FonteComparativo = {
  nome: string;
  itens: ItemResumo[];
};

type Cruzamento = {
  nome: string;
  fontes: string[];
  total: number;
};

const emocoesBase = [
  "medo",
  "ansiedade",
  "angústia",
  "tristeza",
  "raiva",
  "frustração",
  "culpa",
  "vergonha",
  "solidão",
  "confusão",
  "desespero",
  "aflição",
  "insegurança",
  "rejeição",
  "abandono",
  "vazio",
  "alívio",
  "esperança",
  "alegria",
  "amor",
  "mágoa",
  "inveja",
  "nojo",
];

function normalizarTexto(valor: string) {
  return valor
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
}

function formatarData(data: string | null | undefined) {
  if (!data) return "Não informado";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(data));
}

function formatarDataHora(data: string | null | undefined) {
  if (!data) return "Não informado";

  return new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(data));
}

function texto(valor: unknown) {
  if (typeof valor !== "string") return "";
  return valor.trim();
}

function separarItensTexto(valor: string | null | undefined) {
  if (!valor) return [];

  return valor
    .split(/[,;\/\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function contarOcorrencias(lista: string[]) {
  const contagem = lista.reduce<Record<string, number>>((acc, item) => {
    const chave = String(item || "").trim();

    if (!chave) return acc;

    acc[chave] = (acc[chave] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(contagem)
    .map(([nome, total]) => ({ nome, total }))
    .sort((a, b) => b.total - a.total);
}

function extrairTextosObjeto(valor: unknown): string[] {
  if (!valor) return [];

  if (typeof valor === "string") {
    return valor.trim() ? [valor.trim()] : [];
  }

  if (Array.isArray(valor)) {
    return valor.flatMap((item) => extrairTextosObjeto(item));
  }

  if (typeof valor === "object") {
    return Object.values(valor as Record<string, unknown>).flatMap((item) =>
      extrairTextosObjeto(item)
    );
  }

  return [];
}

function encontrarEmocoesEmTexto(textos: string[]) {
  const textoCompleto = normalizarTexto(textos.join(" "));

  return emocoesBase.filter((emocao) =>
    textoCompleto.includes(normalizarTexto(emocao))
  );
}

function montarCruzamentos(fontes: FonteComparativo[]) {
  const mapa = new Map<string, { nome: string; fontes: Set<string>; total: number }>();

  fontes.forEach((fonte) => {
    fonte.itens.forEach((item) => {
      const chave = normalizarTexto(item.nome);

      const atual =
        mapa.get(chave) ||
        ({
          nome: item.nome,
          fontes: new Set<string>(),
          total: 0,
        } as { nome: string; fontes: Set<string>; total: number });

      atual.fontes.add(fonte.nome);
      atual.total += item.total;

      mapa.set(chave, atual);
    });
  });

  return Array.from(mapa.values())
    .map((item) => ({
      nome: item.nome,
      fontes: Array.from(item.fontes),
      total: item.total,
    }))
    .filter((item) => item.fontes.length >= 2)
    .sort((a, b) => b.fontes.length - a.fontes.length || b.total - a.total);
}

function riscoNome(riskLevel: string) {
  if (riskLevel === "high") return "Risco alto";
  if (riskLevel === "moderate") return "Atenção clínica";
  return "Sem risco indicado";
}

export default function ComparativoEmocionalPage() {
  const router = useRouter();
  const params = useParams();

  const pacienteId = String(params.id || "");

  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  const [paciente, setPaciente] = useState<PacienteDetalhe | null>(null);
  const [situacoes, setSituacoes] = useState<SituacaoPaciente[]>([]);
  const [ultimaAnamnese, setUltimaAnamnese] = useState<VersaoAnamnese | null>(
    null
  );
  const [sonhos, setSonhos] = useState<SonhoPaciente[]>([]);
  const [registrosEmocionais, setRegistrosEmocionais] = useState<
    RegistroEmocionalPaciente[]
  >([]);

  useEffect(() => {
    async function carregarDados() {
      const { data: usuarioAtual, error: erroUsuario } =
        await supabase.auth.getUser();

      if (erroUsuario || !usuarioAtual.user) {
        router.replace("/login");
        return;
      }

      const { data: perfil, error: erroPerfil } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", usuarioAtual.user.id)
        .maybeSingle();

      if (erroPerfil || !perfil) {
        await supabase.auth.signOut();
        router.replace("/login");
        return;
      }

      const role = String(perfil.role || "").trim() as Role;

      if (role !== "terapeuta" && role !== "ambos") {
        router.replace("/painel");
        return;
      }

      const { data: detalhe, error: erroDetalhe } = await supabase.rpc(
        "get_linked_patient_details",
        {
          p_patient_id: pacienteId,
        }
      );

      if (erroDetalhe) {
        setErro("Não foi possível confirmar o vínculo com este paciente.");
        setCarregando(false);
        return;
      }

      const pacienteEncontrado = Array.isArray(detalhe)
        ? detalhe[0]
        : detalhe;

      if (!pacienteEncontrado) {
        setErro("Paciente não encontrado ou não vinculado a este terapeuta.");
        setCarregando(false);
        return;
      }

      setPaciente(pacienteEncontrado as PacienteDetalhe);

      const { data: registrosSituacoes } = await supabase.rpc(
        "get_linked_patient_situations",
        {
          p_patient_id: pacienteId,
        }
      );

      setSituacoes((registrosSituacoes || []) as SituacaoPaciente[]);

      const { data: versoesAnamnese } = await supabase
        .from("patient_anamnesis_versions")
        .select(
          "id, anamnesis_id, patient_id, version_number, main_complaint, symptoms_and_risks, perceived_patterns, trusted_contact, final_notes, submitted_at, created_at"
        )
        .eq("patient_id", pacienteId)
        .order("version_number", { ascending: false })
        .limit(1);

      setUltimaAnamnese(((versoesAnamnese || [])[0] as VersaoAnamnese) || null);

      const { data: sonhosEncontrados } = await supabase
        .from("patient_dream_entries")
        .select(
          "id, patient_id, dream_date, title, dream_report, main_emotions, recurring_people, recurring_places, symbols_or_images, waking_feeling, possible_context, created_at"
        )
        .eq("patient_id", pacienteId)
        .order("dream_date", { ascending: false })
        .order("created_at", { ascending: false });

      setSonhos((sonhosEncontrados || []) as SonhoPaciente[]);

      const { data: registrosEmocionaisEncontrados } = await supabase
        .from("emotional_checkins")
        .select(
          "id, primary_emotion, secondary_emotions, body_signal, dominant_thought, action_impulse, context_trigger, intensity, duration, risk_level, risk_reason, created_at"
        )
        .eq("patient_id", pacienteId)
        .order("created_at", { ascending: false });

      setRegistrosEmocionais(
        (registrosEmocionaisEncontrados || []) as RegistroEmocionalPaciente[]
      );

      setCarregando(false);
    }

    carregarDados();
  }, [router, pacienteId]);

  const emocoesAnamnese = useMemo<ItemResumo[]>(() => {
    if (!ultimaAnamnese) return [];

    const textos = [
      ...extrairTextosObjeto(ultimaAnamnese.main_complaint),
      ...extrairTextosObjeto(ultimaAnamnese.symptoms_and_risks),
      ...extrairTextosObjeto(ultimaAnamnese.perceived_patterns),
      ...extrairTextosObjeto(ultimaAnamnese.final_notes),
    ];

    return contarOcorrencias(encontrarEmocoesEmTexto(textos));
  }, [ultimaAnamnese]);

  const emocoesSonhos = useMemo<ItemResumo[]>(() => {
    return contarOcorrencias(
      sonhos.flatMap((sonho) => separarItensTexto(sonho.main_emotions))
    ).slice(0, 8);
  }, [sonhos]);

  const emocoesSituacoes = useMemo<ItemResumo[]>(() => {
    const respostas = situacoes
      .map((situacao) => situacao.predominant_response)
      .filter(Boolean);

    const textos = situacoes.flatMap((situacao) => [
      situacao.situation,
      situacao.expected,
      situacao.thought,
      situacao.action_taken,
      situacao.outcome,
      situacao.pattern_note || "",
    ]);

    return contarOcorrencias([
      ...respostas,
      ...encontrarEmocoesEmTexto(textos),
    ]).slice(0, 8);
  }, [situacoes]);

  const emocoesLeituraAtual = useMemo<ItemResumo[]>(() => {
    return contarOcorrencias(
      registrosEmocionais.flatMap((registro) => [
        registro.primary_emotion,
        ...(registro.secondary_emotions || []),
      ])
    ).slice(0, 8);
  }, [registrosEmocionais]);

  const fontesComparativo = useMemo<FonteComparativo[]>(() => {
    return [
      { nome: "Anamnese", itens: emocoesAnamnese },
      { nome: "Sonhos", itens: emocoesSonhos },
      { nome: "Situações reais", itens: emocoesSituacoes },
      { nome: "Leituras emocionais", itens: emocoesLeituraAtual },
    ];
  }, [emocoesAnamnese, emocoesSonhos, emocoesSituacoes, emocoesLeituraAtual]);

  const cruzamentos = useMemo<Cruzamento[]>(() => {
    return montarCruzamentos(fontesComparativo);
  }, [fontesComparativo]);

  const intensidadeMediaSituacoes = useMemo(() => {
    if (situacoes.length === 0) return 0;

    return Math.round(
      situacoes.reduce(
        (soma, item) => soma + Number(item.emotional_intensity || 0),
        0
      ) / situacoes.length
    );
  }, [situacoes]);

  const intensidadeMediaLeituras = useMemo(() => {
    if (registrosEmocionais.length === 0) return 0;

    return Math.round(
      registrosEmocionais.reduce(
        (soma, item) => soma + Number(item.intensity || 0),
        0
      ) / registrosEmocionais.length
    );
  }, [registrosEmocionais]);

  const ultimaLeituraEmocional = useMemo(() => {
    return registrosEmocionais[0] || null;
  }, [registrosEmocionais]);

  const ultimoSonho = useMemo(() => {
    return sonhos[0] || null;
  }, [sonhos]);

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F3EC] px-4 text-[#2F2A24]">
        <div className="w-full max-w-md rounded-3xl border border-[#E5DDD2] bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-[#8A2E2B]">
            Comparativo emocional
          </p>

          <h1 className="mt-3 text-2xl font-semibold">
            Reunindo dados do paciente...
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#5F564C]">
            Estamos cruzando anamnese, sonhos, situações reais e leituras
            emocionais.
          </p>
        </div>
      </main>
    );
  }

  if (erro || !paciente) {
    return (
      <main className="min-h-screen bg-[#F7F3EC] px-4 py-6 text-[#2F2A24]">
        <section className="mx-auto flex min-h-[calc(100vh-48px)] w-full max-w-md flex-col justify-center">
          <div className="rounded-3xl border border-[#E5DDD2] bg-white p-6 text-center shadow-sm">
            <p className="text-sm font-medium text-[#8A2E2B]">
              Comparativo indisponível
            </p>

            <h1 className="mt-3 text-2xl font-semibold">
              Não foi possível abrir este documento
            </h1>

            <p className="mt-4 text-sm leading-6 text-[#5F564C]">
              {erro ||
                "O paciente pode não estar vinculado a este terapeuta ou o vínculo pode ter sido encerrado."}
            </p>

            <Link
              href="/clinico/painel"
              className="mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
            >
              Voltar ao painel clínico
            </Link>
          </div>
        </section>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F3EC] px-4 py-6 text-[#2F2A24] sm:px-6 lg:px-8">
      <style>{`
        @media print {
          .no-print {
            display: none !important;
          }

          body {
            background: white !important;
          }

          main {
            background: white !important;
            padding: 12px !important;
          }

          section {
            margin-bottom: 12px !important;
          }

          .print-card {
            box-shadow: none !important;
            border-color: #ddd !important;
            break-inside: avoid;
          }

          .print-header {
            padding: 14px !important;
            border-radius: 18px !important;
          }

          .print-header h1 {
            font-size: 20px !important;
            line-height: 1.25 !important;
          }

          .print-header p {
            font-size: 12px !important;
            line-height: 1.45 !important;
          }
        }
      `}</style>

      <section className="mx-auto w-full max-w-6xl">
        <header className="print-card print-header mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
            <div className="min-w-0">
              <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
                Documento clínico complementar
              </p>

              <h1 className="break-words text-2xl font-semibold tracking-tight text-[#2F2A24] sm:text-3xl [overflow-wrap:anywhere]">
                Comparativo emocional geral
              </h1>

              <p className="mt-2 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                Paciente: <span className="font-semibold">{paciente.patient_name}</span>{" "}
                • {paciente.patient_email}
              </p>

              <p className="mt-3 max-w-4xl text-sm leading-6 text-[#5F564C]">
                Este documento organiza dados registrados no VPP para apoiar a
                observação clínica. Ele não produz diagnóstico automático, não
                substitui avaliação profissional e deve ser lido como material
                de hipótese, comparação e acompanhamento.
              </p>
            </div>

            <div className="no-print flex w-full flex-col gap-3 sm:flex-row lg:w-auto">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 lg:w-auto"
              >
                Imprimir / salvar PDF
              </button>

              <Link
                href={`/clinico/pacientes/${paciente.patient_id}`}
                className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE] lg:w-auto"
              >
                Voltar ao paciente
              </Link>
            </div>
          </div>
        </header>

        <section className="print-card mb-6 rounded-3xl border border-[#D8C7B1] bg-[#FFF8EE] p-5 shadow-sm sm:p-7">
          <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
            Síntese do cruzamento
          </p>

          <h2 className="text-xl font-semibold text-[#2F2A24]">
            Emoções e pensamentos que aparecem em mais de uma área
          </h2>

          <p className="mt-3 text-sm leading-6 text-[#5F564C]">
            Abaixo aparecem os termos emocionais ou respostas que surgiram em
            duas ou mais fontes. Isso não significa causa nem diagnóstico; indica
            pontos que podem merecer investigação clínica.
          </p>

          {cruzamentos.length === 0 ? (
            <div className="mt-5 rounded-2xl border border-dashed border-[#D8C7B1] bg-white p-5">
              <p className="text-sm font-medium text-[#2F2A24]">
                Ainda não há cruzamentos suficientes.
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                O comparativo ficará mais rico quando houver mais anamnese,
                sonhos, situações reais e leituras emocionais registradas.
              </p>
            </div>
          ) : (
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              {cruzamentos.map((item) => (
                <article
                  key={item.nome}
                  className="rounded-2xl border border-[#D8C7B1] bg-white p-4"
                >
                  <p className="break-words text-base font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
                    {item.nome}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                    Aparece em: {item.fontes.join(", ")}.
                  </p>

                  <p className="mt-1 text-sm leading-6 text-[#8A2E2B]">
                    Total de ocorrências consideradas: {item.total}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>

        <section className="print-card mb-6 grid gap-4 lg:grid-cols-4">
          <ResumoFonte titulo="Anamnese" total={emocoesAnamnese.length} />
          <ResumoFonte titulo="Sonhos" total={sonhos.length} />
          <ResumoFonte titulo="Situações reais" total={situacoes.length} />
          <ResumoFonte
            titulo="Leituras emocionais"
            total={registrosEmocionais.length}
          />
        </section>

        <section className="print-card mb-6 grid gap-4 lg:grid-cols-2">
          <ListaFonte
            titulo="Emoções citadas na anamnese"
            descricao="Termos emocionais encontrados nos campos livres da anamnese mais recente."
            itens={emocoesAnamnese}
          />

          <ListaFonte
            titulo="Emoções recorrentes nos sonhos"
            descricao="Itens informados pelo paciente no campo de emoções principais dos sonhos."
            itens={emocoesSonhos}
          />

          <ListaFonte
            titulo="Situações reais"
            descricao="Respostas predominantes e termos emocionais encontrados nos registros de situações."
            itens={emocoesSituacoes}
          />

          <ListaFonte
            titulo="O que estou sentindo agora"
            descricao="Emoções principais e secundárias das leituras emocionais registradas pelo paciente."
            itens={emocoesLeituraAtual}
          />
        </section>

        <section className="print-card mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
            Dados de apoio
          </p>

          <h2 className="text-xl font-semibold text-[#2F2A24]">
            Últimos registros considerados
          </h2>

          <div className="mt-5 grid gap-4 lg:grid-cols-2">
            <article className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
              <p className="text-sm font-semibold text-[#2F2A24]">
                Perfil VPP
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                {paciente.predominant_profile || "Sem teste VPP realizado."}
              </p>

              {paciente.attention_point && (
                <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                  <span className="font-semibold">Ponto de atenção:</span>{" "}
                  {paciente.attention_point}
                </p>
              )}
            </article>

            <article className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
              <p className="text-sm font-semibold text-[#2F2A24]">
                Anamnese
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                {ultimaAnamnese
                  ? `Versão ${ultimaAnamnese.version_number}, enviada em ${formatarDataHora(
                      ultimaAnamnese.submitted_at
                    )}.`
                  : "Nenhuma anamnese enviada."}
              </p>

              {ultimaAnamnese && (
                <p className="mt-2 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                  <span className="font-semibold">Motivo da busca:</span>{" "}
                  {texto(ultimaAnamnese.main_complaint?.reason_now) ||
                    "Não informado."}
                </p>
              )}
            </article>

            <article className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
              <p className="text-sm font-semibold text-[#2F2A24]">
                Último sonho
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                {ultimoSonho
                  ? `${ultimoSonho.title} • ${formatarData(
                      ultimoSonho.dream_date
                    )}`
                  : "Nenhum sonho registrado."}
              </p>

              {ultimoSonho?.main_emotions && (
                <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                  <span className="font-semibold">Emoções:</span>{" "}
                  {ultimoSonho.main_emotions}
                </p>
              )}
            </article>

            <article className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
              <p className="text-sm font-semibold text-[#2F2A24]">
                Última leitura emocional
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                {ultimaLeituraEmocional
                  ? `${ultimaLeituraEmocional.primary_emotion} • ${formatarDataHora(
                      ultimaLeituraEmocional.created_at
                    )}`
                  : "Nenhuma leitura emocional registrada."}
              </p>

              {ultimaLeituraEmocional && (
                <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                  Intensidade: {ultimaLeituraEmocional.intensity}/10 •{" "}
                  {riscoNome(ultimaLeituraEmocional.risk_level)}
                </p>
              )}
            </article>
          </div>
        </section>

        <section className="print-card mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
            Indicadores quantitativos simples
          </p>

          <h2 className="text-xl font-semibold text-[#2F2A24]">
            Intensidade e volume de registros
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
                Intensidade média em situações
              </p>

              <p className="mt-2 text-2xl font-semibold text-[#2F2A24]">
                {intensidadeMediaSituacoes > 0
                  ? `${intensidadeMediaSituacoes}/10`
                  : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
                Intensidade média emocional
              </p>

              <p className="mt-2 text-2xl font-semibold text-[#2F2A24]">
                {intensidadeMediaLeituras > 0
                  ? `${intensidadeMediaLeituras}/10`
                  : "—"}
              </p>
            </div>

            <div className="rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
                Total de fontes com dados
              </p>

              <p className="mt-2 text-2xl font-semibold text-[#2F2A24]">
                {
                  [
                    emocoesAnamnese.length > 0,
                    sonhos.length > 0,
                    situacoes.length > 0,
                    registrosEmocionais.length > 0,
                  ].filter(Boolean).length
                }
                /4
              </p>
            </div>
          </div>
        </section>

        <section className="print-card mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
            Campo de observação clínica
          </p>

          <h2 className="text-xl font-semibold text-[#2F2A24]">
            Leitura do terapeuta
          </h2>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <CampoImpressao titulo="Hipóteses levantadas a partir do comparativo" />
            <CampoImpressao titulo="Pontos que precisam ser investigados em sessão" />
            <CampoImpressao titulo="Coerências percebidas entre relato e registros" />
            <CampoImpressao titulo="Diferenças ou contradições percebidas" />
          </div>
        </section>

        <footer className="print-card rounded-3xl border border-[#E5DDD2] bg-white p-5 text-sm leading-6 text-[#5F564C] shadow-sm sm:p-7">
          <p>
            Documento gerado no VPP — Meu Padrão em {formatarDataHora(new Date().toISOString())}.
          </p>

          <p className="mt-2">
            Este material é complementar, não diagnóstico e deve ser interpretado
            pelo terapeuta responsável dentro do contexto clínico do paciente.
          </p>
        </footer>
      </section>
    </main>
  );
}

function ResumoFonte({ titulo, total }: { titulo: string; total: number }) {
  return (
    <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
      <p className="text-sm font-medium text-[#8A7A68]">{titulo}</p>

      <p className="mt-3 text-3xl font-semibold text-[#2F2A24]">{total}</p>

      <p className="mt-2 text-sm leading-6 text-[#5F564C]">
        {titulo === "Anamnese"
          ? "Termos emocionais encontrados."
          : "Registros considerados."}
      </p>
    </article>
  );
}

function ListaFonte({
  titulo,
  descricao,
  itens,
}: {
  titulo: string;
  descricao: string;
  itens: ItemResumo[];
}) {
  return (
    <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
      <p className="mb-2 text-sm font-medium text-[#8A2E2B]">{titulo}</p>

      <p className="text-sm leading-6 text-[#5F564C]">{descricao}</p>

      {itens.length === 0 ? (
        <div className="mt-5 rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-4">
          <p className="text-sm text-[#5F564C]">
            Nenhum dado suficiente nesta fonte.
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-2">
          {itens.map((item) => (
            <div
              key={item.nome}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] px-4 py-3 text-sm"
            >
              <span className="break-words font-medium text-[#2F2A24] [overflow-wrap:anywhere]">
                {item.nome}
              </span>

              <span className="font-semibold text-[#8A2E2B]">
                {item.total}
              </span>
            </div>
          ))}
        </div>
      )}
    </article>
  );
}

function CampoImpressao({ titulo }: { titulo: string }) {
  return (
    <div className="min-h-36 rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] p-4">
      <p className="text-sm font-semibold text-[#2F2A24]">{titulo}</p>

      <div className="mt-4 min-h-20 rounded-2xl border border-dashed border-[#D8C7B1] bg-white" />
    </div>
  );
}