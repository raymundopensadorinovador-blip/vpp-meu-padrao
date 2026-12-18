"use client";

import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import {CRITERIA,EFFECTS,type MapObservation} from "@/lib/map-functional";

const DOMAINS=[
 {key:"valor",label:"Reconhecimento e desempenho",context:"Uma crítica ou falta de reconhecimento depois de um esforço",a:"Aumentei meu esforço ou busquei aprovação para recuperar reconhecimento.",b:"Mantive meu esforço dentro do planejado ou ajustei apenas o necessário."},
 {key:"relacoes",label:"Relacionamentos",context:"Uma discordância com alguém importante, em condição segura",a:"Evitei expressar minha opinião ou escondi o que sentia.",b:"Expressei minha opinião ou negociei a diferença."},
 {key:"autonomia",label:"Decisões",context:"Uma escolha pessoal que eu tinha condições de tomar",a:"Adiei a decisão até receber aprovação de alguém.",b:"Decidi assumindo a responsabilidade, com ou sem pedir ajuda."},
 {key:"flexibilidade",label:"Aprendizagem",context:"Uma informação nova que contrariava minha forma de agir",a:"Mantive a estratégia anterior sem experimentar uma alternativa.",b:"Considerei a informação e experimentei ou ajustei minha estratégia."}
] as const;
const OTHER=[["mixed","As duas respostas, outra reação ou não sei"],["none","Não houve oportunidade ou não era seguro agir assim"]] as const;
type Observation=MapObservation;
type Audit={observation_id:string;attempt_id:string;domain_key:string;observed_at:string;response:string;outcome:string;rule_version:string;audit_version:string};
const label=(key:string)=>DOMAINS.find(d=>d.key===key)?.label||key;
function responseLabel(key:string,response:string){
 const d=DOMAINS.find(x=>x.key===key);
 return response==="a"?d?.a:response==="b"?d?.b:OTHER.find(([k])=>k===response)?.[1]||response;
}
const dateLabel=(s:string)=>new Date(s).toLocaleString("pt-BR");
const outcomeLabel=(s:string)=>s==="compatible"?"Compatível":s==="incompatible"?"Incompatível":"Inconclusiva";
function localNow(){const d=new Date();return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16);}

