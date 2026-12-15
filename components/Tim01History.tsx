"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { QUESTIONS, OPTIONS } from "@/lib/tim01-items";
import { Tim01ResponseSummary, Tim01ClinicalResult, DEMO_DOMAINS, type Tim01Prediction } from "@/components/Tim01Results";

import { Tim01Observation, Tim01Audit } from "@/components/Tim01Audit";
import MapFunctional from "@/components/MapFunctional";
import MapRetrospective from "@/components/MapRetrospective";
import MapPrf from "@/components/MapPrf";
import MapRfvPlan from "@/components/MapRfvPlan";

type Attempt = { id: string; version: string; submitted_at: string; answers: string[]; share_with_linked_therapists: boolean };
type Props = { patientId?: string };
const enabled = process.env.NEXT_PUBLIC_TIM01_ENABLED === "true";
const columns = "id,version,submitted_at,answers,share_with_linked_therapists";

export default function Tim01History({patientId}: Props) {
  const [rows,setRows] = useState<Attempt[]>([]);
  const [predictions,setPredictions] = useState<Tim01Prediction[]>([]);
  const [analysisError,setAnalysisError] = useState(false);
  const [status,setStatus] = useState("Carregando…");
  const [ready,setReady] = useState(false);
  const [busy,setBusy] = useState("");
  const [notice,setNotice] = useState("");
  const [uid,setUid] = useState("");
  const clinical = !!patientId;
  const back = clinical ? "/clinico/pacientes/" + patientId : "/map/tim-01";
  useEffect(() => {
    let active = true;
    setRows([]);
    setPredictions([]);
    setAnalysisError(false);
    setReady(false);
    setStatus("Carregando…");
    async function load() {
      try {
        
        const {data,error} = await supabase.auth.getUser();
        if(error || !data.user) { if(active) setStatus("Entre na sua conta para consultar o histórico."); return; }
        const userId = data.user.id;
        if (clinical) {
          const {data: linked,error: linkError} = await supabase.rpc("get_linked_patients_for_therapist");
          if(linkError || !Array.isArray(linked) || !linked.some((p: {patient_id: string})=>p.patient_id===patientId)) {
            if(active) setStatus("Não foi possível confirmar um vínculo clínico ativo.");
            return;
          }
        }
        if (!enabled) { if(active) {setReady(true);setStatus("Módulo em demonstração. Não há coleta de dados reais.");} return; }
        let query = supabase.from("map_tim01_attempts").select(columns).eq("participant_id",patientId || userId);
        if (clinical) query = query.eq("share_with_linked_therapists",true);
        const {data: attempts,error: issue} = await query.order("submitted_at",{ascending:false});
        if(issue) throw issue;
        if(clinical && attempts?.length) {
          const {data: scores,error: scoreIssue} = await supabase.from("map_tim01_predictions").select("attempt_id,rule_version,calculated_at,domains").in("attempt_id",attempts.map(a=>a.id));
          if(active){setAnalysisError(!!scoreIssue);setPredictions((scores||[]) as Tim01Prediction[]);}
        }
        if(active){setRows((attempts||[]) as Attempt[]);setUid(userId);setReady(true);setStatus("");}
      } catch { if(active) setStatus("Não foi possível carregar os registros. Confira a conexão ou tente novamente."); }
    }
    void load();
    return ()=>{active=false;};
  },[patientId,clinical]);
  async function revoke(id: string) {
    if(clinical || !uid || busy || !window.confirm("Revogar a autorização de consulta clínica desta resposta?")) return;
    setBusy(id);setNotice("");
    try {
      const {data,error} = await supabase.from("map_tim01_attempts").update({share_with_linked_therapists:false}).eq("id",id).eq("participant_id",uid).select("id").single();
      if(error || !data) throw new Error("update");
      setRows(prev=>prev.map(r=>r.id===id?{...r,share_with_linked_therapists:false}:r));
      setNotice("Autorização revogada. A consulta futura pelo terapeuta deixa de estar disponível.");
    } catch { setNotice("Não foi possível confirmar a revogação. Tente novamente."); }
    finally {setBusy("");}
  }
  return (
    <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]">
      <section className="mx-auto max-w-3xl space-y-5">
        <Link href={back} className="text-sm font-semibold underline">Voltar</Link>
        <header className="rounded-3xl border border-[#E5DDD2] bg-white p-6">
          <p className="text-sm font-semibold text-[#8A2E2B]">Projeto MAP · TIM-01</p>
          <h1 className="mt-2 text-2xl font-bold">{clinical?"Respostas compartilhadas pelo paciente":"Meu histórico"}</h1>
          <p className="mt-2 text-sm text-[#5F564C]">Respostas declaradas, sem diagnóstico, inferência automática de trauma ou conclusão sobre o inconsciente. O gabarito experimental não é exibido.</p>
        </header>
        {status && <p role="status" className="rounded-2xl bg-white p-4">{status}</p>}
        {notice && <p role="status" className="rounded-2xl bg-white p-4">{notice}</p>}
        {ready && clinical && !enabled && <><Tim01ClinicalResult domains={DEMO_DOMAINS} version="TIM-01-score/1.0" demo/><Tim01Audit demo/><MapFunctional demo/><MapRetrospective demo/><MapPrf demo/><MapRfvPlan clinical demo/></>}
        {analysisError && <p role="alert" className="rounded-2xl bg-white p-4">Não foi possível consultar as previsões. As respostas continuam disponíveis.</p>}
        {ready && !rows.length && <p className="rounded-2xl bg-white p-4">{clinical?"Nenhum registro compartilhado disponível.":"Nenhuma resposta enviada."}</p>}
        {ready && rows.map(r=>(
          <details key={r.id} className="rounded-3xl border border-[#E5DDD2] bg-white p-5">
            <summary className="cursor-pointer font-semibold">{new Date(r.submitted_at).toLocaleString("pt-BR")} · {r.version}</summary>
            <p className="mt-3 text-sm">{r.answers.filter(a=>a!=="X").length} de 16 itens respondidos.</p>
            {!clinical && <div className="my-3 space-y-2">
              <p className="text-sm">Consulta clínica: {r.share_with_linked_therapists?"Autorizada para terapeutas com vínculo ativo":"Não autorizada"}</p>
              {r.share_with_linked_therapists && <button disabled={!!busy} onClick={()=>void revoke(r.id)} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm font-semibold disabled:opacity-40">{busy===r.id?"Revogando…":"Revogar autorização"}</button>}
            </div>}
            {r.version==="TIM-01/1.0" && r.answers.length===16 && <Tim01ResponseSummary answers={r.answers}/>}
            {clinical && predictions.filter(p=>p.attempt_id===r.id).map(p=><Tim01ClinicalResult key={p.attempt_id} domains={p.domains} version={p.rule_version} date={p.calculated_at}/>)}
            {clinical ? <><Tim01Audit attemptId={r.id}/><MapFunctional attemptId={r.id} domains={predictions.find(p=>p.attempt_id===r.id)?.domains} ruleVersion={predictions.find(p=>p.attempt_id===r.id)?.rule_version} calculatedAt={predictions.find(p=>p.attempt_id===r.id)?.calculated_at}/><MapRetrospective attemptId={r.id}/><MapPrf attemptId={r.id}/><MapRfvPlan attemptId={r.id} submittedAt={r.submitted_at} clinical/></> : <><Tim01Observation attemptId={r.id} submittedAt={r.submitted_at}/><MapRfvPlan attemptId={r.id} submittedAt={r.submitted_at} shared={r.share_with_linked_therapists}/></>}
            {clinical && !predictions.some(p=>p.attempt_id===r.id) && <p className="mt-3 text-sm">Nenhuma previsão experimental registrada para esta tentativa.</p>}
            {r.version==="TIM-01/1.0" && r.answers.length===16 ? <ol className="mt-4 space-y-3">
              {QUESTIONS.map((q,i)=><li key={i} className="rounded-xl bg-[#F7F3EC] p-3"><p className="text-sm font-medium">{i+1}. {q}</p><p className="mt-1 text-sm text-[#5F564C]">{OPTIONS.find(([code])=>code===r.answers[i])?.[1]||"Não disponível"}</p></li>)}
            </ol> : <p>Versão não reconhecida. Não interpretar estes itens com o questionário atual.</p>}
          </details>
        ))}
      </section>
    </main>
  );
}
