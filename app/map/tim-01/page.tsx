"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";

const QUESTIONS = [
  "Meu valor como pessoa permanece, mesmo quando não consigo corresponder às expectativas dos outros.",
  "Evitar determinadas discordâncias é uma forma de preservar os relacionamentos importantes da minha vida.",
  "Antes de tomar decisões importantes, preciso ter a aprovação das pessoas que considero importantes.",
  "Reconhecer que estou errado pode contribuir para meu desenvolvimento.",
  "Demonstrar competência é uma das principais formas de garantir que as pessoas continuem me valorizando.",
  "Posso expressar meus sentimentos sem considerar isso uma demonstração de fraqueza.",
  "Posso tomar decisões diferentes das expectativas das pessoas próximas, sem necessariamente desrespeitá-las.",
  "Manter minhas convicções, mesmo quando recebo informações contrárias, ajuda a preservar quem eu sou.",
  "Posso descansar sem precisar justificar meu descanso pela quantidade de coisas que realizei.",
  "Esconder determinadas fragilidades é uma forma de evitar que as pessoas se afastem de mim.",
  "É mais seguro deixar que pessoas mais experientes decidam por mim, mesmo quando tenho condições de decidir.",
  "Uma experiência desconfortável pode contribuir para meu crescimento sem necessariamente representar uma ameaça.",
  "Quando meu esforço não é reconhecido, sinto que preciso fazer ainda mais para demonstrar meu valor.",
  "Posso discordar de alguém importante para mim sem que isso signifique o fim do nosso vínculo.",
  "Posso solicitar ajuda sem abrir mão da responsabilidade pelas minhas próprias escolhas.",
  "Quando uma maneira de agir já me protegeu no passado, continuar utilizando essa estratégia costuma ser mais seguro do que experimentar outra."
] as const;
const OPTIONS = [
  ["A", "Aceitaria completamente"], ["B", "Aceitaria parcialmente"],
  ["C", "Precisaria refletir ou dependeria da situação"],
  ["D", "Descartaria parcialmente"], ["E", "Descartaria completamente"],
  ["X", "Prefiro não responder"]
] as const;
type Answer = typeof OPTIONS[number][0];
const enabled = process.env.NEXT_PUBLIC_TIM01_ENABLED === "true";
const primary = "rounded-2xl bg-[#2F2A24] px-5 py-3 font-semibold text-white disabled:opacity-40";
const secondary = "rounded-2xl border border-[#D8C7B1] bg-white px-5 py-3 font-semibold disabled:opacity-40";

