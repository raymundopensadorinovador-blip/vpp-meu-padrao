"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

type RegistroEmocional = {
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

function nomeRisco(riskLevel: string) {
  if (riskLevel === "high") return "Atenção importante";
  if (riskLevel === "moderate") return "Ponto de atenção";
  return "Sem ponto de atenção";
}

function classeRisco(riskLevel: string) {
  if (riskLevel === "high") {
    return "border-[#E8C7C0] bg-red-50 text-[#9A4A3F]";
  }

  if (riskLevel === "moderate") {
    return "border-amber-200 bg-amber-50/80 text-amber-700";
  }

  return "border-[#D8C7B1] bg-[#F7F3EC] text-[#5F564C]";
}

export default function HistoricoEmocionalPage() {
  const router = useRouter();

  const [carregando, setCarregando] = useState(true);
  const [registros, setRegistros] = useState<RegistroEmocional[]>([]);
  const [erro, setErro] = useState("");

  useEffect(() => {
    async function carregarRegistros() {
      setErro("");

      const { data: usuarioAtual, error: erroUsuario } =
        await supabase.auth.getUser();

      if (erroUsuario || !usuarioAtual.user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("emotional_checkins")
        .select(
          "id, primary_emotion, secondary_emotions, body_signal, dominant_thought, action_impulse, context_trigger, intensity, duration, risk_level, risk_reason, created_at"
        )
        .eq("patient_id", usuarioAtual.user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("ERRO AO BUSCAR HISTÓRICO EMOCIONAL:", error);
        setErro("Não foi possível carregar seu histórico emocional.");
        setRegistros([]);
        setCarregando(false);
        return;
      }

      setRegistros((data || []) as RegistroEmocional[]);
      setCarregando(false);
    }

    carregarRegistros();
  }, [router]);

  const ultimaLeitura = useMemo(() => {
    return registros[0] || null;
  }, [registros]);

  const emocoesRecorrentes = useMemo<ItemResumo[]>(() => {
    return contarOcorrencias(
      registros.map((registro) => registro.primary_emotion)
    ).slice(0, 3);
  }, [registros]);

  const intensidadeMedia = useMemo(() => {
    if (registros.length === 0) return 0;

    return Math.round(
      registros.reduce(
        (soma, registro) => soma + Number(registro.intensity || 0),
        0
      ) / registros.length
    );
  }, [registros]);

  const totalComAtencao = useMemo(() => {
    return registros.filter((registro) => registro.risk_level !== "none")
      .length;
  }, [registros]);

  if (carregando) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F7F3EC] px-4 text-[#2F2A24]">
        <div className="w-full max-w-md rounded-3xl border border-[#E5DDD2] bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-medium text-[#8A2E2B]">
            Histórico emocional
          </p>

          <h1 className="mt-3 text-2xl font-semibold">
            Carregando registros...
          </h1>

          <p className="mt-3 text-sm leading-6 text-[#5F564C]">
            Estamos buscando suas leituras emocionais registradas.
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#F7F3EC] px-4 py-6 text-[#2F2A24] sm:px-6 lg:px-8">
      <section className="mx-auto w-full max-w-5xl">
        <header className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="min-w-0">
              <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
                Histórico emocional
              </p>

              <h1 className="break-words text-2xl font-semibold tracking-tight text-[#2F2A24] sm:text-3xl [overflow-wrap:anywhere]">
                Minhas leituras emocionais
              </h1>

              <p className="mt-3 max-w-3xl text-sm leading-6 text-[#5F564C]">
                Aqui ficam guardadas as leituras feitas em “O que estou sentindo
                agora?”. Elas não são diagnóstico. São registros para ajudar
                você a observar emoções, intensidade, repetição e contexto ao
                longo do tempo.
              </p>
            </div>

            <div className="flex w-full flex-col gap-3 sm:w-auto">
              <Link
                href="/painel/emocoes"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl bg-[#2F2A24] px-5 text-sm font-semibold text-white shadow-sm transition hover:opacity-95 sm:w-auto"
              >
                Nova leitura emocional
              </Link>

              <Link
                href="/painel"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-[#D8C7B1] bg-white px-5 text-sm font-semibold text-[#5F564C] shadow-sm transition hover:bg-[#FFF8EE] sm:w-auto"
              >
                Voltar ao painel
              </Link>
            </div>
          </div>
        </header>

        {erro && (
          <div className="mb-6 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm leading-6 text-red-700">
            {erro}
          </div>
        )}

        <section className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-[#8A7A68]">
              Total de leituras
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#2F2A24]">
              {registros.length}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              Registros emocionais salvos.
            </p>
          </article>

          <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-[#8A7A68]">
              Intensidade média
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#2F2A24]">
              {intensidadeMedia > 0 ? `${intensidadeMedia}/10` : "—"}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              Média dos registros feitos.
            </p>
          </article>

          <article className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-[#8A7A68]">
              Última emoção
            </p>

            <p className="mt-3 break-words text-lg font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
              {ultimaLeitura?.primary_emotion || "Sem registros"}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
              {ultimaLeitura
                ? formatarDataHora(ultimaLeitura.created_at)
                : "Faça uma leitura para começar."}
            </p>
          </article>

          <article className="rounded-3xl border border-[#E8C7C0] bg-red-50/60 p-5 shadow-sm">
            <p className="text-sm font-medium text-[#9A4A3F]">
            Pontos de atenção
            </p>

            <p className="mt-3 text-3xl font-semibold text-[#2F2A24]">
              {totalComAtencao}
            </p>

            <p className="mt-2 text-sm leading-6 text-[#5F564C]">
            Leituras que sugeriram sofrimento intenso ou necessidade de cuidado.
            </p>
          </article>
        </section>

        <section className="mb-6 rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
              Emoções recorrentes
            </p>

            <h2 className="text-xl font-semibold text-[#2F2A24]">
              O que apareceu mais vezes
            </h2>

            <p className="mt-3 text-sm leading-6 text-[#5F564C]">
              Esta leitura considera apenas os registros feitos por você. Ela
              ajuda a perceber repetição emocional, sem transformar isso em
              rótulo fixo.
            </p>
          </div>

          {emocoesRecorrentes.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
              <p className="text-sm font-medium text-[#2F2A24]">
                Ainda não há dados suficientes.
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                Quando você fizer algumas leituras emocionais, as emoções mais
                recorrentes aparecerão aqui.
              </p>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3">
              {emocoesRecorrentes.map((item) => (
                <div
                  key={item.nome}
                  className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4"
                >
                  <p className="break-words text-sm font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
                    {item.nome}
                  </p>

                  <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                    Apareceu {item.total} vez(es).
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border border-[#E5DDD2] bg-white p-5 shadow-sm sm:p-7">
          <div className="mb-5">
            <p className="mb-2 text-sm font-medium text-[#8A2E2B]">
              Registros
            </p>

            <h2 className="text-xl font-semibold text-[#2F2A24]">
              Histórico completo
            </h2>
          </div>

          {registros.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-[#D8C7B1] bg-[#F7F3EC] p-5">
              <p className="text-sm font-medium text-[#2F2A24]">
                Nenhuma leitura emocional registrada.
              </p>

              <p className="mt-2 text-sm leading-6 text-[#5F564C]">
                Use a área “O que estou sentindo agora?” para salvar sua
                primeira leitura emocional.
              </p>
            </div>
          ) : (
            <div className="max-h-[720px] overflow-y-auto pr-1">
              <div className="space-y-3">
                {registros.map((registro) => (
                  <article
                    key={registro.id}
                    className="rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4"
                  >
                    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div className="min-w-0">
                        <p className="break-words text-base font-semibold text-[#2F2A24] [overflow-wrap:anywhere]">
                          {registro.primary_emotion}
                        </p>

                        <p className="mt-1 text-xs text-[#8A7A68]">
                          {formatarDataHora(registro.created_at)}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 sm:justify-end">
                        <span className="rounded-2xl border border-red-200 bg-red-50/70 px-3 py-2 text-xs font-semibold text-red-700">
                          {registro.intensity}/10
                        </span>

                        <span
                          className={`rounded-2xl border px-3 py-2 text-xs font-semibold ${classeRisco(
                            registro.risk_level
                          )}`}
                        >
                          {nomeRisco(registro.risk_level)}
                        </span>
                      </div>
                    </div>

                    {registro.secondary_emotions &&
                      registro.secondary_emotions.length > 0 && (
                        <div className="mb-3 flex flex-wrap gap-2">
                          {registro.secondary_emotions.map((emocao) => (
                            <span
                              key={`${registro.id}-${emocao}`}
                              className="rounded-2xl border border-[#D8C7B1] bg-white px-3 py-2 text-xs font-semibold text-[#5F564C]"
                            >
                              {emocao}
                            </span>
                          ))}
                        </div>
                      )}

                    <div className="grid gap-3 md:grid-cols-2">
                      <div className="rounded-2xl bg-white p-3">
                        <p className="text-xs font-medium text-[#8A7A68]">
                          Corpo
                        </p>

                        <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                          {registro.body_signal || "Não informado"}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white p-3">
                        <p className="text-xs font-medium text-[#8A7A68]">
                          Pensamento dominante
                        </p>

                        <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                          {registro.dominant_thought || "Não informado"}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white p-3">
                        <p className="text-xs font-medium text-[#8A7A68]">
                          Vontade/impulso
                        </p>

                        <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                          {registro.action_impulse || "Não informado"}
                        </p>
                      </div>

                      <div className="rounded-2xl bg-white p-3">
                        <p className="text-xs font-medium text-[#8A7A68]">
                          Contexto percebido
                        </p>

                        <p className="mt-1 break-words text-sm leading-6 text-[#5F564C] [overflow-wrap:anywhere]">
                          {registro.context_trigger || "Não informado"}
                        </p>
                      </div>
                    </div>

                    {registro.duration && (
                      <div className="mt-3 rounded-2xl bg-white p-3">
                        <p className="text-xs font-medium text-[#8A7A68]">
                          Duração percebida
                        </p>

                        <p className="mt-1 text-sm leading-6 text-[#5F564C]">
                          {registro.duration}
                        </p>
                      </div>
                    )}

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
          )}
        </section>
      </section>
    </main>
  );
}