"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";

type Role = "paciente" | "terapeuta" | "ambos";

type PacienteDetalhe = {
  patient_id: string;
  patient_name: string;
  patient_email: string;
  linked_at: string;

  result_id: string | null;
  predominant_profile: string | null;
  secondary_profiles: string[] | null;
  description: string | null;
  functioning_reading: string | null;
  attention_point: string | null;
  potential: string | null;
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

type NotaClinica = {
    id: string;
    title: string;
    note: string;
    note_type: "observacao" | "hipotese" | "devolutiva" | "encaminhamento";
    shared_with_patient: boolean;
    created_at: string;
  };

type EncaminhamentoClinico = {
    id: string;
    destination_type: string;
    destination_name: string | null;
    destination_contact: string | null;
    patient_name_snapshot: string;
    patient_email_snapshot: string | null;
    reason: string;
    clinical_summary: string;
    observations: string | null;
    therapist_name_snapshot: string;
    therapist_location: string | null;
    therapist_registry: string | null;
    stamp_text: string | null;
    signature_text: string | null;
    referral_date: string;
    status: string;
    created_at: string;
  };

type ItemResumo = {
  nome: string;
  total: number;
};

type AnaliseSituacoes = {
  totalRegistros: number;
  intensidadeMedia: number;
  areasMaisRecorrentes: ItemResumo[];
  respostasMaisComuns: ItemResumo[];
};

function contarOcorrencias(lista: string[]) {
  const contagem = lista.reduce<Record<string, number>>((acc, item) => {
    if (!item) return acc;

    acc[item] = (acc[item] || 0) + 1;
    return acc;
  }, {});

  return Object.entries(contagem)
    .map(([nome, total]) => ({ nome, total }))
    .sort((a, b) => b.total - a.total);
}

function gerarAnaliseSituacoes(registros: SituacaoPaciente[]): AnaliseSituacoes {
  const totalRegistros = registros.length;

  if (totalRegistros === 0) {
    return {
      totalRegistros: 0,
      intensidadeMedia: 0,
      areasMaisRecorrentes: [],
      respostasMaisComuns: [],
    };
  }

  const intensidadeMedia = Math.round(
    registros.reduce(
      (soma, item) => soma + Number(item.emotional_intensity || 0),
      0
    ) / totalRegistros
  );

  const areasMaisRecorrentes = contarOcorrencias(
    registros.map((item) => item.area)
  ).slice(0, 3);

  const respostasMaisComuns = contarOcorrencias(
    registros.map((item) => item.predominant_response)
  ).slice(0, 3);

  return {
    totalRegistros,
    intensidadeMedia,
    areasMaisRecorrentes,
    respostasMaisComuns,
  };
}

const nomesDestino: Record<string, string> = {
    medico_clinico: "Médico clínico",
    psiquiatra: "Psiquiatra",
    psicologo: "Psicólogo",
    neurologista: "Neurologista",
    outro: "Outro",
  };

export default function ClinicoPacienteDetalhePage() {
  const router = useRouter();
  const params = useParams();

  const pacienteId = String(params.id || "");
  const formularioNotaRef = useRef<HTMLDivElement | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [paciente, setPaciente] = useState<PacienteDetalhe | null>(null);
  const [nomeTerapeutaLogado, setNomeTerapeutaLogado] = useState("");
  const [situacoes, setSituacoes] = useState<SituacaoPaciente[]>([]);
const [registrosEmocionais, setRegistrosEmocionais] = useState<
  RegistroEmocionalPaciente[]
>([]);
const [notasClinicas, setNotasClinicas] = useState<NotaClinica[]>([]);
const [encaminhamentos, setEncaminhamentos] = useState<EncaminhamentoClinico[]>(
    []
  );
const [tituloNota, setTituloNota] = useState("");
const [textoNota, setTextoNota] = useState("");
const [tipoNota, setTipoNota] =
  useState<NotaClinica["note_type"]>("observacao");

const [notaEditandoId, setNotaEditandoId] = useState<string | null>(null);
const [salvandoNota, setSalvandoNota] = useState(false);
const [excluindoNotaId, setExcluindoNotaId] = useState<string | null>(null);

const [mostrandoEncerrarVinculo, setMostrandoEncerrarVinculo] =
  useState(false);
const [motivoEncerramento, setMotivoEncerramento] = useState("alta");
const [observacaoEncerramento, setObservacaoEncerramento] = useState("");
const [encerrandoVinculo, setEncerrandoVinculo] = useState(false);

const [erro, setErro] = useState("");
const [sucessoNota, setSucessoNota] = useState("");

  useEffect(() => {
    async function carregarPaciente() {
      const { data: usuarioAtual, error: erroUsuario } =
        await supabase.auth.getUser();

      if (erroUsuario || !usuarioAtual.user) {
        router.replace("/login");
        return;
      }

      const { data: perfil, error: erroPerfil } = await supabase
      .from("profiles")
      .select("name, role")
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
setNomeTerapeutaLogado(perfil.name || "Seu terapeuta");
      const { data: detalhe, error: erroDetalhe } = await supabase.rpc(
        "get_linked_patient_details",
        {
          p_patient_id: pacienteId,
        }
      );

      if (erroDetalhe) {
        setErro("Não foi possível carregar este paciente vinculado.");
        setPaciente(null);
        setCarregando(false);
        return;
      }

      const pacienteEncontrado = Array.isArray(detalhe)
        ? detalhe[0]
        : detalhe;

      if (!pacienteEncontrado) {
        setErro("Paciente não encontrado ou não vinculado a este terapeuta.");
        setPaciente(null);
        setCarregando(false);
        return;
      }

      const { data: registros, error: erroRegistros } = await supabase.rpc(
        "get_linked_patient_situations",
        {
          p_patient_id: pacienteId,
        }
      );

      if (erroRegistros) {
        setSituacoes([]);
      } else {
        setSituacoes((registros || []) as SituacaoPaciente[]);
      }

      const { data: registrosEmocionaisEncontrados, error: erroRegistrosEmocionais } =
  await supabase
    .from("emotional_checkins")
    .select(
      "id, primary_emotion, secondary_emotions, body_signal, dominant_thought, action_impulse, context_trigger, intensity, duration, risk_level, risk_reason, created_at"
    )
    .eq("patient_id", pacienteId)
    .order("created_at", { ascending: false });

if (erroRegistrosEmocionais) {
  console.error(
    "ERRO AO BUSCAR REGISTROS EMOCIONAIS DO PACIENTE:",
    erroRegistrosEmocionais
  );
  setRegistrosEmocionais([]);
} else {
  setRegistrosEmocionais(
    (registrosEmocionaisEncontrados || []) as RegistroEmocionalPaciente[]
  );
}
      
      const { data: notas, error: erroNotas } = await supabase
      .from("clinical_notes")
      .select("id, title, note, note_type, shared_with_patient, created_at")
      .eq("patient_id", pacienteId)
      .order("created_at", { ascending: false });
    
    if (erroNotas) {
      setNotasClinicas([]);
    } else {
      setNotasClinicas((notas || []) as NotaClinica[]);
    }
    
    const { data: encaminhamentosDoPaciente, error: erroEncaminhamentos } =
    await supabase.rpc("get_linked_patient_referrals", {
      p_patient_id: pacienteId,
    });
  
  
  if (erroEncaminhamentos) {
    setEncaminhamentos([]);
  } else {
    setEncaminhamentos(
      (encaminhamentosDoPaciente || []) as EncaminhamentoClinico[]
    );
  }   
    
    setPaciente(pacienteEncontrado as PacienteDetalhe);
setCarregando(false);
}

carregarPaciente();
}, [router, pacienteId]);

  const analise = useMemo(() => {
    return gerarAnaliseSituacoes(situacoes);
  }, [situacoes]);

  const ultimaLeituraEmocional = useMemo(() => {
    return registrosEmocionais[0] || null;
  }, [registrosEmocionais]);
  
  const emocoesMaisRecorrentes = useMemo(() => {
    return contarOcorrencias(
      registrosEmocionais.map((registro) => registro.primary_emotion)
    ).slice(0, 3);
  }, [registrosEmocionais]);
  
  const intensidadeMediaEmocional = useMemo(() => {
    if (registrosEmocionais.length === 0) return 0;
  
    return Math.round(
      registrosEmocionais.reduce(
        (soma, registro) => soma + Number(registro.intensity || 0),
        0
      ) / registrosEmocionais.length
    );
  }, [registrosEmocionais]);

  async function carregarNotasClinicas(patientId: string) {
    const { data: notasAtualizadas } = await supabase
      .from("clinical_notes")
      .select("id, title, note, note_type, shared_with_patient, created_at")
      .eq("patient_id", patientId)
      .order("created_at", { ascending: false });
  
    setNotasClinicas((notasAtualizadas || []) as NotaClinica[]);
  }

  async function handleSalvarNotaClinica() {
    if (!paciente) return;
  
    setErro("");
    setSucessoNota("");
  
    if (!tituloNota.trim() || !textoNota.trim()) {
      setErro("Informe um título e uma anotação clínica.");
      return;
    }
  
    setSalvandoNota(true);
  
    try {
      const { data: usuarioAtual, error: erroUsuario } =
        await supabase.auth.getUser();
  
      if (erroUsuario || !usuarioAtual.user) {
        router.replace("/login");
        return;
      }
  
      if (notaEditandoId) {
        const { error } = await supabase
          .from("clinical_notes")
          .update({
            title: tituloNota.trim(),
            note: textoNota.trim(),
            note_type: tipoNota,
          })
          .eq("id", notaEditandoId)
          .eq("therapist_id", usuarioAtual.user.id)
          .eq("patient_id", paciente.patient_id);
  
        if (error) {
          setErro("Não foi possível atualizar a anotação clínica.");
          return;
        }
  
        await carregarNotasClinicas(paciente.patient_id);
  
        setTituloNota("");
        setTextoNota("");
        setTipoNota("observacao");
        setNotaEditandoId(null);
        setSucessoNota("Anotação clínica atualizada com sucesso.");
        return;
      }
  
      const { error } = await supabase.from("clinical_notes").insert({
        therapist_id: usuarioAtual.user.id,
        patient_id: paciente.patient_id,
        title: tituloNota.trim(),
        note: textoNota.trim(),
        note_type: tipoNota,
        shared_with_patient: false,
      });
  
      if (error) {
        setErro("Não foi possível salvar a anotação clínica.");
        return;
      }
  
      await carregarNotasClinicas(paciente.patient_id);
  
      setTituloNota("");
      setTextoNota("");
      setTipoNota("observacao");
      setSucessoNota("Anotação clínica salva com sucesso.");
    } finally {
      setSalvandoNota(false);
    }
  } 

  function handleIniciarEdicaoNota(nota: NotaClinica) {
    setErro("");
    setSucessoNota("");
  
    setNotaEditandoId(nota.id);
    setTituloNota(nota.title);
    setTextoNota(nota.note);
    setTipoNota(nota.note_type);
  
    setTimeout(() => {
        formularioNotaRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 50);
  }
  
  function handleCancelarEdicaoNota() {
    setErro("");
    setSucessoNota("");
  
    setNotaEditandoId(null);
    setTituloNota("");
    setTextoNota("");
    setTipoNota("observacao");
  }

  async function handleExcluirNotaClinica(notaId: string) {
    if (!paciente) return;
  
    const confirmar = window.confirm(
      "Tem certeza que deseja excluir esta anotação clínica? Essa ação não poderá ser desfeita."
    );
  
    if (!confirmar) return;
  
    setErro("");
    setSucessoNota("");
    setExcluindoNotaId(notaId);
  
    try {
      const { error } = await supabase
        .from("clinical_notes")
        .delete()
        .eq("id", notaId)
        .eq("patient_id", paciente.patient_id);
  
      if (error) {
        setErro("Não foi possível excluir a anotação clínica.");
        return;
      }
  
      await carregarNotasClinicas(paciente.patient_id);
      setSucessoNota("Anotação clínica excluída com sucesso.");
    } finally {
      setExcluindoNotaId(null);
    }
  }

  async function handleEncerrarVinculo() {
    if (!paciente) return;
  
    setErro("");
  
    const confirmar = window.confirm(
      "Tem certeza que deseja encerrar o vínculo com este paciente? Ele deixará de aparecer na sua lista de pacientes ativos."
    );
  
    if (!confirmar) return;
  
    setEncerrandoVinculo(true);
  
    try {
      const { error } = await supabase.rpc("end_patient_therapist_link", {
        p_patient_id: paciente.patient_id,
        p_ended_reason: motivoEncerramento,
        p_ended_note: observacaoEncerramento.trim() || null,
      });
  
      if (error) {
        console.error("ERRO AO ENCERRAR VÍNCULO:", error);
      
        setErro(
          `Não foi possível encerrar o vínculo com este paciente. Erro: ${
            error.message || "erro desconhecido"
          }`
        );
      
        return;
      }
      
      const { data: sessaoAtual } = await supabase.auth.getSession();
      
      await fetch("/api/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessaoAtual.session?.access_token || ""}`,
        },
        body: JSON.stringify({
          userId: paciente.patient_id,
          title: "Atualização no vínculo terapêutico",
          message: `${nomeTerapeutaLogado || "Seu terapeuta"} encerrou o vínculo terapêutico com você no VPP — Meu Padrão. Seus registros continuam disponíveis na sua área do paciente.`,
          url: "/painel",
        }),
      });  
      
      router.replace("/clinico/painel");  
    } finally {
      setEncerrandoVinculo(false);
    }
  }

  function formatarData(data: string | null) {
    if (!data) return "Não realizado";

    return new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(new Date(data));
  }

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F3EC] px-4 text-[#2F2A24]">
        <div className="w-full max-w-md rounded-3xl border border-[#E5DDD2] bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-[#8A2E2B]">
            Carregando paciente
          </p>

          <h1 className="mt-3 text-2xl font-semibold">
            Buscando dados clínicos...
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#5F564C]">
  Estamos confirmando o vínculo clínico antes de abrir os registros do paciente.
</p>
        </div>
      </main>
    );
  }

  if (!paciente) {
    return (
      <main className="min-h-screen bg-[#F7F3EC] px-4 py-6 text-[#2F2A24] sm:px-6 lg:px-8">
        <section className="mx-auto flex min-h-[calc(100vh-48px)] w-full max-w-md flex-col justify-center">
          <div className="rounded-3xl border border-[#E5DDD2] bg-white p-6 text-center shadow-sm sm:p-8">
            <p className="text-sm font-medium text-[#8A2E2B]">
              Paciente não encontrado
            </p>

            <h1 className="mt-3 text-2xl font-semibold">
              Não foi possível abrir este paciente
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
      <section className="mx-auto w-full max-w-6xl">
      <header className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
  <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
    <div className="min-w-0">
      <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
        Paciente vinculado
      </p>

      <h1 className="text-2xl font-semibold tracking-tight text-[#2F2A24] sm:text-3xl">
        {paciente.patient_name}
      </h1>

      <p className="mt-2 break-words text-sm leading-6 text-[#5F564C]">
        {paciente.patient_email}
      </p>

      <p className="mt-2 text-xs text-[#8A7A68]">
        Vinculado em {formatarData(paciente.linked_at)}
      </p>
    </div>

    <div className="flex w-full flex-col gap-3 lg:w-[460px]">
  <div className="grid gap-3 sm:grid-cols-2">
    <Link
      href={`/clinico/pacientes/${paciente.patient_id}/pre-sessao`}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
    >
      Preparar sessão
    </Link>

    <Link
      href={`/clinico/pacientes/${paciente.patient_id}/sessoes`}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] px-5 text-sm font-semibold text-[#8A2E2B] shadow-sm transition hover:bg-white"
    >
      Sessões
    </Link>
  </div>

  <div className="grid gap-3 sm:grid-cols-2">
    <Link
      href={`/clinico/pacientes/${paciente.patient_id}/anamnese`}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE]"
    >
      Anamnese
    </Link>

    <Link
  href={`/clinico/pacientes/${paciente.patient_id}/sonhos`}
  className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE]"
