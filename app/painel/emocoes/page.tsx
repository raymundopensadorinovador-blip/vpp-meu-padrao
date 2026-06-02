"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import ClinicalDisclaimer from "@/components/ClinicalDisclaimer";
type RiskLevel = "none" | "moderate" | "high";

type EmotionResult = {
  primaryEmotion: string;
  secondaryEmotions: string[];
  explanation: string;
};

const bodyOptions = [
  "Coração acelerado, respiração curta ou sensação de alerta.",
  "Aperto no peito, nó na garganta ou sensação de sufoco.",
  "Peso no corpo, cansaço, desânimo ou vontade de chorar.",
  "Calor no corpo, tensão na mandíbula, rosto ou braços.",
  "Estômago embrulhado, repulsa ou vontade de se afastar.",
  "Mente acelerada, pensamentos repetitivos ou dificuldade de parar de pensar.",
  "Não sei explicar pelo corpo.",
];

const thoughtOptions = [
  "Algo ruim pode acontecer.",
  "Preciso resolver isso agora.",
  "Perdi algo, algo acabou ou algo não voltou a ser como antes.",
  "Fizeram algo injusto comigo ou passaram do limite.",
  "Eu errei, decepcionei alguém ou devia ter feito diferente.",
  "Estão me julgando ou vão pensar mal de mim.",
  "Não sei o que está acontecendo comigo.",
  "Queria que alguém estivesse comigo ou me entendesse.",
];

const impulseOptions = [
  "Fugir, evitar ou me proteger.",
  "Controlar tudo, checar várias vezes ou tentar prever o que vai acontecer.",
  "Chorar, me recolher ou ficar quieto.",
  "Responder, confrontar ou explodir.",
  "Pedir desculpa, reparar ou me punir.",
  "Sumir, me esconder ou evitar que me vejam.",
  "Procurar alguém ou pedir apoio.",
  "Ficar parado sem saber o que fazer.",
];

const contextOptions = [
  "Algo que pode acontecer no futuro.",
  "Algo que aconteceu agora há pouco.",
  "Algo do passado que voltou.",
  "Uma pessoa específica.",
  "Uma decisão que preciso tomar.",
  "Não sei de onde veio.",
];

const durationOptions = [
  "Começou agora.",
  "Vem e passa.",
  "Está comigo há algumas horas.",
  "Está comigo há alguns dias.",
  "Isso aparece com frequência.",
];

const selfRiskOptions = [
  "Não.",
  "Não sei, mas estou muito mal.",
  "Sim, pensei nisso, mas não tenho plano.",
  "Sim, tenho medo de fazer algo contra mim.",
  "Sim, tenho plano, meio ou intenção de fazer algo contra mim.",
];

const disappearOptions = [
  "Não.",
  "Só passou pela cabeça, sem intenção.",
  "Sim, isso tem aparecido com frequência.",
  "Sim, e estou com medo de agir.",
  "Sim, tenho intenção ou plano.",
];

