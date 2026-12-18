"use client";

import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import {MAP_DOMAINS} from "@/lib/map-functional";

const STAGES=[
 ["current","Padrão atual","O que aparece nos relatos atuais, em quais situações e com quais consequências?"],
 ["activation","Ativação","Quando a resposta aparece ou deixa de aparecer? O que muda entre os contextos?"],
 ["maintenance","Manutenção","O que parece manter essa resposta hoje? Existem exemplos contrários?"],
 ["reference","Referência possível","Que significado ou expectativa a pessoa relata atribuir à situação? Não suponha uma referência inconsciente."],
 ["formation","Experiências formadoras possíveis","Que experiências a pessoa menciona espontaneamente como relevantes, se alguma? Não busque recuperar memórias nem pressuponha trauma."],
 ["change","Possibilidade de mudança","Em quais condições a pessoa relata conseguir responder de outra maneira? Não conclua que encontrou a origem ou um PRF."]
] as const;
const PERIODS=[["unknown","Não sabe / não se aplica"],["early_childhood","Primeira infância (aproximada)"],["childhood","Infância"],["adolescence","Adolescência"],["young_adult","Início da vida adulta"],["adult","Vida adulta"],["current","Período atual"]] as const;
const SOURCES=[["patient_report","Relato espontâneo do paciente"],["existing_record","Registro existente autorizado"],["direct_observation","Observação direta documentada"],["therapist_hypothesis","Hipótese do terapeuta"]] as const;
const UNCERTAINTIES=[["unexplored","Ainda não investigado"],["uncertain","Incerto"],["partially_supported","Parcialmente sustentado"],["contradicted","Contrariado por evidências"]] as const;
type Entry={id:string;attempt_id:string;domain_key:string;stage:string;period:string;source:string;statement:string;supporting:string;alternatives:string;uncertainty:string;supersedes:string|null;created_at:string;version:string};
type Draft=Pick<Entry,"domain_key"|"stage"|"period"|"source"|"statement"|"supporting"|"alternatives"|"uncertainty"|"supersedes">;
const empty:Draft={domain_key:"valor",stage:"current",period:"unknown",source:"patient_report",statement:"",supporting:"",alternatives:"",uncertainty:"unexplored",supersedes:null};
const demoEntries:Entry[]=[
 {id:"example1",attempt_id:"demo",domain_key:"valor",stage:"current",period:"current",source:"patient_report",statement:"Em algumas ocasiões relata aumentar o esforço após críticas; em outras mantém o esforço planejado.",supporting:"Dois relatos fictícios com respostas diferentes.",alternatives:"Prazos e exigências da tarefa podem explicar parte da diferença.",uncertainty:"uncertain",supersedes:null,created_at:"2026-12-05T12:00:00Z",version:"MAP-retro/1.0"},
 {id:"example2",attempt_id:"demo",domain_key:"valor",stage:"reference",period:"unknown",source:"therapist_hypothesis",statement:"Investigar se reconhecimento tem importância especial em certos contextos.",supporting:"Ainda não há evidência independente.",alternatives:"Necessidade econômica, tarefa e contexto da relação.",uncertainty:"uncertain",supersedes:null,created_at:"2026-12-05T12:05:00Z",version:"MAP-retro/1.0"}
];
const fmt=(d:string)=>new Date(d).toLocaleString("pt-BR");
const title=(options:readonly (readonly string[])[],key:string)=>options.find(x=>x[0]===key)?.[1]||key;
const field="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3 text-sm";

