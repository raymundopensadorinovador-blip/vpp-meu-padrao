"use client";

import {useState,useEffect} from "react";
import {supabase} from "@/lib/supabase";
import {MAP_DOMAINS} from "@/lib/map-functional";

type Source={id:string;domain_key:string;stage:string;statement:string;uncertainty:string;supersedes:string|null;created_at:string};
type Draft={domain_key:string;retrospective_id:string;maintenance:string;candidate:string;rationale:string;alternatives:string;indicator:string;baseline:string;expected_change:string;stop_conditions:string;review_days:number;status:string;supersedes:string|null};
type Row=Draft&{id:string;attempt_id:string;version:string;created_at:string};
const blank:Draft={domain_key:"valor",retrospective_id:"",maintenance:"",candidate:"",rationale:"",alternatives:"",indicator:"",baseline:"",expected_change:"",stop_conditions:"",review_days:14,status:"proposed",supersedes:null};
const fakeSources:Source[]=[{id:"demo-source",domain_key:"valor",stage:"maintenance",statement:"Exemplo fictício: relata aumentar o esforço em busca de reconhecimento, embora às vezes consiga ajustar o esforço à tarefa.",uncertainty:"uncertain",supersedes:null,created_at:"2026-12-05T12:00:00Z"}];
const stages:Record<string,string>={current:"Padrão atual",activation:"Ativação",maintenance:"Manutenção",change:"Possibilidade de mudança"};
const statuses:Record<string,string>={proposed:"Candidato proposto",under_review:"Em investigação",withdrawn:"Retirado"};
const fields:{key:keyof Pick<Draft,"maintenance"|"candidate"|"rationale"|"alternatives"|"indicator"|"baseline"|"expected_change"|"stop_conditions">;label:string;hint:string;max:number}[]=[
 {key:"maintenance",label:"O que pode manter o padrão atualmente?",hint:"Descreva a possível condição de manutenção, não uma causa histórica comprovada.",max:1500},
 {key:"candidate",label:"PRF candidato",hint:"Qual componente atual merece investigação como possível ponto de mudança?",max:1500},
 {key:"rationale",label:"Por que investigar este ponto?",hint:"Relacione a hipótese à fonte selecionada e às evidências disponíveis.",max:1500},
 {key:"alternatives",label:"Explicações alternativas e critérios de refutação",hint:"O que poderia contrariar esta hipótese? Considere contexto, segurança e necessidades reais.",max:1500},
 {key:"indicator",label:"Indicador observável",hint:"Como observar a mudança? Defina o que medir, unidade e contexto.",max:800},
 {key:"baseline",label:"Referência inicial",hint:"Registre a medida inicial, data e fonte, ou declare que ainda não foi medida.",max:800},
 {key:"expected_change",label:"Mudança esperada para investigação",hint:"Descreva um resultado significativo para a pessoa, sem prescrever uma intervenção.",max:800},
 {key:"stop_conditions",label:"Limites e sinais para interromper/reavaliar",hint:"Ex.: desconforto relevante, agravamento, falta de consentimento, risco ou necessidade de encaminhamento.",max:800}
];
const columns="id,attempt_id,retrospective_id,domain_key,maintenance,candidate,rationale,alternatives,indicator,baseline,expected_change,stop_conditions,review_days,status,supersedes,version,created_at";
const inputClass="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3 text-sm";
export default function MapPrf({attemptId,demo=false}:{attemptId?:string;demo?:boolean}){
 const [sources,setSources]=useState<Source[]>(demo?fakeSources:[]);
 const [rows,setRows]=useState<Row[]>([]);
 const [draft,setDraft]=useState<Draft>(blank);
 const [ready,setReady]=useState(demo);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [loadError,setLoadError]=useState("");
 const [refresh,setRefresh]=useState(0);
 const [confirmed,setConfirmed]=useState(false);
 useEffect(()=>{
  let active=true;
  async function load(){
   if(demo||!attemptId)return;
   setReady(false);setLoadError("");
   try{
    const allSources:Source[]=[];const allRows:Row[]=[];
    for(let from=0;;from+=500){
     const {data,error}=await supabase.from("map_tim01_retrospective").select("id,domain_key,stage,statement,uncertainty,supersedes,created_at").eq("attempt_id",attemptId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(from,from+499);
     if(error)throw error;allSources.push(...((data||[]) as Source[]));if(!active)return;if(!data||data.length<500)break;
    }
    for(let from=0;;from+=500){
     const {data,error}=await supabase.from("map_tim01_prf").select(columns).eq("attempt_id",attemptId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(from,from+499);
     if(error)throw error;allRows.push(...((data||[]) as Row[]));if(!active)return;if(!data||data.length<500)break;
    }
    if(active){setSources(allSources);setRows(allRows);setReady(true);}
   }catch{if(active)setLoadError("Não foi possível consultar as fontes e os candidatos. Atualize para tentar novamente.");}
  }
  void load();return()=>{active=false;};
 },[attemptId,demo,refresh]);
 const retiredSources=new Set(sources.map(r=>r.supersedes).filter(Boolean));
 const oldRows=new Set(rows.map(r=>r.supersedes).filter(Boolean));
 const available=sources.filter(s=>s.domain_key===draft.domain_key&&s.stage in stages&&!retiredSources.has(s.id)&&s.uncertainty!=="contradicted");
 const validSource=available.some(s=>s.id===draft.retrospective_id);
 const retiring=draft.status==="withdrawn"&&!!draft.supersedes;
 const canSave=ready&&!busy&&confirmed&&(validSource||retiring)&&fields.every(f=>draft[f.key].trim().length>0)&&!!(demo||attemptId);
 function patch<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(d=>({...d,[key]:value}));setConfirmed(false);}
 function reset(){setDraft({...blank,domain_key:draft.domain_key});setConfirmed(false);}
 function revise(r:Row){
  setDraft({domain_key:r.domain_key,retrospective_id:r.retrospective_id,maintenance:r.maintenance,candidate:r.candidate,rationale:r.rationale,alternatives:r.alternatives,indicator:r.indicator,baseline:r.baseline,expected_change:r.expected_change,stop_conditions:r.stop_conditions,review_days:r.review_days,status:r.status==="withdrawn"?"proposed":r.status,supersedes:r.id});
  setConfirmed(false);setNotice("Revise os campos abaixo. O registro anterior será preservado.");
 }
 async function save(){
  if(!canSave)return;setBusy(true);setNotice("");
  const record={...draft,id:crypto.randomUUID(),attempt_id:attemptId||"demo"};
  try{
   if(demo)setRows(prev=>[...prev,{...record,version:"MAP-prf/1.0",created_at:new Date().toISOString()}]);
   else{
    const {data,error}=await supabase.from("map_tim01_prf").insert(record).select(columns).single();
    if(error||!data)throw Error("save");setRows(prev=>[...prev,data as Row]);
   }
   reset();setNotice(demo?"Candidato fictício salvo apenas nesta tela.":"Candidato registrado, sem confirmar causalidade ou autorizar intervenção.");
  }catch{setNotice("Não foi possível confirmar o registro. Atualize as fontes e confira o vínculo, autorização e conexão.");}
  finally{setBusy(false);}
 }
 return <section className="mt-4 space-y-4 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
  <header>
   <p className="text-xs font-semibold text-[#8A2E2B]">Projeto MAP · MAP-prf/1.0</p>
   <h3 className="mt-1 text-xl font-semibold">PRF — Ponto de Reorganização Funcional</h3>
   <p className="mt-2 text-sm">{demo?"Demonstração: utilize somente informações fictícias.":"Registro reservado ao profissional autor, com vínculo e autorização vigentes."} O PRF é um candidato teórico a investigação, não uma causa comprovada, diagnóstico, indicação automática de tratamento ou garantia de mudança.</p>
  </header>
  <div className="grid gap-2 sm:grid-cols-3 text-sm">{[["Origem possível","Experiências formadoras"],["Manutenção atual","Condições que podem sustentar o padrão"],["PRF candidato","Ponto atual cuja mudança se pretende investigar"]].map(([t,d])=><div className="rounded-xl bg-white p-3" key={t}><strong>{t}</strong><p className="mt-1 text-xs">{d}</p></div>)}</div>
  {!demo&&<button disabled={busy} onClick={()=>setRefresh(v=>v+1)} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm font-medium">Atualizar fontes do rastreamento</button>}
  {!ready&&<p role="status" className="text-sm">{loadError||"Carregando fontes e candidatos…"}</p>}
  {ready&&<>
   <p className="text-sm">Candidatos vigentes: {rows.filter(r=>!oldRows.has(r.id)&&r.status!=="withdrawn").length}. Nenhuma seleção automática de um PRF.</p>
   {rows.filter(r=>!oldRows.has(r.id)).map(r=>{
    const stale=retiredSources.has(r.retrospective_id)||!sources.some(s=>s.id===r.retrospective_id&&s.uncertainty!=="contradicted");
    return <article className="rounded-xl bg-white p-4 space-y-2 text-sm" key={r.id}><p className="text-xs font-semibold">{MAP_DOMAINS.find(d=>d.key===r.domain_key)?.label} · {statuses[r.status]}</p><h4 className="font-semibold">{r.candidate}</h4><p>Manutenção possível: {r.maintenance}</p><p>Indicador: {r.indicator}</p><p>Referência inicial: {r.baseline}</p><p>Mudança esperada: {r.expected_change}</p><p>Revisão sugerida: {r.review_days} dias após registro.</p>{stale&&<p className="font-semibold text-[#8A2E2B]">A fonte foi revisada, contrariada ou está indisponível. Reavaliar antes de utilizar.</p>}<details><summary className="cursor-pointer font-semibold">Justificativas e limites</summary><p className="mt-2">{r.rationale}</p><p>Alternativas: {r.alternatives}</p><p>Limites: {r.stop_conditions}</p></details><button className="underline text-xs font-medium" onClick={()=>revise(r)}>Criar revisão / retirar candidato</button></article>;
   })}
   <article className="rounded-xl bg-white p-4 space-y-3">
    <h4 className="font-semibold">{draft.supersedes?"Revisar candidato":"Registrar candidato a PRF"}</h4>
    <label className="block text-sm">Dimensão<select className={inputClass} value={draft.domain_key} disabled={!!draft.supersedes} onChange={e=>{setDraft({...blank,domain_key:e.target.value});setConfirmed(false);}}>{MAP_DOMAINS.map(d=><option key={d.key} value={d.key}>{d.label}</option>)}</select></label>
    <label className="block text-sm">Fonte do rastreamento<select className={inputClass} value={draft.retrospective_id} onChange={e=>patch("retrospective_id",e.target.value)}><option value="">Selecione um registro vigente</option>{draft.retrospective_id&&!validSource&&<option value={draft.retrospective_id}>Fonte anterior (reavaliar)</option>}{available.map(s=><option key={s.id} value={s.id}>{stages[s.stage]} · {s.statement.slice(0,100)}</option>)}</select></label>
    {!available.length&&<p className="text-xs text-[#8A2E2B]">Registre primeiro uma observação de padrão atual, ativação, manutenção ou possibilidade de mudança no rastreamento e atualize as fontes.</p>}
    {fields.map(f=><label className="block text-sm" key={f.key}>{f.label}<textarea rows={2} maxLength={f.max} className={inputClass} value={draft[f.key]} onChange={e=>patch(f.key,e.target.value)} placeholder={f.hint}/></label>)}
    <label className="block text-sm">Período proposto de revisão<select className={inputClass} value={draft.review_days} onChange={e=>patch("review_days",Number(e.target.value))}>{[7,14,30,60,90].map(n=><option key={n} value={n}>{n} dias</option>)}</select></label>
    <label className="block text-sm">Situação da hipótese<select className={inputClass} value={draft.status} onChange={e=>patch("status",e.target.value)}><option value="proposed">Candidato proposto</option><option value="under_review">Em investigação</option>{draft.supersedes&&<option value="withdrawn">Retirado</option>}</select></label>
    <label className="flex gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Registrei uma hipótese, não uma conclusão; qualquer acompanhamento exige concordância do paciente e avaliação profissional. {demo?"Usei apenas informações fictícias.":"Registrei somente informações necessárias e autorizadas."}</label>
    <div className="flex flex-wrap gap-2"><button disabled={!canSave} onClick={()=>void save()} className="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy?"Salvando…":"Registrar candidato"}</button><button disabled={busy} onClick={reset} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm">Limpar / cancelar revisão</button></div>
    {notice&&<p role="status" className="text-sm">{notice}</p>}
   </article>
   <details className="rounded-xl bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">Histórico de versões ({rows.length})</summary>{rows.map(r=><div key={r.id} className="mt-3 border-t border-[#E5DDD2] pt-2 text-sm"><p className="text-xs">{new Date(r.created_at).toLocaleString("pt-BR")} · {oldRows.has(r.id)?"Revisado":statuses[r.status]}</p><p>{r.candidate}</p><p className="text-xs">Indicador: {r.indicator} · Referência: {r.baseline}</p><p className="text-xs">Fonte: {r.retrospective_id} · {r.version}</p></div>)}</details>
  </>}
  <p className="text-xs">Esta etapa não executa intervenções nem comprova RFV. O planejamento e a avaliação longitudinal da reorganização serão módulos separados.</p>
 </section>;
}