function analisarResultado(params: {
  bodySignal: string;
  dominantThought: string;
  actionImpulse: string;
  contextTrigger: string;
  intensity: number;
}): EmotionResult {
  const { bodySignal, dominantThought, actionImpulse, contextTrigger, intensity } =
    params;

  if (
    dominantThought.includes("Algo ruim pode acontecer") ||
    contextTrigger.includes("futuro") ||
    actionImpulse.includes("Controlar")
  ) {
    return {
      primaryEmotion: intensity >= 8 ? "Ansiedade intensa / preocupação" : "Ansiedade / preocupação",
      secondaryEmotions: ["Medo", "Angústia", "Aflição"],
      explanation:
        "Suas respostas se aproximam de ansiedade ou preocupação. Isso costuma acontecer quando a mente tenta antecipar riscos, prever consequências ou controlar algo que ainda não aconteceu.",
    };
  }

  if (
    actionImpulse.includes("Fugir") ||
    bodySignal.includes("Coração acelerado") ||
    dominantThought.includes("Algo ruim pode acontecer")
  ) {
    return {
      primaryEmotion: "Medo",
      secondaryEmotions: ["Ansiedade", "Aflição"],
      explanation:
        "Suas respostas se aproximam de medo. O medo costuma aparecer quando a pessoa percebe ameaça, perigo ou necessidade de proteção.",
    };
  }

  if (
    bodySignal.includes("Aperto no peito") ||
    dominantThought.includes("Não sei o que está acontecendo") ||
    actionImpulse.includes("Ficar parado")
  ) {
    return {
      primaryEmotion: "Angústia",
      secondaryEmotions: ["Ansiedade", "Tristeza", "Confusão"],
      explanation:
        "Suas respostas se aproximam de angústia. A angústia costuma aparecer como um aperto interno, uma sensação difícil de explicar, às vezes sem causa clara no momento.",
    };
  }

  if (
    bodySignal.includes("Peso no corpo") ||
    actionImpulse.includes("Chorar") ||
    dominantThought.includes("Perdi algo")
  ) {
    return {
      primaryEmotion: "Tristeza",
      secondaryEmotions: ["Solidão", "Angústia", "Frustração"],
      explanation:
        "Suas respostas se aproximam de tristeza. A tristeza costuma aparecer diante de perdas, decepções, falta de sentido, saudade ou sensação de esgotamento emocional.",
    };
  }

  if (
    bodySignal.includes("Calor") ||
    actionImpulse.includes("Responder") ||
    dominantThought.includes("injusto")
  ) {
    return {
      primaryEmotion: "Raiva",
      secondaryEmotions: ["Frustração", "Mágoa"],
      explanation:
        "Suas respostas se aproximam de raiva. A raiva costuma aparecer quando a pessoa sente limite violado, injustiça, invasão ou desrespeito.",
    };
  }

  if (
    dominantThought.includes("Eu errei") ||
    actionImpulse.includes("Pedir desculpa")
  ) {
    return {
      primaryEmotion: "Culpa",
      secondaryEmotions: ["Vergonha", "Tristeza"],
      explanation:
        "Suas respostas se aproximam de culpa. A culpa costuma aparecer quando a pessoa sente que fez algo errado, feriu alguém ou deveria ter agido de outra forma.",
    };
  }

  if (
    dominantThought.includes("julgando") ||
    actionImpulse.includes("Sumir")
  ) {
    return {
      primaryEmotion: "Vergonha",
      secondaryEmotions: ["Medo", "Culpa", "Ansiedade"],
      explanation:
        "Suas respostas se aproximam de vergonha. A vergonha costuma aparecer quando existe medo de exposição, julgamento, rejeição ou humilhação.",
    };
  }

  if (
    dominantThought.includes("Queria que alguém") ||
    actionImpulse.includes("Procurar alguém")
  ) {
    return {
      primaryEmotion: "Solidão",
      secondaryEmotions: ["Tristeza", "Carência afetiva", "Angústia"],
      explanation:
        "Suas respostas se aproximam de solidão. A solidão pode aparecer quando a pessoa sente falta de presença, escuta, vínculo ou pertencimento.",
    };
  }

  return {
    primaryEmotion: "Confusão emocional",
    secondaryEmotions: ["Angústia", "Ansiedade", "Tristeza"],
    explanation:
      "Suas respostas indicam que talvez ainda não exista uma emoção dominante clara. Isso também acontece. Às vezes a pessoa percebe o incômodo antes de conseguir nomeá-lo.",
  };
}

function avaliarRisco(params: {
  intensity: number;
  selfRisk: string;
  disappearThought: string;
  primaryEmotion: string;
}): { riskLevel: RiskLevel; riskReason: string | null } {
  const { intensity, selfRisk, disappearThought, primaryEmotion } = params;

  const highRiskAnswers = [
    "Sim, tenho plano, meio ou intenção de fazer algo contra mim.",
    "Sim, tenho intenção ou plano.",
    "Sim, tenho medo de fazer algo contra mim.",
    "Sim, e estou com medo de agir.",
  ];

  const moderateRiskAnswers = [
    "Não sei, mas estou muito mal.",
    "Sim, pensei nisso, mas não tenho plano.",
    "Só passou pela cabeça, sem intenção.",
    "Sim, isso tem aparecido com frequência.",
  ];

  if (
    highRiskAnswers.includes(selfRisk) ||
    highRiskAnswers.includes(disappearThought)
  ) {
    return {
      riskLevel: "high",
      riskReason:
        "O paciente marcou resposta compatível com possível risco importante à própria segurança.",
    };
  }

  if (
    moderateRiskAnswers.includes(selfRisk) ||
    moderateRiskAnswers.includes(disappearThought) ||
    intensity >= 9 ||
    primaryEmotion.includes("Ansiedade intensa")
  ) {
    return {
      riskLevel: "moderate",
      riskReason:
        "O paciente marcou sofrimento intenso ou resposta que exige acompanhamento clínico cuidadoso.",
    };
  }

  return {
    riskLevel: "none",
    riskReason: null,
  };
}