export default function MapRetrospective({attemptId,demo=false}:{attemptId?:string;demo?:boolean}){
 const [rows,setRows]=useState<Entry[]>(demo?demoEntries:[]);
 const [draft,setDraft]=useState<Draft>(empty);
 const [busy,setBusy]=useState(false);
 const [ready,setReady]=useState(demo);
 const [status,setStatus]=useState(demo?"":"Carregando registros…");
 const [filter,setFilter]=useState("valor");
 const [notice,setNotice]=useState("");
 const [confirmed,setConfirmed]=useState(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   if(demo||!attemptId)return;
   setReady(false);setRows([]);setStatus("Carregando registros…");
   try{
    const all:Entry[]=[];
    for(let from=0;;from+=500){
     const {data,error}=await supabase.from("map_tim01_retrospective").select("id,attempt_id,domain_key,stage,period,source,statement,supporting,alternatives,uncertainty,supersedes,created_at,version").eq("attempt_id",attemptId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(from,from+499);
     if(error)throw error;all.push(...((data||[]) as Entry[]));if(!active)return;if(!data||data.length<500)break;
    }
    if(active){setRows(all);setReady(true);setStatus("");}
   }catch{if(active)setStatus("Não foi possível consultar o rastreamento. Tente novamente ao reabrir a ficha.");}
  }
  void load();return()=>{active=false;};
 },[attemptId,demo]);
 const superseded=new Set(rows.map(r=>r.supersedes).filter(Boolean));
 const visible=rows.filter(r=>r.domain_key===filter);
 const stage=STAGES.find(s=>s[0]===draft.stage)||STAGES[0];
 function patch<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(d=>({...d,[key]:value}));setConfirmed(false);}
 function clear(){setDraft({...empty,domain_key:filter});setConfirmed(false);}
 function revise(r:Entry){setDraft({domain_key:r.domain_key,stage:r.stage,period:r.period,source:r.source,statement:r.statement,supporting:r.supporting,alternatives:r.alternatives,uncertainty:r.uncertainty,supersedes:r.id});setConfirmed(false);setNotice("Nova revisão em edição. O registro anterior será preservado.");}
 const requiresSupport=["reference","formation","change"].includes(draft.stage)&&draft.uncertainty==="partially_supported";
 const canSave=ready&&!busy&&confirmed&&draft.statement.trim().length>0&&(!requiresSupport||draft.supporting.trim().length>0)&&!!(demo||attemptId);
 async function save(){
  if(!canSave)return;setBusy(true);setNotice("");
  const record={...draft,id:crypto.randomUUID(),attempt_id:attemptId||"demo",statement:draft.statement.trim(),supporting:draft.supporting.trim(),alternatives:draft.alternatives.trim()};
  try{
   if(demo)setRows(prev=>[...prev,{...record,created_at:new Date().toISOString(),version:"MAP-retro/1.0"}]);
   else{
    const {data,error}=await supabase.from("map_tim01_retrospective").insert(record).select("id,attempt_id,domain_key,stage,period,source,statement,supporting,alternatives,uncertainty,supersedes,created_at,version").single();
    if(error||!data)throw Error("save");setRows(prev=>[...prev,data as Entry]);
   }
   setFilter(record.domain_key);setDraft({...empty,domain_key:record.domain_key});setConfirmed(false);setNotice(demo?"Registro fictício salvo apenas nesta tela.":"Registro salvo; versões anteriores preservadas.");
  }catch{setNotice("Não foi possível confirmar o registro. Confira o vínculo, autorização e conexão. Uma revisão já registrada não pode ser repetida.");}
  finally{setBusy(false);}
 }
 return <section className="mt-4 space-y-4 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
  <header>
   <p className="text-xs font-semibold text-[#8A2E2B]">Projeto MAP · MAP-retro/1.0</p>
   <h3 className="mt-1 text-xl font-semibold">Rastreamento retrospectivo</h3>
   <p className="mt-2 text-sm">{demo?"Demonstração: use apenas conteúdo fictício.":"Registro reservado ao profissional autor, enquanto houver vínculo ativo e autorização de compartilhamento."} Organiza relatos e hipóteses, não recupera memórias, não determina o momento de origem e não confirma trauma.</p>
  </header>
  {status&&<p role="status" className="rounded-xl bg-white p-3 text-sm">{status}</p>}
  {ready&&<>
   <label className="block text-sm font-medium">Dimensão investigada<select className={field} value={filter} onChange={e=>{setFilter(e.target.value);setDraft({...empty,domain_key:e.target.value});setConfirmed(false);}}>{MAP_DOMAINS.map(d=><option key={d.key} value={d.key}>{d.label}</option>)}</select></label>
   <div className="space-y-2">{STAGES.map(([key,label])=>{
    const active=visible.filter(r=>r.stage===key&&!superseded.has(r.id));return <div key={key} className="rounded-xl bg-white p-3"><p className="font-semibold text-sm">{label}</p><p className="text-xs text-[#5F564C]">{active.length} registro(s) vigente(s)</p>{active.map(r=><article key={r.id} className="mt-2 border-t border-[#E5DDD2] pt-2 text-sm"><p>{r.statement}</p><p className="mt-1 text-xs">Período referido: {title(PERIODS,r.period)} · {title(SOURCES,r.source)}</p><p className="text-xs font-semibold">{title(UNCERTAINTIES,r.uncertainty)}</p>{r.supporting&&<p className="mt-1 text-xs">Sustentação: {r.supporting}</p>}{r.alternatives&&<p className="mt-1 text-xs">Alternativas/contradições: {r.alternatives}</p>}<button onClick={()=>revise(r)} className="mt-2 text-xs font-semibold underline">Criar revisão</button></article>)}</div>;
   })}</div>
   <details className="rounded-xl bg-white p-3 text-sm"><summary className="cursor-pointer font-semibold">Linha do tempo de períodos referidos</summary><p className="mt-2 text-xs">Períodos aproximados, não datas comprovadas. Ordem de vida não implica causalidade.</p>{PERIODS.filter(([key])=>key!=="unknown").concat(PERIODS.filter(([key])=>key==="unknown")).map(([key,label])=>{const rs=visible.filter(r=>r.period===key&&!superseded.has(r.id));return rs.length?<div className="mt-3 border-l-2 border-[#D8C7B1] pl-3" key={key}><strong>{label}</strong>{rs.map(r=><p className="text-xs mt-1" key={r.id}>{r.statement} · {title(SOURCES,r.source)}</p>)}</div>:null;})}</details>
   <article className="space-y-3 rounded-xl bg-white p-4">
    <h4 className="font-semibold">{draft.supersedes?"Revisar registro":"Novo registro de investigação"}</h4>
    <label className="block text-sm">Etapa<select className={field} value={draft.stage} disabled={!!draft.supersedes} onChange={e=>patch("stage",e.target.value)}>{STAGES.map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <p className="text-sm text-[#5F564C]">{stage[2]}</p>
    <label className="block text-sm">Período aproximado<select className={field} value={draft.period} onChange={e=>patch("period",e.target.value)}>{PERIODS.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    <label className="block text-sm">Natureza da informação<select className={field} value={draft.source} onChange={e=>patch("source",e.target.value)}>{SOURCES.map(([k,v])=><option value={k} key={k}>{v}</option>)}</select></label>
    <label className="block text-sm">Registro ou hipótese<textarea className={field} rows={3} maxLength={1500} value={draft.statement} onChange={e=>patch("statement",e.target.value)} placeholder="Descreva apenas o que foi relatado ou observado; se for inferência, identifique-a."/></label>
    <label className="block text-sm">Evidências de sustentação<textarea className={field} rows={2} maxLength={1500} value={draft.supporting} onChange={e=>patch("supporting",e.target.value)} placeholder="Referências aos relatos ou registros, sem copiar dados desnecessários."/></label>
    <label className="block text-sm">Evidências contrárias e explicações alternativas<textarea className={field} rows={2} maxLength={1500} value={draft.alternatives} onChange={e=>patch("alternatives",e.target.value)} placeholder="O que pode contrariar ou explicar de outra maneira?"/></label>
    <label className="block text-sm">Grau de sustentação<select className={field} value={draft.uncertainty} onChange={e=>patch("uncertainty",e.target.value)}>{UNCERTAINTIES.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
    {requiresSupport&&!draft.supporting.trim()&&<p className="text-xs text-[#8A2E2B]">Registre a sustentação antes de classificar como parcialmente sustentado.</p>}
    <label className="flex gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Identifiquei a fonte, não tratei hipótese como fato e não induzi lembranças. {demo?"Estou utilizando dados fictícios.":"Registrei apenas informações necessárias e autorizadas."}</label>
    <div className="flex flex-wrap gap-2"><button disabled={!canSave} onClick={()=>void save()} className="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy?"Salvando…":"Registrar"}</button><button disabled={busy} onClick={clear} className="rounded-xl border border-[#D8C7B1] px-4 py-3 text-sm">Limpar / cancelar revisão</button></div>
    {notice&&<p role="status" className="text-sm">{notice}</p>}
   </article>
   <details className="rounded-xl bg-white p-3 text-sm"><summary className="cursor-pointer font-semibold">Histórico de versões ({visible.length})</summary>{visible.map(r=><div key={r.id} className="mt-3 border-t border-[#E5DDD2] pt-2"><p className="text-xs">{fmt(r.created_at)} · {title(STAGES,r.stage)} · {superseded.has(r.id)?"Revisado":"Vigente"}</p><p>{r.statement}</p><p className="text-xs">{title(UNCERTAINTIES,r.uncertainty)} · {title(SOURCES,r.source)}</p></div>)}</details>
   <p className="text-xs">Nenhuma conclusão causal é calculada automaticamente. Não apresente hipóteses durante a coleta prospectiva. A identificação de pontos de reorganização depende de investigação posterior e acompanhamento qualificado.</p>
  </>}
 </section>;
}
