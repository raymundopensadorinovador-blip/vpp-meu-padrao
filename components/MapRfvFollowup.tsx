"use client";

import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";

type Start={plan_id:string;started_at:string;version:string};
type Checkin={id:string;plan_id:string;autonomy:number|null;discomfort:number|null;perceived_change:string;context_scope:string;indicator_report:string;pause_requested:boolean;created_at:string};
type Review={id:string;plan_id:string;assessment:string;evidence:string;alternatives:string;next_step:string;created_at:string};
const changes=[["better","Melhor"],["same","Sem mudança"],["worse","Pior"],["mixed","Variou"],["unknown","Não sei / prefiro não avaliar"]] as const;
const contexts=[["one","Em um contexto"],["multiple","Em mais de um contexto"],["none","Sem oportunidade de observar"],["unknown","Não sei"]] as const;
const assessments=[["insufficient","Informações insuficientes"],["temporary","Possível mudança temporária"],["contextual","Possível mudança contextual"],["sustained_candidate","Possível mudança sustentada"],["mixed","Resultados mistos"],["no_improvement","Sem melhora observada"],["worsening","Possível piora"]] as const;
const fmt=(d:string)=>new Date(d).toLocaleString("pt-BR");
const title=(xs:readonly(readonly string[])[],v:string)=>xs.find(x=>x[0]===v)?.[1]||v;
const cls="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3 text-sm";
const btn="rounded-xl bg-[#2F2A24] px-3 py-2 text-sm font-semibold text-white disabled:opacity-40";
const checkCols="id,plan_id,autonomy,discomfort,perceived_change,context_scope,indicator_report,pause_requested,created_at";
const reviewCols="id,plan_id,assessment,evidence,alternatives,next_step,created_at";
const sampleStart="2026-09-01T12:00:00Z";
const sampleRows:Checkin[]=[{day:0,a:3,d:8,c:"unknown"},{day:7,a:4,d:7,c:"better"},{day:14,a:6,d:5,c:"better"},{day:30,a:5,d:6,c:"mixed"},{day:60,a:7,d:4,c:"better"},{day:90,a:8,d:3,c:"better"}].map((r,i)=>({id:"example-"+i,plan_id:"demo-plan",autonomy:r.a,discomfort:r.d,perceived_change:r.c,context_scope:i<3?"one":"multiple",indicator_report:"Registro fictício.",pause_requested:false,created_at:new Date(new Date(sampleStart).getTime()+r.day*86400000).toISOString()}));

function TimelineChart({rows,start}:{rows:Checkin[];start:string}){
 const ordered=[...rows].sort((a,b)=>a.created_at.localeCompare(b.created_at));
 const day=(r:Checkin)=>Math.max(0,(new Date(r.created_at).getTime()-new Date(start).getTime())/86400000);
 const max=Math.max(1,...ordered.map(day));
 const x=(r:Checkin)=>42+day(r)/max*296;
 const y=(v:number)=>130-v*11;
 const series=[{key:"autonomy" as const,color:"#29836B",name:"Autonomia percebida"},{key:"discomfort" as const,color:"#B85450",name:"Desconforto percebido"}];
 if(!ordered.some(r=>r.autonomy!==null||r.discomfort!==null))return <p className="text-sm">Sem medidas numéricas registradas. Omissões não são zero.</p>;
 return <div className="space-y-2"><svg viewBox="0 0 360 164" className="w-full" role="img" aria-label="Gráfico de autorrelatos de autonomia e desconforto, de zero a dez, ao longo do tempo">
 {[0,2,4,6,8,10].map(v=><g key={v}><line x1={42} x2={338} y1={y(v)} y2={y(v)} stroke="#E5DDD2"/><text x={34} y={y(v)+4} textAnchor="end" fontSize={10} fill="#5F564C">{v}</text></g>)}
 {series.map(s=><g key={s.key}>{ordered.map((r,i)=>{const v=r[s.key];const prev=ordered[i-1];const pv=prev?.[s.key];return v===null?null:<g key={r.id}>{prev&&pv!==null&&pv!==undefined&&<line x1={x(prev)} y1={y(pv)} x2={x(r)} y2={y(v)} stroke={s.color} strokeWidth="2"/>}<circle cx={x(r)} cy={y(v)} r="3.5" fill={s.color}><title>{s.name}: {v} · {fmt(r.created_at)}</title></circle></g>})}</g>)}
 <text x="42" y="148" fontSize="10" fill="#5F564C">Dia 0</text><text x="338" y="148" textAnchor="end" fontSize="10" fill="#5F564C">Dia {Math.ceil(max)}</text></svg>
 <div className="flex flex-wrap gap-3 text-xs">{series.map(s=><span key={s.key} className="flex items-center gap-1"><span style={{background:s.color}} className="inline-block h-2 w-3 rounded"/>{s.name}</span>)}</div><p className="text-xs text-[#5F564C]">Escalas exploratórias de 0 a 10, não validadas. Eixo temporal em dias decorridos; não há interpolação de medidas ausentes. O gráfico não comprova RFV.</p></div>;
}