export default function EmocoesPage() {

  const [accepted, setAccepted] = useState(false);

  const [bodySignal, setBodySignal] = useState("");
  const [dominantThought, setDominantThought] = useState("");
  const [actionImpulse, setActionImpulse] = useState("");
  const [contextTrigger, setContextTrigger] = useState("");
  const [duration, setDuration] = useState("");
  const [intensity, setIntensity] = useState(5);
  const [selfRisk, setSelfRisk] = useState("");
  const [disappearThought, setDisappearThought] = useState("");

  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState("");
  const [salvo, setSalvo] = useState(false);
  const [resultado, setResultado] = useState<EmotionResult | null>(null);
  const [riskLevel, setRiskLevel] = useState<RiskLevel>("none");

  const podeEnviar = useMemo(() => {
    return (
      accepted &&
      bodySignal &&
      dominantThought &&
      actionImpulse &&
      contextTrigger &&
      duration &&
      selfRisk &&
      disappearThought
    );
  }, [
    accepted,
    bodySignal,
    dominantThought,
    actionImpulse,
    contextTrigger,
    duration,
    selfRisk,
    disappearThought,
  ]);

  async function buscarTerapeutaVinculado(patientId: string) {
    const { data, error } = await supabase
      .from("therapist_patient_links")
      .select("therapist_id")
      .eq("patient_id", patientId)
      .in("status", ["active", "ativo"])
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error) {
      console.error("Erro ao buscar terapeuta vinculado:", error);
      return null;
    }

    return data?.therapist_id ?? null;
  }

  async function enviarPushAlertaClinico(params: {
    therapistId: string;
    riskLevel: RiskLevel;
  }) {
    try {
      const { data: sessaoAtual } = await supabase.auth.getSession();
  
      const token = sessaoAtual.session?.access_token || "";
  
      if (!token) {
        console.error("Push bloqueado: sessão sem token de acesso.");
        return false;
      }
  
      const response = await fetch("/api/push/send", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userId: params.therapistId,
          title:
  params.riskLevel === "high"
    ? "Ponto de atenção importante no VPP"
    : "Ponto de atenção no VPP",
    message:
    params.riskLevel === "high"
      ? "Um paciente vinculado registrou respostas que merecem atenção profissional. Acesse o painel clínico para avaliar o contexto."
      : "Um paciente vinculado registrou sofrimento emocional intenso. Acesse o painel clínico para acompanhar.",   
          url: "/clinico/painel",
          eventType: "generic",
        }),
      });
  
      const resposta = await response.json().catch(() => null);
  
      if (!response.ok) {
        console.error("Erro ao enviar push de alerta clínico:", resposta);
        return false;
      }
  
      if (resposta?.sent === false) {
        console.warn("Push não enviado:", resposta);
        return false;
      }
  
      return true;
    } catch (error) {
      console.error("Erro inesperado ao enviar push de alerta clínico:", error);
      return false;
    }
  }

  async function handleSubmit() {
    setErro("");
    setSalvo(false);
    setResultado(null);
    setRiskLevel("none");

    if (!podeEnviar) {
      setErro("Preencha todas as respostas antes de continuar.");
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        setErro("Não foi possível identificar sua sessão. Faça login novamente.");
        return;
      }

      const result = analisarResultado({
        bodySignal,
        dominantThought,
        actionImpulse,
        contextTrigger,
        intensity,
      });

      const risk = avaliarRisco({
        intensity,
        selfRisk,
        disappearThought,
        primaryEmotion: result.primaryEmotion,
      });

      const therapistId = await buscarTerapeutaVinculado(user.id);

      const { data: checkin, error: checkinError } = await supabase
        .from("emotional_checkins")
        .insert({
          patient_id: user.id,
          therapist_id: therapistId,
          primary_emotion: result.primaryEmotion,
          secondary_emotions: result.secondaryEmotions,
          body_signal: bodySignal,
          dominant_thought: dominantThought,
          action_impulse: actionImpulse,
          context_trigger: contextTrigger,
          intensity,
          duration,
          risk_level: risk.riskLevel,
          risk_reason: risk.riskReason,
        })
        .select("id")
        .single();

      if (checkinError) {
        console.error("Erro ao salvar leitura emocional:", checkinError);
        setErro("Não foi possível salvar sua leitura emocional.");
        return;
      }

      if (therapistId && risk.riskLevel !== "none") {
        const { data: alertaCriado, error: alertError } = await supabase
          .from("clinical_risk_alerts")
          .insert({
            patient_id: user.id,
            therapist_id: therapistId,
            emotional_checkin_id: checkin.id,
            risk_level: risk.riskLevel,
            risk_reason:
              risk.riskReason ??
              "O paciente registrou sofrimento emocional que exige atenção clínica.",
            patient_notified: true,
            therapist_push_sent: false,
            status: "new",
          })
          .select("id")
          .single();
      
        if (alertError) {
          console.error("Erro ao criar alerta clínico:", alertError);
        }
      
        if (alertaCriado?.id) {
          const pushEnviado = await enviarPushAlertaClinico({
            therapistId,
            riskLevel: risk.riskLevel,
          });
      
          if (pushEnviado) {
            const { error: updatePushError } = await supabase
              .from("clinical_risk_alerts")
              .update({
                therapist_push_sent: true,
              })
              .eq("id", alertaCriado.id);
      
            if (updatePushError) {
              console.error(
                "Erro ao atualizar therapist_push_sent do alerta clínico:",
                updatePushError
              );
            }
          }
        }
      } 

      setResultado(result);
      setRiskLevel(risk.riskLevel);
      setSalvo(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#F7F3EC] px-4 py-6 text-[#2F2A24]">
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-5">
        <div className="flex flex-col gap-3 rounded-3xl bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <ClinicalDisclaimer className="mt-4" />  
  <Link
    href="/painel"
    className="inline-flex w-fit items-center justify-center rounded-full border border-[#D8C7B1] bg-white px-4 py-2 text-sm text-[#5F564C] transition hover:bg-[#FFF8EE]"
  >
    ← Voltar ao painel
  </Link>

  <Link
    href="/painel/emocoes/historico"
    className="inline-flex w-fit items-center justify-center rounded-full bg-[#2F2A24] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
  >
    Ver meu histórico emocional
  </Link>
</div>

          <div>
            <p className="text-sm font-medium text-[#8A7A68]">
              Leitura emocional do momento
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-[#2F2A24]">
              O que estou sentindo agora?
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-[#5F564C]">
              Responda escolhendo a opção mais parecida com o que você sente
              neste momento. Esta ferramenta não faz diagnóstico. Ela ajuda você
              a nomear melhor sua experiência emocional.
            </p>
          </div>
        </div>

        <section className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold text-[#2F2A24]">
            Antes de começar
          </h2>

          <div className="mt-3 rounded-2xl bg-[#FFF8EE] p-4 text-sm leading-relaxed text-[#5F564C]">
            <p>
              Esta ferramenta ajuda você a identificar o que está sentindo, mas
              não substitui atendimento profissional. Algumas respostas podem
              indicar sofrimento intenso ou possível risco à sua segurança.
            </p>

            <p className="mt-3">
              Se isso acontecer, seu terapeuta vinculado poderá ser avisado pelo
              VPP para acompanhar você com mais cuidado. Em situação de risco, o
              terapeuta poderá avaliar a necessidade de contato direto,
              acionamento da pessoa de confiança informada por você ou orientação
              para serviço de emergência.
            </p>
          </div>

          <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-[#E5DDD2] bg-[#FAFAFA] p-4 text-sm text-[#5F564C]">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(event) => setAccepted(event.target.checked)}
              className="mt-1"
            />
            <span>
              Entendi que, se minhas respostas indicarem risco importante, meu
              terapeuta vinculado poderá ser avisado para cuidado e orientação.
            </span>
          </label>
        </section>

        <section className="rounded-3xl bg-white p-5 shadow-sm">
          <div className="space-y-5">
            <QuestionSelect
              title="1. Como isso aparece no seu corpo?"
              value={bodySignal}
              onChange={setBodySignal}
              options={bodyOptions}
            />

            <QuestionSelect
              title="2. Qual pensamento mais combina com esse momento?"
              value={dominantThought}
              onChange={setDominantThought}
              options={thoughtOptions}
            />

            <QuestionSelect
              title="3. Qual vontade aparece junto?"
              value={actionImpulse}
              onChange={setActionImpulse}
              options={impulseOptions}
            />

            <QuestionSelect
              title="4. Isso parece estar ligado a quê?"
              value={contextTrigger}
              onChange={setContextTrigger}
              options={contextOptions}
            />

            <div>
              <label className="text-sm font-semibold text-[#2F2A24]">
                5. Intensidade agora: {intensity}/10
              </label>
              <input
                type="range"
                min={0}
                max={10}
                value={intensity}
                onChange={(event) => setIntensity(Number(event.target.value))}
                className="mt-3 w-full"
              />
              <div className="mt-1 flex justify-between text-xs text-[#8A7A68]">
                <span>Leve</span>
                <span>Moderado</span>
                <span>Muito intenso</span>
              </div>
            </div>

            <QuestionSelect
              title="6. Há quanto tempo isso está presente?"
              value={duration}
              onChange={setDuration}
              options={durationOptions}
            />

            <div className="rounded-2xl border border-[#E8C7C0] bg-[#FFF8EE] p-4">
              <h3 className="text-sm font-semibold text-[#2F2A24]">
                Perguntas de segurança emocional
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-[#5F564C]">
                Responda com sinceridade. Essas perguntas existem para cuidado,
                não para julgamento.
              </p>

              <div className="mt-4 space-y-4">
                <QuestionSelect
                  title="7. Em algum momento agora, você sente que pode fazer mal a si mesmo ou que não está seguro consigo?"
                  value={selfRisk}
                  onChange={setSelfRisk}
                  options={selfRiskOptions}
                />

                <QuestionSelect
                  title="8. Você sente vontade de desaparecer, morrer ou não continuar vivendo?"
                  value={disappearThought}
                  onChange={setDisappearThought}
                  options={disappearOptions}
                />
              </div>
            </div>

            <div className="rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4 text-xs leading-relaxed text-[#5F564C]">
  <p>
    Ao salvar este registro, você compreende que ele será usado como apoio à
    reflexão emocional e poderá ser acessado pelo terapeuta vinculado, quando
    houver vínculo ativo, para auxiliar o acompanhamento clínico.
  </p>

  <p className="mt-2">
    Este registro não representa diagnóstico e não substitui atendimento
    profissional.
  </p>
</div>

            {erro && (
              <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                {erro}
              </div>
            )}

            <button
              type="button"
              onClick={handleSubmit}
              disabled={!podeEnviar || loading}
              className="w-full rounded-2xl bg-[#2F2A24] px-5 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Organizando..." : "Ver leitura emocional"}
            </button>
          </div>
        </section>

        {resultado && salvo && (
          <section className="rounded-3xl border border-[#D8C7B1] bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-[#8A7A68]">
              Resultado orientativo
            </p>

            <h2 className="mt-1 text-2xl font-semibold text-[#2F2A24]">
              {resultado.primaryEmotion}
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-[#5F564C]">
              {resultado.explanation}
            </p>

            {resultado.secondaryEmotions.length > 0 && (
              <div className="mt-4 rounded-2xl bg-[#F7F3EC] p-4">
                <p className="text-sm font-semibold text-[#2F2A24]">
                  Emoções próximas:
                </p>
                <p className="mt-1 text-sm text-[#5F564C]">
                  {resultado.secondaryEmotions.join(", ")}
                </p>
              </div>
            )}

            {riskLevel !== "none" && (
              <div className="mt-4 rounded-2xl border border-[#E8C7C0] bg-red-50 p-4 text-sm leading-relaxed text-red-800">
                <p className="font-semibold">
                Suas respostas sugerem um ponto que merece atenção e pode ser levado ao terapeuta.
                </p>
                <p className="mt-2">
                  Isso não é um diagnóstico, mas é importante não lidar com esse
                  momento sozinho. Seu terapeuta vinculado poderá ser avisado
                  para acompanhar este registro.
                </p>
                <p className="mt-2">
                  Se você estiver em perigo imediato, procure uma pessoa de
                  confiança, um serviço de emergência ou ligue 188 para o CVV.
                </p>
              </div>
            )}

            {riskLevel === "none" && (
              <div className="mt-4 rounded-2xl bg-[#FFF8EE] p-4 text-sm leading-relaxed text-[#5F564C]">
                Este resultado não define quem você é. Ele apenas ajuda a nomear
                o que parece estar mais presente neste momento.
              </div>
            )}

<div className="mt-5 flex flex-col gap-3 sm:flex-row">
  <Link
    href="/painel/emocoes/historico"
    className="inline-flex w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:opacity-95"
  >
    Ver meu histórico emocional
  </Link>

  <Link
    href="/painel"
    className="inline-flex w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 py-3 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE]"
  >
    Voltar ao painel
  </Link>
</div> 
          </section>
        )}
      </div>
    </main>
  );
}

function QuestionSelect({
  title,
  value,
  onChange,
  options,
}: {
  title: string;
  value: string;
  onChange: (value: string) => void;
  options: string[];
}) {
  return (
    <div>
      <label className="text-sm font-semibold text-[#2F2A24]">{title}</label>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-2 w-full rounded-2xl border border-[#D8C7B1] bg-white px-4 py-3 text-sm text-[#2F2A24] outline-none focus:border-[#2F2A24]"
      >
        <option value="">Escolha a opção mais parecida</option>
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </div>
  );
}