>
  Sonhos
</Link>

<Link
  href={`/clinico/pacientes/${paciente.patient_id}/comparativo-emocional`}
  className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] px-5 text-sm font-semibold text-[#8A2E2B] shadow-sm transition hover:bg-white"
>
  Comparativo emocional
</Link>

<Link
  href={`/clinico/pacientes/${paciente.patient_id}/encaminhamentos/novo`}
  className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE]"
>
  Novo encaminhamento
</Link> 

    <Link
      href={`/clinico/financeiro/${paciente.patient_id}`}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE]"
    >
      Financeiro
    </Link>
  </div>

  <div className="grid gap-3 sm:grid-cols-2">
    <Link
      href="/clinico/painel"
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-medium text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE]"
    >
      Voltar ao painel
    </Link>

    <button
      type="button"
      onClick={() => setMostrandoEncerrarVinculo((valor) => !valor)}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#E8C7C0] bg-white px-5 text-sm font-semibold text-[#9A4A3F] shadow-sm transition hover:bg-red-50"
    >
      Encerrar vínculo
    </button>
  </div>
</div>  
  </div>
</header>
        <section className="mb-6 rounded-3xl border border-[#D8C7B1] bg-[#FFF8EE] p-5 shadow-sm">
          <p className="text-sm font-semibold text-[#8A2E2B]">Projeto MAP · TIM-01</p>
          <h2 className="mt-2 text-xl font-semibold">Internalizações — registros do paciente</h2>
          <p className="mt-2 text-sm leading-6 text-[#5F564C]">Consulte respostas autorizadas para acompanhamento, sem conclusões diagnósticas automáticas.</p>
          <Link href={`/clinico/pacientes/${paciente.patient_id}/tim-01`} className="mt-4 inline-flex rounded-2xl bg-[#2F2A24] px-5 py-3 text-sm font-semibold text-white">Consultar TIM-01</Link>
        </section>
        {mostrandoEncerrarVinculo && (
  <section className="mb-6 rounded-3xl border border-[#E8C7C0] bg-white p-5 shadow-sm sm:p-7">
    <div className="mb-5">
      <p className="mb-2 text-sm font-medium text-[#9A4A3F]">
        Encerrar vínculo clínico
      </p>

      <h2 className="text-xl font-semibold text-[#2F2A24]">
        Remover paciente da lista ativa
      </h2>

      <p className="mt-3 text-sm leading-6 text-[#5F564C]">
  O vínculo será encerrado e o paciente deixará de aparecer na lista ativa.
  O histórico clínico já registrado será preservado para consulta profissional.
</p>
    </div>

    <div className="grid gap-5 md:grid-cols-2">
      <label className="block">
        <span className="text-sm font-medium text-[#2F2A24]">
          Motivo do encerramento
        </span>

        <select
          value={motivoEncerramento}
          onChange={(event) => setMotivoEncerramento(event.target.value)}
          className="mt-2 min-h-11 w-full rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] px-4 text-sm text-[#2F2A24] outline-none focus:border-[#8A2E2B] focus:bg-white"
          disabled={encerrandoVinculo}
        >
          <option value="alta">Alta / encerramento terapêutico</option>
          <option value="pausa">Pausa no acompanhamento</option>
          <option value="encaminhamento">
            Encaminhamento para outro profissional
          </option>
          <option value="administrativo">
            Pendência administrativa
          </option>
          <option value="outro">Outro motivo</option>
        </select>
      </label>

      <label className="block">
        <span className="text-sm font-medium text-[#2F2A24]">
          Observação opcional
        </span>

        <input
          type="text"
          value={observacaoEncerramento}
          onChange={(event) => setObservacaoEncerramento(event.target.value)}
          placeholder="Ex: encerramento após devolutiva final" 
          className="mt-2 min-h-11 w-full rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] px-4 text-sm text-[#2F2A24] outline-none transition placeholder:text-[#8A7A68] focus:border-[#8A2E2B] focus:bg-white"
          disabled={encerrandoVinculo}
        />
      </label>
    </div>

    <div className="mt-5 rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
    <p className="text-sm leading-6 text-[#5F564C]">
  Esta ação preserva os registros já criados e encerra apenas o vínculo ativo.
  Caso o acompanhamento seja retomado no futuro, o paciente poderá iniciar um
  novo vínculo pelo próprio painel.
</p>
    </div>

    <div className="mt-6 flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        onClick={handleEncerrarVinculo}
        disabled={encerrandoVinculo}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#E8C7C0] bg-white px-5 text-sm font-semibold text-[#9A4A3F] shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {encerrandoVinculo ? "Encerrando..." : "Confirmar encerramento"}
      </button>

      <button
        type="button"
        onClick={() => {
          setMostrandoEncerrarVinculo(false);
          setMotivoEncerramento("alta");
          setObservacaoEncerramento("");
        }}
        disabled={encerrandoVinculo}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-medium text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        Cancelar
      </button>
    </div>
  </section>
)}