export default function MapRfvFollowup({planId,indicator,reviewDays,clinical,demo=false,eligible=false,historical=false}:{planId:string;indicator:string;reviewDays:number;clinical:boolean;demo?:boolean;eligible?:boolean;historical?:boolean}){
 const [start,setStart]=useState<Start|null>(demo&&clinical&&planId==="demo-plan"?{plan_id:planId,started_at:sampleStart,version:"MAP-rfv-followup/1.0"}:null);
 const [rows,setRows]=useState<Checkin[]>(demo&&clinical&&planId==="demo-plan"?sampleRows.map(r=>({...r,plan_id:planId})):[]);
 const [reviews,setReviews]=useState<Review[]>([]);
 const [ready,setReady]=useState(demo);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [error,setError]=useState("");
 const [refresh,setRefresh]=useState(0);
 const [a,setA]=useState("");const [d,setD]=useState("");
 const [change,setChange]=useState("unknown");const [context,setContext]=useState("unknown");
 const [report,setReport]=useState("");const [pause,setPause]=useState(false);
 const [assessment,setAssessment]=useState("insufficient");const [evidence,setEvidence]=useState("");const [alternatives,setAlternatives]=useState("");const [nextStep,setNextStep]=useState("");
 useEffect(()=>{
  let active=true;
  async function load(){
   if(demo)return;setReady(false);setError("");setStart(null);setRows([]);setReviews([]);
   try{
    const {data:s,error:e}=await supabase.from("map_rfv_starts").select("plan_id,started_at,version").eq("plan_id",planId).maybeSingle();if(e)throw e;
    const all:Checkin[]=[];const rs:Review[]=[];
    if(s){
     for(let i=0;;i+=500){const {data,error}=await supabase.from("map_rfv_checkins").select(checkCols).eq("plan_id",planId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(i,i+499);if(error)throw error;all.push(...((data||[]) as Checkin[]));if(!active)return;if(!data||data.length<500)break;}
     if(clinical){for(let i=0;;i+=500){const {data,error}=await supabase.from("map_rfv_reviews").select(reviewCols).eq("plan_id",planId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(i,i+499);if(error)throw error;rs.push(...((data||[]) as Review[]));if(!active)return;if(!data||data.length<500)break;}}
    }
    if(active){setStart(s as Start|null);setRows(all);setReviews(rs);setReady(true);}
   }catch{if(active)setError("Não foi possível consultar o acompanhamento. Atualize para tentar novamente.");}
  }
  void load();return()=>{active=false;};
 },[planId,clinical,demo,refresh]);
 const paused=rows.some(r=>r.pause_requested);
 const canRecord=ready&&!!start&&eligible&&!historical&&!paused&&!clinical&&!busy;
 const elapsed=start?Math.max(0,Math.floor((Date.now()-new Date(start.started_at).getTime())/86400000)):0;
 async function begin(){
  if(busy||start||!eligible||historical||(!clinical&&!demo))return;
  if(!window.confirm(demo?"Simular início definido pelo profissional?":"Registrar início do acompanhamento acordado com o paciente? Isto não inicia tratamento automático."))return;
  setBusy(true);setNotice("");
  try{if(demo)setStart({plan_id:planId,started_at:new Date().toISOString(),version:"MAP-rfv-followup/1.0"});else{const {data,error}=await supabase.from("map_rfv_starts").insert({plan_id:planId}).select("plan_id,started_at,version").single();if(error||!data)throw Error("start");setStart(data as Start);}setNotice("Início registrado.");}catch{setNotice("Início não autorizado ou não confirmado. Atualize o planejamento.");}finally{setBusy(false);}
 }
 async function record(){
  if(!canRecord||(!a&&!d&&change==="unknown"&&!report.trim()&&!pause))return;
  setBusy(true);setNotice("");
  const row={id:crypto.randomUUID(),plan_id:planId,autonomy:a===""?null:Number(a),discomfort:d===""?null:Number(d),perceived_change:change,context_scope:context,indicator_report:report.trim(),pause_requested:pause};
  try{if(demo)setRows(prev=>[...prev,{...row,created_at:new Date().toISOString()}]);else{const {data,error}=await supabase.from("map_rfv_checkins").insert(row).select(checkCols).single();if(error||!data)throw Error("record");setRows(prev=>[...prev,data as Checkin]);}setA("");setD("");setChange("unknown");setContext("unknown");setReport("");setPause(false);setNotice(row.pause_requested?"Pedido de pausa registrado. Novos registros desta versão ficam suspensos. Converse diretamente com seu profissional.":"Registro salvo.");}catch{setNotice("Não foi possível confirmar o registro. A versão pode ter sido pausada, substituída ou revogada. Atualize.");}finally{setBusy(false);}
 }
 async function review(){
  if(!clinical||!start||busy||!evidence.trim()||!alternatives.trim()||!nextStep.trim())return;setBusy(true);setNotice("");
  const row={id:crypto.randomUUID(),plan_id:planId,assessment,evidence:evidence.trim(),alternatives:alternatives.trim(),next_step:nextStep.trim()};
  try{if(demo)setReviews(prev=>[...prev,{...row,created_at:new Date().toISOString()}]);else{const {data,error}=await supabase.from("map_rfv_reviews").insert(row).select(reviewCols).single();if(error||!data)throw Error("review");setReviews(prev=>[...prev,data as Review]);}setEvidence("");setAlternatives("");setNextStep("");setAssessment("insufficient");setNotice("Revisão registrada como hipótese profissional.");}catch{setNotice("Não foi possível registrar a revisão. Confira o vínculo e a autorização.");}finally{setBusy(false);}
 }
 return <section className="space-y-3 rounded-xl border border-[#D8C7B1] bg-[#F7F3EC] p-3">
 <h4 className="font-semibold">Acompanhamento longitudinal da RFV {demo?"· demonstração":""}</h4>
 <p className="text-xs">{demo?"Dados e ações fictícios, sem envio. ":""}Registros vinculados somente a esta versão do plano. Não é atendimento de emergência nem monitoramento em tempo real. Nenhuma ação terapêutica automática.</p>
 {!demo&&<button disabled={busy} onClick={()=>setRefresh(x=>x+1)} className="text-xs underline">Atualizar registros</button>}
 {!ready?<p role="status" className="text-sm">{error||"Carregando acompanhamento…"}</p>:!start?<><p className="text-sm">Aguardando início registrado pelo profissional após concordância com esta versão.</p>{eligible&&!historical&&(clinical||demo)&&<button disabled={busy} onClick={()=>void begin()} className={btn}>{demo?"Simular início profissional":"Registrar início acordado"}</button>}</>:<>
 <p className="text-xs">Início: {fmt(start.started_at)} · {elapsed} dia(s) decorridos</p>
 {(!eligible||historical||paused)&&<p className="text-sm font-semibold text-[#8A2E2B]">{paused?"Pausa solicitada pelo paciente.":"Versão sem autorização vigente para novos autorrelatos."} Histórico preservado.</p>}
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{Array.from(new Set([7,14,30,60,90,reviewDays])).sort((a,b)=>a-b).map(day=><div key={day} className="rounded-lg bg-white p-2 text-xs"><strong>Dia {day}</strong><p>{new Date(new Date(start.started_at).getTime()+day*86400000).toLocaleDateString("pt-BR")}</p><p>{elapsed>=day?"Marco alcançado — revisar":"Marco futuro"}</p></div>)}</div>
 <p className="text-xs">Marcos sugeridos, não confirmação de que houve avaliação. Nenhuma notificação programada.</p>
 <TimelineChart rows={rows} start={start.started_at}/>
 <div className="grid grid-cols-3 gap-2 text-center">{[["Melhor",rows.filter(r=>r.perceived_change==="better").length],["Sem mudança",rows.filter(r=>r.perceived_change==="same").length],["Pior",rows.filter(r=>r.perceived_change==="worse").length]].map(([k,v])=><div key={k} className="rounded-lg bg-white p-2"><strong className="block text-lg">{v}</strong><span className="text-xs">{k}</span></div>)}</div>
 <p className="text-xs">Total: {rows.length} · mistos: {rows.filter(r=>r.perceived_change==="mixed").length} · não avaliados: {rows.filter(r=>r.perceived_change==="unknown").length}. Não é taxa de eficácia.</p>
 {canRecord&&<div className="space-y-3 rounded-xl bg-white p-3"><h5 className="font-semibold text-sm">Meu registro de hoje</h5>
 <p className="text-xs">Responda apenas se desejar. Não altere sua conduta para obter determinado resultado.</p>
 {([["Autonomia percebida (0 = nenhuma, 10 = máxima)",a,setA],["Desconforto percebido (0 = nenhum, 10 = máximo)",d,setD]] as const).map(([label,v,set])=><label key={label} className="block text-sm">{label}<select value={v} onChange={e=>set(e.target.value)} className={cls}><option value="">Não responder</option>{Array.from({length:11},(_,i)=><option key={i} value={i}>{i}</option>)}</select></label>)}
 <label className="block text-sm">Como percebe sua mudança?<select value={change} onChange={e=>setChange(e.target.value)} className={cls}>{changes.map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
 <label className="block text-sm">Onde conseguiu observar a mudança?<select value={context} onChange={e=>setContext(e.target.value)} className={cls}>{contexts.map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
 <label className="block text-sm">Indicador acordado: {indicator}<textarea value={report} onChange={e=>setReport(e.target.value)} maxLength={800} rows={2} className={cls} placeholder="Resultado, unidade, período ou motivo de não ter observado. Não inclua dados de terceiros."/></label>
 <label className="flex gap-2 text-sm"><input type="checkbox" checked={pause} onChange={e=>setPause(e.target.checked)}/> Quero pausar os registros desta versão.</label>
 <p className="text-xs">Se houver agravamento, procure orientação profissional diretamente; se houver risco imediato, procure atendimento de urgência. Este formulário não envia alerta emergencial.</p>
 <button disabled={busy||(!a&&!d&&change==="unknown"&&!report.trim()&&!pause)} onClick={()=>void record()} className={btn}>Registrar observação</button></div>}
 <details className="rounded-xl bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">Histórico de autorrelatos ({rows.length})</summary>{[...rows].reverse().map(r=><article key={r.id} className="mt-2 border-t border-[#E5DDD2] pt-2 text-xs"><p>{fmt(r.created_at)} · {title(changes,r.perceived_change)} · {title(contexts,r.context_scope)}</p><p>Autonomia: {r.autonomy??"Não respondida"} · Desconforto: {r.discomfort??"Não respondido"}</p><p className="whitespace-pre-wrap">{r.indicator_report}</p>{r.pause_requested&&<p>Solicitou pausa.</p>}</article>)}</details>
 {clinical&&<div className="space-y-3 rounded-xl bg-white p-3"><h5 className="font-semibold text-sm">Revisão profissional reservada</h5><p className="text-xs">Avalie o período, indicadores, contexto e explicações alternativas. As categorias são hipóteses descritivas, não diagnóstico, comprovação causal ou classificação automática.</p>
 <label className="block text-sm">Avaliação provisória<select value={assessment} onChange={e=>setAssessment(e.target.value)} className={cls}>{assessments.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label className="block text-sm">Evidências e período avaliado<textarea rows={2} maxLength={1500} value={evidence} onChange={e=>setEvidence(e.target.value)} className={cls}/></label>
 <label className="block text-sm">Contradições e alternativas<textarea rows={2} maxLength={1500} value={alternatives} onChange={e=>setAlternatives(e.target.value)} className={cls}/></label>
 <label className="block text-sm">Próximo passo a discutir<textarea rows={2} maxLength={1000} value={nextStep} onChange={e=>setNextStep(e.target.value)} className={cls}/></label>
 <button disabled={busy||!evidence.trim()||!alternatives.trim()||!nextStep.trim()} onClick={()=>void review()} className={btn}>Registrar revisão</button>
 <details><summary className="cursor-pointer text-sm font-semibold">Histórico de revisões ({reviews.length})</summary>{[...reviews].reverse().map(r=><article key={r.id} className="mt-2 border-t border-[#E5DDD2] pt-2 text-xs"><strong>{title(assessments,r.assessment)}</strong><p>{fmt(r.created_at)}</p><p>{r.evidence}</p><p>Alternativas: {r.alternatives}</p><p>Próximo passo: {r.next_step}</p></article>)}</details></div>}
 </>}
 {notice&&<p role="status" className="text-sm">{notice}</p>}
 </section>;
}