export function Tim01Observation({attemptId,submittedAt,demo=false}:{attemptId?:string;submittedAt?:string;demo?:boolean}){
 const [rows,setRows]=useState<Observation[]>([]);
 const [domain,setDomain]=useState<string>("valor");
 const [response,setResponse]=useState("");
 const [criterion,setCriterion]=useState("");
 const [effect,setEffect]=useState("");
 const [when,setWhen]=useState("");
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [loading,setLoading]=useState(!demo);
 const d=DOMAINS.find(x=>x.key===domain)||DOMAINS[0];
 const deadline=submittedAt?new Date(new Date(submittedAt).getTime()+30*86400000):null;
 const closed=!demo&&deadline!==null&&Date.now()>deadline.getTime()+86400000;
 useEffect(()=>{
  let active=true;
  async function load(){
   if(demo||!attemptId){setLoading(false);return;}
   const {data,error}=await supabase.from("map_tim01_observations").select("id,attempt_id,domain_key,observed_at,response,registered_at,criterion_reported,effect_reported").eq("attempt_id",attemptId).order("observed_at",{ascending:false});
   if(active){if(error)setNotice("Não foi possível carregar observações.");else setRows((data||[]) as Observation[]);setLoading(false);}
  }
  void load();return()=>{active=false;};
 },[attemptId,demo]);
 async function save(){
  if(busy||!response||!when||closed)return;
  const dt=new Date(when);
  if(!Number.isFinite(dt.getTime())||dt.getTime()>Date.now()||(!demo&&submittedAt&&dt.getTime()<=new Date(submittedAt).getTime())||(!demo&&deadline&&dt>deadline)){setNotice("Escolha uma data válida posterior ao teste e dentro da janela de 30 dias, sem datas futuras.");return;}
  const record={id:crypto.randomUUID(),attempt_id:attemptId||"demo",domain_key:domain,observed_at:dt.toISOString(),response,criterion_reported:response==="none"?null:criterion||null,effect_reported:response==="none"?null:effect||null};
  setBusy(true);setNotice("");
  try{
   if(!demo){if(!attemptId)throw Error("attempt");const {error}=await supabase.from("map_tim01_observations").insert(record);if(error)throw error;}
   setRows(prev=>[{...record,registered_at:new Date().toISOString()},...prev]);
   setResponse("");setCriterion("");setEffect("");setWhen("");setNotice(demo?"Observação fictícia registrada apenas nesta tela.":"Observação registrada.");
  }catch{setNotice("Não foi possível confirmar o registro. Confira a data, a inscrição e a conexão. Registros duplicados não são aceitos.");}finally{setBusy(false);}
 }
 return <section className="mt-4 space-y-4 rounded-2xl border border-[#D8C7B1] bg-[#F7F3EC] p-4">
  <h3 className="font-semibold">Observações do cotidiano{demo?" — demonstração":""}</h3>
  <p className="text-sm">Registre situações que ocorreram naturalmente depois do teste. Não provoque conflitos nem altere sua conduta para responder. Use somente exemplos fictícios na demonstração.</p>
  <p className="text-xs">A janela de observação é de 30 dias; o relato é pessoal, não uma confirmação independente. As previsões não aparecem aqui.</p>
  {deadline&&<p className="text-xs">Janela até {dateLabel(deadline.toISOString())}.</p>}
  {loading?<p>Carregando…</p>:closed?<p>A janela de registro terminou.</p>:<>
   <label className="block text-sm font-semibold">Tipo de situação
    <select value={domain} onChange={e=>{setDomain(e.target.value);setResponse("");setCriterion("");setEffect("");}} className="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3">{DOMAINS.map(x=><option value={x.key} key={x.key}>{x.label}</option>)}</select>
   </label>
   <label className="block text-sm font-semibold">Quando aconteceu
    <input type="datetime-local" value={when} max={localNow()} onChange={e=>setWhen(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3"/>
   </label>
   <fieldset className="space-y-2"><legend className="mb-2 text-sm font-semibold">{d.context}: o que fiz?</legend>
    {([["a",d.a],["b",d.b],...OTHER] as const).map(([v,t])=><label key={v} className="flex gap-2 rounded-xl border border-[#E5DDD2] bg-white p-3 text-sm"><input type="radio" checked={response===v} onChange={()=>setResponse(v)}/>{t}</label>)}
   </fieldset>
   {response && response!=="none" && <div className="space-y-3 rounded-xl bg-white p-3">
    <p className="text-xs">Reflexão opcional sobre o que você percebeu. Não há resposta certa; deixe em branco se preferir.</p>
    <label className="block text-sm font-medium">O que mais pesou na sua escolha?
     <select value={criterion} onChange={e=>setCriterion(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-2"><option value="">Não responder</option>{CRITERIA.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>
    </label>
    <label className="block text-sm font-medium">Como sua reação afetou o que você queria alcançar?
     <select value={effect} onChange={e=>setEffect(e.target.value)} className="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-2"><option value="">Não responder</option>{EFFECTS.map(([v,t])=><option key={v} value={v}>{t}</option>)}</select>
    </label>
   </div>}
   <button disabled={busy||!when||!response} onClick={()=>void save()} className="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy?"Registrando…":"Registrar observação"}</button>
  </>}
  {notice&&<p role="status" className="text-sm">{notice}</p>}
  {rows.map(r=><div key={r.id} className="rounded-xl bg-white p-3 text-sm"><strong>{label(r.domain_key)}</strong><p className="text-xs">{dateLabel(r.observed_at)}</p><p>{responseLabel(r.domain_key,r.response)}</p>{r.criterion_reported&&<p className="text-xs mt-1">O que pesou: {CRITERIA.find(([v])=>v===r.criterion_reported)?.[1]}</p>}{r.effect_reported&&<p className="text-xs">Efeito percebido: {EFFECTS.find(([v])=>v===r.effect_reported)?.[1]}</p>}</div>)}
 </section>;
}

const DEMO_AUDIT:Audit[]=[
 {observation_id:"1",attempt_id:"demo",domain_key:"valor",observed_at:"2026-12-01T15:00:00Z",response:"a",outcome:"compatible",rule_version:"TIM-01-score/1.0",audit_version:"TIM-01-audit/1.0"},
 {observation_id:"2",attempt_id:"demo",domain_key:"valor",observed_at:"2026-12-02T15:00:00Z",response:"b",outcome:"incompatible",rule_version:"TIM-01-score/1.0",audit_version:"TIM-01-audit/1.0"},
 {observation_id:"3",attempt_id:"demo",domain_key:"relacoes",observed_at:"2026-12-03T15:00:00Z",response:"mixed",outcome:"inconclusive",rule_version:"TIM-01-score/1.0",audit_version:"TIM-01-audit/1.0"},
 {observation_id:"4",attempt_id:"demo",domain_key:"autonomia",observed_at:"2026-12-04T15:00:00Z",response:"b",outcome:"compatible",rule_version:"TIM-01-score/1.0",audit_version:"TIM-01-audit/1.0"}
];
export function Tim01Audit({attemptId,demo=false}:{attemptId?:string;demo?:boolean}){
 const [rows,setRows]=useState<Audit[]>(demo?DEMO_AUDIT:[]);
 const [status,setStatus]=useState(demo?"":"Carregando auditoria…");
 useEffect(()=>{let active=true;async function load(){if(demo||!attemptId)return;const {data,error}=await supabase.from("map_tim01_audit_v1").select("observation_id,attempt_id,domain_key,observed_at,response,outcome,rule_version,audit_version").eq("attempt_id",attemptId).order("observed_at",{ascending:false});if(active){if(error)setStatus("Não foi possível carregar a auditoria.");else{setRows((data||[]) as Audit[]);setStatus("");}}}void load();return()=>{active=false;};},[demo,attemptId]);
 const counts=["compatible","incompatible","inconclusive"].map(k=>({key:k,n:rows.filter(r=>r.outcome===k).length}));
 return <section className="mt-4 space-y-4 rounded-2xl border border-[#D8C7B1] bg-white p-4">
  <h3 className="text-lg font-semibold">Auditoria prospectiva{demo?" — dados fictícios":""}</h3>
  <p className="text-xs text-[#5F564C]">TIM-01-audit/1.0 · comparação de autorrelatos posteriores com previsões anteriores. Não é medida de eficácia clínica ou validação científica. Observações repetidas não são participantes independentes.</p>
  <div className="grid grid-cols-3 gap-2">{counts.map(c=><div key={c.key} className="rounded-xl bg-[#F7F3EC] p-2 text-center"><strong className="block text-xl">{c.n}</strong><span className="text-xs break-words">{outcomeLabel(c.key)}</span></div>)}</div>
  {status?<p role="status">{status}</p>:!rows.length?<p className="text-sm">Aguardando observações posteriores ao teste.</p>:<>
   <p className="text-sm">Total: {rows.length} observações. Não há comparação com modelo de referência nesta versão.</p>
   {DOMAINS.map(d=>{const rs=rows.filter(r=>r.domain_key===d.key);return <details key={d.key} className="rounded-xl border border-[#E5DDD2] p-3"><summary className="cursor-pointer font-medium">{d.label} · {rs.length}</summary>{rs.map(r=><div key={r.observation_id} className="mt-3 rounded-xl bg-[#F7F3EC] p-3 text-sm"><strong>{outcomeLabel(r.outcome)}</strong><p className="text-xs">{dateLabel(r.observed_at)} · {r.rule_version}</p><p>{responseLabel(r.domain_key,r.response)}</p></div>)}</details>;})}
  </>}
 </section>;
}