<section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
  <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-[#8A7A68]">
              Perfil predominante
            </p>

            <p className="mt-3 text-lg font-semibold text-[#2F2A24]">
              {paciente.predominant_profile || "Sem teste"}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              Último teste: {formatarData(paciente.test_created_at)}
            </p>
          </article>

          <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-[#8A7A68]">
              Registros reais
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#2F2A24]">
              {analise.totalRegistros}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              Situações registradas.
            </p>
          </article>

          <article className="rounded-3xl border border-blue-200 bg-blue-50/70 p-5 shadow-sm">
            <p className="text-sm font-medium text-blue-700">
              Área mais recorrente
            </p>

            <p className="mt-3 text-lg font-semibold text-[#2F2A24]">
              {analise.areasMaisRecorrentes[0]?.nome || "Sem dados"}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              {analise.areasMaisRecorrentes[0]
                ? `${analise.areasMaisRecorrentes[0].total} registro(s)`
                : "Sem registros suficientes."}
            </p>
          </article>

          <article className="rounded-3xl border border-red-200 bg-red-50/70 p-5 shadow-sm">
            <p className="text-sm font-medium text-red-700">
              Intensidade média
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#2F2A24]">
              {analise.intensidadeMedia > 0
                ? `${analise.intensidadeMedia}/10`
                : "—"}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              Média dos registros.
            </p>
          </article>
        </section>

        <section className="mb-6 overflow-hidden rounded-3xl border border-[#E5DDD2] bg-white shadow-sm">
  <div className="border-b border-[#E5DDD2] bg-[#FFF8EE] p-5 sm:p-7">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
          Resultado do teste VPP
        </p>

        <h2 className="text-xl font-semibold text-[#2F2A24]">
          Leitura inicial do padrão predominante
        </h2>

        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#5F564C]">
          Esta área reúne a leitura inicial do teste VPP para apoiar a escuta
          clínica, a preparação das sessões e a observação das repetições
          registradas pelo paciente.
        </p>
      </div>

      {paciente.test_created_at && (
        <div className="rounded-2xl border border-[#D8C7B1] bg-white px-4 py-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
            Último teste
          </p>

          <p className="mt-1 text-sm font-semibold text-[#2F2A24]">
            {formatarData(paciente.test_created_at)}
          </p>
        </div>
      )}
    </div>
  </div>

  <div className="p-5 sm:p-7">
    {paciente.predominant_profile ? (
      <div className="grid gap-5 lg:grid-cols-[1.05fr_0.95fr]">
        <article className="min-w-0 rounded-3xl bg-[#2F2A24] p-5 text-white shadow-sm">
          <p className="text-sm font-medium text-white/70">
            Perfil predominante
          </p>

          <h3 className="mt-3 break-words text-2xl font-semibold leading-tight text-white [overflow-wrap:anywhere]">
            {paciente.predominant_profile}
          </h3>

          {paciente.description && (
            <div className="mt-5 max-h-48 overflow-y-auto rounded-2xl border border-white/10 bg-white/5 p-4 pr-3">
              <p className="break-words text-sm leading-6 text-white/75 [overflow-wrap:anywhere]">
                {paciente.description}
              </p>
            </div>
          )}
        </article>

        <article className="min-w-0 rounded-3xl border border-[#E5DDD2] bg-[#F7F3EC] p-5">
          <p className="text-sm font-semibold text-[#2F2A24]">
            Perfis secundários
          </p>

          {paciente.secondary_profiles &&
          paciente.secondary_profiles.length > 0 ? (
            <div className="mt-4 flex flex-wrap gap-2">
              {paciente.secondary_profiles.map((perfil) => (
                <span
                  key={perfil}
                  className="break-words rounded-2xl border border-[#D8C7B1] bg-white px-3 py-2 text-xs font-semibold text-[#5F564C] [overflow-wrap:anywhere]"
                >
                  {perfil}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-3 text-sm leading-6 text-[#5F564C]">
              Nenhum perfil secundário registrado neste resultado.
            </p>
          )}

          {paciente.observation_focus && (
            <div className="mt-5 rounded-2xl border border-[#D8C7B1] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
                Foco de observação
              </p>

              <p className="mt-2 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                {paciente.observation_focus}
              </p>
            </div>
          )}

          {paciente.self_observation_question && (
            <div className="mt-3 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
                Pergunta para acompanhamento
              </p>

              <p className="mt-2 break-words text-sm font-semibold leading-6 text-[#2F2A24] [overflow-wrap:anywhere]">
                {paciente.self_observation_question}
              </p>
            </div>
          )}
        </article>
      </div>
    ) : (
      <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
        <p className="text-sm font-medium text-[#2F2A24]">
          O paciente ainda não realizou o teste VPP.
        </p>

        <p className="mt-2 text-sm leading-6 text-[#5F564C]">
          Quando o paciente responder ao teste, a leitura inicial ficará
          disponível para apoiar a observação clínica.
        </p>
      </div>
    )}
  </div>
</section>  

{paciente.predominant_profile && (
  <section className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
    <div className="mb-5">
      <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
        Leitura clínica do padrão
      </p>

      <h2 className="text-xl font-semibold text-[#2F2A24]">
        Pontos principais para condução terapêutica
      </h2>

      <p className="mt-3 text-sm leading-6 text-[#5F564C]">
        Estes blocos organizam a leitura inicial do teste para apoiar a escuta,
        a preparação de sessões e a observação das repetições trazidas pelo
        paciente. Não substituem avaliação clínica nem definem diagnóstico.
      </p>
    </div>

    <div className="grid gap-4 lg:grid-cols-2">
      <article className="rounded-3xl border border-blue-200 bg-blue-50/70 p-5 shadow-sm">
        <p className="mb-2 text-sm font-medium text-blue-700">
          Como o padrão opera
        </p>

        <h3 className="text-lg font-semibold text-[#2F2A24]">
          Leitura do funcionamento
        </h3>

        <div className="mt-4 max-h-64 overflow-y-auto rounded-2xl border border-blue-100 bg-white/80 p-4 pr-3">
          <p className="break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
            {paciente.functioning_reading ||
              "Ainda não há leitura registrada para este resultado."}
          </p>
        </div>
      </article>

      <article className="rounded-3xl border border-red-200 bg-red-50/70 p-5 shadow-sm">
        <p className="mb-2 text-sm font-medium text-red-700">
          Ponto de atenção clínica
        </p>

        <h3 className="text-lg font-semibold text-[#2F2A24]">
          Onde pode gerar sofrimento
        </h3>

        <div className="mt-4 max-h-64 overflow-y-auto rounded-2xl border border-red-100 bg-white/80 p-4 pr-3">
          <p className="break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
            {paciente.attention_point ||
              "Ainda não há ponto de atenção registrado para este resultado."}
          </p>
        </div>
      </article>

      <article className="rounded-3xl border border-green-200 bg-green-50/70 p-5 shadow-sm">
        <p className="mb-2 text-sm font-medium text-green-700">
          Potencial
        </p>

        <h3 className="text-lg font-semibold text-[#2F2A24]">
          O que pode se tornar força clínica
        </h3>

        <div className="mt-4 max-h-56 overflow-y-auto rounded-2xl border border-green-100 bg-white/80 p-4 pr-3">
          <p className="break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
            {paciente.potential ||
              "Ainda não há potencial registrado para este resultado."}
          </p>
        </div>
      </article>

      <article className="rounded-3xl border border-amber-200 bg-amber-50/80 p-5 shadow-sm">
        <p className="mb-2 text-sm font-medium text-amber-700">
          Foco inicial
        </p>

        <h3 className="text-lg font-semibold text-[#2F2A24]">
          Ponto para observar nas próximas sessões
        </h3>

        <div className="mt-4 max-h-56 overflow-y-auto rounded-2xl border border-amber-100 bg-white/80 p-4 pr-3">
          <p className="break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
            {paciente.observation_focus ||
              "Ainda não há foco de observação registrado para este resultado."}
          </p>
        </div>
      </article>
    </div>
  </section>
)}     

<section className="mb-6 overflow-hidden rounded-3xl border border-[#E5DDD2] bg-white shadow-sm">
  <div className="border-b border-[#E5DDD2] bg-[#FFF8EE] p-5 sm:p-7">
    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
      <div className="min-w-0">
        <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
          Registros emocionais
        </p>

        <h2 className="text-xl font-semibold text-[#2F2A24]">
          Leituras feitas pelo paciente
        </h2>

        <p className="mt-3 max-w-3xl text-sm leading-6 text-[#5F564C]">
        Esta área reúne as leituras emocionais feitas pelo paciente em “O que
estou sentindo agora?”. Não se trata de diagnóstico, mas de material
de observação para acompanhar intensidade, recorrências e possíveis
pontos de cuidado.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-3 lg:w-[520px]">
        <div className="rounded-2xl border border-[#D8C7B1] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
            Total
          </p>

          <p className="mt-1 text-2xl font-semibold text-[#2F2A24]">
            {registrosEmocionais.length}
          </p>
        </div>

        <div className="rounded-2xl border border-[#D8C7B1] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
            Intensidade média
          </p>

          <p className="mt-1 text-2xl font-semibold text-[#2F2A24]">
            {intensidadeMediaEmocional > 0
              ? `${intensidadeMediaEmocional}/10`
              : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-[#D8C7B1] bg-white p-4">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
            Última emoção
          </p>

          <p className="mt-1 break-words text-sm font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
            {ultimaLeituraEmocional?.primary_emotion || "Sem registros"}
          </p>
        </div>
      </div>
    </div>
  </div>

  <div className="p-5 sm:p-7">
    {registrosEmocionais.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
        <p className="text-sm font-medium text-[#2F2A24]">
          Nenhuma leitura emocional registrada até o momento.
        </p>

        <p className="mt-2 text-sm leading-6 text-[#5F564C]">
          Quando o paciente usar a área “O que estou sentindo agora?”, os
          registros aparecerão aqui para consulta clínica.
        </p>
      </div>
    ) : (
      <div className="grid gap-5 lg:grid-cols-[0.8fr_1.2fr]">
        <article className="rounded-3xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
          <p className="text-sm font-semibold text-[#2F2A24]">
            Emoções mais recorrentes
          </p>

          {emocoesMaisRecorrentes.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-[#5F564C]">
              Ainda não há dados suficientes.
            </p>
          ) : (
            <div className="mt-3 space-y-2">
              {emocoesMaisRecorrentes.map((item) => (
                <div
                  key={item.nome}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm"
                >
                  <span className="break-words font-medium text-[#5F564C] [overflow-wrap:anywhere]">
                    {item.nome}
                  </span>

                  <span className="font-semibold text-[#8A2E2B]">
                    {item.total}
                  </span>
                </div>
              ))}
            </div>
          )}

          {ultimaLeituraEmocional && (
            <div className="mt-5 rounded-2xl border border-[#D8C7B1] bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#8A7A68]">
                Última leitura emocional
              </p>

              <p className="mt-2 break-words text-base font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
                {ultimaLeituraEmocional.primary_emotion}
              </p>

              <p className="mt-1 text-sm text-[#5F564C]">
                {formatarData(ultimaLeituraEmocional.created_at)}
              </p>
            </div>
          )}
        </article>

        <article className="rounded-3xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
          <div className="mb-3">
            <p className="text-sm font-semibold text-[#2F2A24]">
              Histórico emocional
            </p>

            <p className="mt-1 text-xs text-[#8A7A68]">
              Registros mais recentes primeiro.
            </p>
          </div>

          <div className="max-h-[520px] overflow-y-auto pr-1">
            <div className="space-y-3">
              {registrosEmocionais.map((registro) => (
                <article
                  key={registro.id}
                  className="rounded-2xl border border-[#E5DDD2] bg-white p-4"
                >
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="break-words text-sm font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
                        {registro.primary_emotion}
                      </p>

                      <p className="mt-1 text-xs text-[#8A7A68]">
                        {formatarData(registro.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <span className="rounded-2xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700">
                        {registro.intensity}/10
                      </span>

                      {registro.risk_level === "high" && (
  <span className="rounded-2xl border border-[#E8C7C0] bg-red-50 px-3 py-2 text-xs font-semibold text-[#9A4A3F]">
    Atenção importante
  </span>
)} 

                      {registro.risk_level === "moderate" && (
                        <span className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs font-semibold text-amber-700">
                          Atenção clínica
                        </span>
                      )}

{registro.risk_level === "none" && (
  <span className="rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] px-3 py-2 text-xs font-semibold text-[#5F564C]">
    Sem ponto de atenção
  </span>
)}  
                    </div>
                  </div>

                  {registro.secondary_emotions &&
                    registro.secondary_emotions.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2">
                        {registro.secondary_emotions.map((emocao) => (
                          <span
                            key={`${registro.id}-${emocao}`}
                            className="rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] px-3 py-2 text-xs font-semibold text-[#5F564C]"
                          >
                            {emocao}
                          </span>
                        ))}
                      </div>
                    )}

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl bg-[#F7F3EC] p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Corpo
                      </p>

                      <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                        {registro.body_signal || "Não informado"}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F7F3EC] p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Pensamento dominante
                      </p>

                      <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                        {registro.dominant_thought || "Não informado"}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F7F3EC] p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Vontade/impulso
                      </p>

                      <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                        {registro.action_impulse || "Não informado"}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-[#F7F3EC] p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Contexto percebido
                      </p>

                      <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                        {registro.context_trigger || "Não informado"}
                      </p>
                    </div>
                  </div>

                  {registro.risk_reason && (
                    <div className="mt-3 rounded-2xl border border-[#E8C7C0] bg-red-50 p-3">
                      <p className="text-xs font-medium text-[#9A4A3F]">
                        Observação de segurança
                      </p>

                      <p className="mt-1 break-words text-sm leading-6 text-red-800 [overflow-wrap:anywhere]">
                        {registro.risk_reason}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </div>
        </article>
      </div>
    )}
  </div>
</section>

        <section className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
              Repetições nos registros
            </p>

            <h2 className="text-xl font-semibold text-[#2F2A24]">
              O que aparece na vida real
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#5F564C]">
  Esta leitura considera apenas as situações registradas pelo paciente. Não se
  trata de diagnóstico, mas de material de observação para a conversa clínica.
</p>
          </div>

          {situacoes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
           <p className="text-sm font-medium text-[#2F2A24]">
  Nenhuma situação registrada até o momento.
</p>

<p className="mt-2 text-sm leading-6 text-[#5F564C]">
  Quando o paciente registrar situações reais, elas aparecerão aqui como
  material de acompanhamento clínico.
</p>   
            </div>
          ) : (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
                <p className="text-sm font-semibold text-[#2F2A24]">
                  Áreas mais repetidas
                </p>

                <div className="mt-3 space-y-2">
                  {analise.areasMaisRecorrentes.map((item) => (
                    <div
                      key={item.nome}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-[#5F564C]">
                        {item.nome}
                      </span>

                      <span className="font-semibold text-[#8A2E2B]">
                        {item.total}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
  <p className="text-sm font-semibold text-[#2F2A24]">
    Respostas mais repetidas
  </p> 

                <div className="mt-3 space-y-2">
                  {analise.respostasMaisComuns.map((item) => (
                    <div
                      key={item.nome}
                      className="flex items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 text-sm"
                    >
                      <span className="font-medium text-[#5F564C]">
                        {item.nome}
                      </span>

                      <span className="font-semibold text-[#8A2E2B]">
                        {item.total}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>
        <section className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
  <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
    <div>
      <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
        Encaminhamentos clínicos
      </p>

      <h2 className="text-xl font-semibold text-[#2F2A24]">
        Documentos emitidos para este paciente
      </h2>

      <p className="mt-3 text-sm leading-6 text-[#5F564C]">
  Consulte encaminhamentos já criados ou emita um novo documento para
  acompanhamento complementar.
</p>
    </div>

    <Link
      href={`/clinico/pacientes/${paciente.patient_id}/encaminhamentos/novo`}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 sm:w-auto"
    >
      Novo encaminhamento
    </Link>
  </div>

  {encaminhamentos.length === 0 ? (
    <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
      <p className="text-sm font-medium text-[#2F2A24]">
        Nenhum encaminhamento criado.
      </p>

      <p className="mt-2 text-sm leading-6 text-[#5F564C]">
  Quando um encaminhamento for salvo, ele aparecerá aqui para consulta,
  impressão ou geração em PDF.
</p>
    </div>
  ) : (
    <div className="space-y-3">
      {encaminhamentos.map((encaminhamento) => (
        <Link
          key={encaminhamento.id}
          href={`/clinico/pacientes/${paciente.patient_id}/encaminhamentos/${encaminhamento.id}`}
          className="block rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4 transition hover:bg-[#FFF8EE] hover:shadow-sm"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#2F2A24]">
                {nomesDestino[encaminhamento.destination_type] || "Outro"}
              </p>

              <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                {encaminhamento.destination_name ||
                  "Destino específico não informado"}
              </p>

              <p className="mt-2 line-clamp-2 text-sm leading-6 text-[#5F564C]">
                {encaminhamento.reason}
              </p>
            </div>

            <div className="flex flex-wrap gap-2 sm:justify-end">
              <span className="rounded-2xl border border-[#D8C7B1] bg-white px-3 py-2 text-xs font-semibold capitalize text-[#5F564C]">
                {encaminhamento.status}
              </span>

              <span className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs font-semibold text-amber-700">
                {formatarData(encaminhamento.referral_date)}
              </span>
            </div>
          </div>
        </Link>
      ))}
    </div>
  )}
</section>
        <section className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
  <div className="mb-5">
    <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
      Anotações clínicas
    </p>

    <h2 className="text-xl font-semibold text-[#2F2A24]">
      Observações do terapeuta
    </h2>

    <p className="mt-3 text-sm leading-6 text-[#5F564C]">
  Registre observações, hipóteses clínicas e pontos para devolutiva. Essas
  anotações ficam disponíveis apenas para o terapeuta.
</p>
  </div>

  {sucessoNota && (
    <div className="mb-5 rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] px-4 py-3 text-sm leading-6 text-[#5F564C]">
      {sucessoNota}
    </div>
  )}

<div
  ref={formularioNotaRef}
  className="scroll-mt-6 rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4"
>
  {notaEditandoId && (
  <div className="mb-4 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-sm leading-6 text-[#5F564C]">
    Você está editando uma anotação clínica existente. Salve as alterações ou
    cancele para criar uma nova.
  </div>
)} 
    <div className="grid gap-4 md:grid-cols-[1fr_220px]">
      <label className="block">
        <span className="text-sm font-medium text-[#2F2A24]">
          Título da anotação
        </span>

        <input
          type="text"
          value={tituloNota}
          onChange={(event) => setTituloNota(event.target.value)}
          placeholder="Ex: hipótese clínica sobre resposta predominante"
          className="mt-2 min-h-11 w-full rounded-2xl border border-[#D8C7B1] bg-white px-4 text-sm text-[#2F2A24] outline-none transition placeholder:text-[#8A7A68] focus:border-[#8A2E2B]"
          disabled={salvandoNota}
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium text-[#2F2A24]">
          Tipo
        </span>

        <select
          value={tipoNota}
          onChange={(event) =>
            setTipoNota(event.target.value as NotaClinica["note_type"])
          }
          className="mt-2 min-h-11 w-full rounded-2xl border border-[#D8C7B1] bg-white px-4 text-sm text-[#2F2A24] outline-none focus:border-[#8A2E2B]"
          disabled={salvandoNota}
        >
          <option value="observacao">Observação</option>
          <option value="hipotese">Hipótese</option>
          <option value="devolutiva">Devolutiva</option>
          <option value="encaminhamento">Encaminhamento</option>
        </select>
      </label>
    </div>

    <label className="mt-4 block">
      <span className="text-sm font-medium text-[#2F2A24]">
        Anotação clínica
      </span>

      <textarea
        value={textoNota}
        onChange={(event) => setTextoNota(event.target.value)}
        placeholder="Escreva uma observação clínica, hipótese de trabalho ou ponto para devolutiva."
        className="mt-2 min-h-32 w-full resize-none rounded-2xl border border-[#D8C7B1] bg-white px-4 py-3 text-sm leading-6 text-[#2F2A24] outline-none transition placeholder:text-[#8A7A68] focus:border-[#8A2E2B]"
        disabled={salvandoNota}
      />
    </label>

    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
  <button
    type="button"
    onClick={handleSalvarNotaClinica}
    disabled={salvandoNota}
    className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
  >
    {salvandoNota
      ? "Salvando..."
      : notaEditandoId
        ? "Salvar alterações"
        : "Salvar anotação clínica"}
  </button>

  {notaEditandoId && (
    <button
      type="button"
      onClick={handleCancelarEdicaoNota}
      disabled={salvandoNota}
      className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
    >
      Cancelar edição
    </button>
  )}
</div>
  </div>

  <div className="mt-5">
    {notasClinicas.length === 0 ? (
      <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
        <p className="text-sm font-medium text-[#2F2A24]">
          Nenhuma anotação clínica registrada.
        </p>

        <p className="mt-2 text-sm leading-6 text-[#5F564C]">
  As anotações criadas aqui ficarão disponíveis apenas na área clínica do terapeuta.
</p>
      </div>
    ) : (
      <div className="space-y-3">
        {notasClinicas.map((nota) => (
          <article
            key={nota.id}
            className="rounded-2xl border border-[#E5DDD2] bg-white p-4"
          >
            <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#2F2A24]">
                  {nota.title}
                </p>

                <p className="mt-1 text-xs text-[#8A7A68]">
                  {formatarData(nota.created_at)}
                </p>
              </div>

              <div className="flex flex-wrap gap-2 sm:justify-end">
  <span className="w-fit rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] px-3 py-2 text-xs font-semibold capitalize text-[#5F564C]">
    {nota.note_type}
  </span>

  <button
    type="button"
    onClick={() => handleIniciarEdicaoNota(nota)}
    disabled={salvandoNota || excluindoNotaId === nota.id}
    className="w-fit rounded-2xl border border-[#D8C7B1] bg-white px-3 py-2 text-xs font-semibold text-[#5F564C] transition hover:bg-[#FFF8EE] disabled:cursor-not-allowed disabled:opacity-60"
  >
    Editar
  </button>

  <button
    type="button"
    onClick={() => handleExcluirNotaClinica(nota.id)}
    disabled={excluindoNotaId === nota.id}
    className="w-fit rounded-2xl border border-[#E8C7C0] bg-white px-3 py-2 text-xs font-semibold text-[#9A4A3F] transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-60"
  >
    {excluindoNotaId === nota.id ? "Excluindo..." : "Excluir"}
  </button>
</div>   
            </div>

            <p className="text-sm leading-6 text-[#5F564C]">
              {nota.note}
            </p>

            {!nota.shared_with_patient && (
              <p className="mt-3 text-xs font-medium text-[#8A7A68]">
                Visível apenas para o terapeuta.
              </p>
            )}
          </article>
        ))}
      </div>
    )}
  </div>
</section>
        <section className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
              Situações registradas
            </p>

            <h2 className="text-xl font-semibold text-[#2F2A24]">
              Registros recentes do paciente
            </h2>
          </div>

          {situacoes.length === 0 ? (
            <p className="text-sm leading-6 text-[#5F564C]">
            Nenhuma situação registrada até o momento.
          </p>
          ) : (
            <div className="space-y-3">
              {situacoes.map((situacao) => (
                <article
                  key={situacao.id}
                  className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4"
                >
                  <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#2F2A24]">
                        {situacao.situation}
                      </p>

                      <p className="mt-1 text-xs text-[#8A7A68]">
                        {formatarData(situacao.created_at)}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <span className="rounded-2xl border border-blue-200 bg-blue-50/70 px-3 py-2 text-xs font-semibold text-blue-700">
                        {situacao.area}
                      </span>

                      <span className="rounded-2xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs font-semibold text-amber-700">
                        {situacao.predominant_response}
                      </span>

                      <span className="rounded-2xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700">
                        {situacao.emotional_intensity}/10
                      </span>
                    </div>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Esperava
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                        {situacao.expected}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Pensou
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                        {situacao.thought}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Fez
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                        {situacao.action_taken}
                      </p>
                    </div>

                    <div className="rounded-2xl bg-white p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Depois
                      </p>
                      <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                        {situacao.outcome}
                      </p>
                    </div>
                  </div>

                  {situacao.pattern_note && (
                    <div className="mt-3 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-3">
                      <p className="text-xs font-medium text-[#8A7A68]">
                        Observação do padrão
                      </p>

                      <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                        {situacao.pattern_note}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      </section>
    </main>
  );
}