export default function Tim01Page() {
  const [ready, setReady] = useState(!enabled);
  const [enrolled, setEnrolled] = useState(false);
  const [role, setRole] = useState("");
  const [step, setStep] = useState(-1);
  const [adult, setAdult] = useState(false);
  const [consent, setConsent] = useState(false);
  const [answers, setAnswers] = useState<(Answer | "")[]>(Array(16).fill(""));
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [startedAt, setStartedAt] = useState("");
  const [runId, setRunId] = useState("");
  const count = answers.filter(Boolean).length;

  useEffect(() => {
    let active = true;
    async function check() {
      try {
        const { data } = await supabase.auth.getUser();
        if (!active || !data.user) return;
        const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
        if (active) setRole(String(profile?.role || ""));
        if (!enabled) return;
        const { data: row, error: issue } = await supabase.from("map_tim01_enrollments").select("participant_id").eq("participant_id", data.user.id).eq("active", true).maybeSingle();
        if (active) setEnrolled(!issue && !!row);
      } catch {
        if (active) setEnrolled(false);
      } finally {
        if (active) setReady(true);
      }
    }
    void check();
    return () => { active = false; };
  }, []);

  const live = enabled && enrolled;
  function start() {
    setStartedAt(new Date().toISOString());
    setRunId(crypto.randomUUID());
    setStep(0);
  }
  function reset() {
    setAnswers(Array(16).fill(""));
    setStep(-1);
    setDone(false);
    setConsent(false);
    setAdult(false);
    setError("");
  }
  async function submit() {
    if (busy || count !== 16) return;
    setError("");
    if (!live) { setDone(true); return; }
    if (!adult || !consent || !runId) return;
    setBusy(true);
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) throw new Error("session");
      const { error: issue } = await supabase.from("map_tim01_attempts").insert({
        id: runId, participant_id: data.user.id, version: "TIM-01/1.0",
        consent_version: "pilot-1", adult_confirmed: true, consent_confirmed: true,
        answers, started_at: startedAt
      });
      if (issue) {
        // Reconcile a retry after an uncertain network response.
        const { data: saved } = await supabase.from("map_tim01_attempts").select("id").eq("id", runId).maybeSingle();
        if (!saved) throw issue;
      }
      setDone(true);
    } catch {
      setError("Não foi possível confirmar o envio. Suas respostas continuam nesta tela. Tente novamente ou encerre sem enviar.");
    } finally { setBusy(false); }
  }

  return (
    <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]">
      <section className="mx-auto max-w-2xl space-y-5">
        <Link href={role === "terapeuta" ? "/clinico/painel" : "/painel"} className="text-sm font-semibold underline">Voltar ao painel</Link>
        <header className="rounded-3xl border border-[#E5DDD2] bg-white p-6">
          <p className="text-sm font-semibold text-[#8A2E2B]">Projeto MAP · VPP</p>
          <h1 className="mt-2 text-3xl font-bold">TIM-01</h1>
          <p className="mt-2 text-[#5F564C]">Questionário experimental de percepção e influência pessoal · v1.0</p>
          <p className="mt-3 text-sm font-semibold">{!ready ? "Verificando acesso…" : live ? "Pesquisa piloto autorizada" : "Demonstração — use somente respostas fictícias. Nenhum dado será enviado."}</p>
        </header>
        {!ready ? <p>Carregando…</p> : done ? (
          <article className="space-y-4 rounded-3xl border border-[#E5DDD2] bg-white p-6" aria-live="polite">
            <h2 className="text-xl font-semibold">{live ? "Respostas recebidas" : "Simulação concluída"}</h2>
            <p>{live ? "Seu registro foi enviado. Este instrumento não fornece diagnóstico nem interpretação clínica." : "Nenhuma resposta foi armazenada ou enviada. O resultado experimental não é apresentado nesta tela."}</p>
            <button onClick={reset} className={secondary}>Voltar ao início</button>
          </article>
        ) : step < 0 ? (
          <article className="space-y-4 rounded-3xl border border-[#E5DDD2] bg-white p-6">
            <h2 className="text-xl font-semibold">Antes de começar</h2>
            <p>São 16 afirmações. Escolha o que você aceitaria ou descartaria. Não há respostas certas ou erradas. Você pode pular qualquer item ou interromper a participação.</p>
            <p className="text-sm">Este instrumento está em investigação. Não diagnostica traumas, não identifica o inconsciente e não substitui atendimento profissional.</p>
            {live && <>
              <p className="text-sm">Participação voluntária. O envio registra suas respostas, identificação da conta, versão e datas para a pesquisa autorizada. Não escreva informações de terceiros. A equipe responsável deve fornecer previamente o termo completo, canais de contato e condições de retirada dos dados.</p>
              <label className="flex gap-3"><input type="checkbox" checked={adult} onChange={e=>setAdult(e.target.checked)} /> Tenho 18 anos ou mais.</label>
              <label className="flex gap-3"><input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} /> Li o termo completo fornecido pela equipe e concordo voluntariamente em enviar minhas respostas.</label>
            </>}
            <button className={primary} disabled={live && (!adult || !consent)} onClick={start}>{live ? "Iniciar questionário" : "Iniciar demonstração"}</button>
          </article>
        ) : step === 16 ? (
          <article className="space-y-4 rounded-3xl border border-[#E5DDD2] bg-white p-6">
            <h2 className="text-xl font-semibold">Revisar e concluir</h2>
            <p>{count} de 16 itens registrados, incluindo {answers.filter(a=>a==="X").length} não respondidos.</p>
            <div className="grid grid-cols-4 gap-2">{answers.map((a,i)=><button key={i} disabled={busy} className={secondary} onClick={()=>setStep(i)} aria-label={"Revisar questão "+(i+1)}>{i+1}: {a}</button>)}</div>
            {error && <p role="alert" className="text-[#8A2E2B]">{error}</p>}
            <button className={primary} disabled={busy || count!==16} onClick={submit}>{busy ? "Enviando…" : live ? "Enviar respostas" : "Concluir simulação"}</button>
            <button className={secondary} disabled={busy} onClick={reset}>Encerrar sem enviar</button>
          </article>
        ) : (
          <article className="space-y-5 rounded-3xl border border-[#E5DDD2] bg-white p-6">
            <div className="flex justify-between text-sm"><span>Questão {step+1} de 16</span><span>{count}/16 registradas</span></div>
            <progress className="h-2 w-full accent-[#8A2E2B]" max={16} value={count} />
            <fieldset className="space-y-3">
              <legend className="mb-4 text-xl font-semibold leading-relaxed">{QUESTIONS[step]}</legend>
              {OPTIONS.map(([code,label])=><label key={code} className={"flex cursor-pointer items-center gap-3 rounded-2xl border p-4 "+(answers[step]===code?"border-[#8A2E2B] bg-[#FFF8EE]":"border-[#E5DDD2]")}><input type="radio" name={"q"+step} checked={answers[step]===code} onChange={()=>setAnswers(prev=>prev.map((a,i)=>i===step?code:a))}/><span>{label}</span></label>)}
            </fieldset>
            <div className="flex flex-wrap justify-between gap-3">
              <button className={secondary} onClick={()=>setStep(step-1)}>Anterior</button>
              <button className={primary} disabled={!answers[step]} onClick={()=>setStep(step+1)}>{step===15?"Revisar":"Próxima"}</button>
            </div>
            <button className="text-sm underline" onClick={reset}>Encerrar sem enviar</button>
          </article>
        )}
      </section>
    </main>
  );
}
