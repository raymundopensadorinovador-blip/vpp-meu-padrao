"use client";

import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import MapRfvFollowup from "@/components/MapRfvFollowup";

type Prf={id:string;retrospective_id:string;candidate:string;status:string;supersedes:string|null};
type Retro={id:string;uncertainty:string;supersedes:string|null};
type Draft={prf_id:string;goal:string;starting_point:string;indicator:string;target:string;followup:string;safety_limits:string;review_days:number;status:string;supersedes:string|null};
type Plan=Draft&{id:string;attempt_id:string;created_at:string;version:string};
type Decision={id:string;plan_id:string;phase:string;decision:string;created_at:string};
const blank:Draft={prf_id:"",goal:"",starting_point:"",indicator:"",target:"",followup:"",safety_limits:"",review_days:14,status:"proposal",supersedes:null};
const demoPrf:Prf={id:"demo-prf",retrospective_id:"demo-retro",candidate:"Exemplo fictício de ponto de mudança relacionado ao reconhecimento",status:"under_review",supersedes:null};
const demoPlan:Plan={...blank,id:"demo-plan",attempt_id:"demo",prf_id:"demo-prf",goal:"Ter mais liberdade para organizar meu esforço e descanso.",starting_point:"Exemplo fictício: registro inicial de cinco situações na semana.",indicator:"Número semanal de situações em que a pessoa relata esforço além do planejado, considerando o contexto.",target:"Avaliar se a pessoa relata maior liberdade de escolha, sem comprometer suas necessidades.",followup:"Conversar com o profissional sobre o que aconteceu e o que fez sentido para a pessoa.",safety_limits:"Interromper e conversar com o profissional se houver sofrimento significativo, agravamento ou desejo de parar.",created_at:"2026-09-01T11:00:00Z",version:"MAP-rfv/1.0"};
const columns="id,attempt_id,prf_id,goal,starting_point,indicator,target,followup,safety_limits,review_days,status,supersedes,created_at,version";
const cls="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3 text-sm";
const fields:{key:keyof Pick<Draft,"goal"|"starting_point"|"indicator"|"target"|"followup"|"safety_limits">;label:string;hint:string;max:number}[]=[
 {key:"goal",label:"Objetivo acordado ou a discutir",hint:"Escreva em linguagem simples, centrada no que a pessoa quer alcançar.",max:1000},
 {key:"starting_point",label:"Referência inicial",hint:"Medida, período e fonte; se não medida, explicite isso.",max:800},
 {key:"indicator",label:"Indicador observável",hint:"O que será acompanhado, em qual unidade e contexto?",max:800},
 {key:"target",label:"Resultado esperado",hint:"Uma mudança significativa e realista para a pessoa; não prometa resultados.",max:800},
 {key:"followup",label:"Acompanhamento profissional",hint:"Como e quando o plano será discutido e revisto, sem atividades automáticas.",max:1000},
 {key:"safety_limits",label:"Limites e condições de pausa",hint:"Quando interromper, reavaliar ou buscar atendimento adequado?",max:1000}
];
const fmt=(d:string)=>new Date(d).toLocaleString("pt-BR");
const stateLabel=(s:string)=>s==="paused"?"Pausado":s==="closed"?"Encerrado":"Proposta";
function decisionLabel(rows:Decision[],id:string){return rows.some(d=>d.plan_id===id&&d.decision==="withdraw")?"Concordância retirada":rows.some(d=>d.plan_id===id&&d.decision==="agree")?"Concordância registrada":rows.some(d=>d.plan_id===id&&d.decision==="decline")?"Não aceito":"Aguardando decisão";}
function PlanDetails({plan}:{plan:Plan}){
 return <div className="space-y-2 text-sm">{fields.map(f=><div key={f.key}><p className="text-xs font-semibold text-[#5F564C]">{f.label}</p><p className="whitespace-pre-wrap break-words">{plan[f.key]}</p></div>)}<p className="text-xs">Revisão proposta: {plan.review_days} dias após a definição profissional do início. Nenhum início automático.</p></div>;
}
export default function MapRfvPlan({attemptId,submittedAt,clinical=false,demo=false,shared=true}:{attemptId?:string;submittedAt?:string;clinical?:boolean;demo?:boolean;shared?:boolean}){
 const [plans,setPlans]=useState<Plan[]>(demo?[demoPlan]:[]);
 const [decisions,setDecisions]=useState<Decision[]>(demo&&clinical?[{id:"demo-agreement",plan_id:"demo-plan",phase:"response",decision:"agree",created_at:"2026-09-01T11:30:00Z"}]:[]);
 const [prfs,setPrfs]=useState<Prf[]>(demo?[demoPrf]:[]);
 const [retros,setRetros]=useState<Retro[]>(demo?[{id:"demo-retro",uncertainty:"uncertain",supersedes:null}]:[]);
 const [draft,setDraft]=useState<Draft>(blank);
 const [refresh,setRefresh]=useState(0);
 const [ready,setReady]=useState(demo);
 const [busy,setBusy]=useState(false);
 const [confirmed,setConfirmed]=useState(false);
 const [notice,setNotice]=useState("");
 const [loadError,setLoadError]=useState("");
 const eligibleTime=demo||!!(submittedAt&&Date.now()>new Date(submittedAt).getTime()+31*86400000);
 useEffect(()=>{
  let active=true;
  async function load(){
   if(demo||!attemptId)return;
   setReady(false);setLoadError("");setPlans([]);setDecisions([]);setPrfs([]);setRetros([]);
   try{
    const all:Plan[]=[]; const allDecisions:Decision[]=[]; const allPrfs:Prf[]=[]; const allRetros:Retro[]=[];
    for(let i=0;;i+=500){
     const {data,error}=await supabase.from("map_rfv_plans").select(columns).eq("attempt_id",attemptId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(i,i+499);
     if(error)throw error;all.push(...((data||[]) as Plan[]));if(!active)return;if(!data||data.length<500)break;
    }
    for(let i=0;i<all.length;i+=100){
     const ids=all.slice(i,i+100).map(p=>p.id);
     const {data,error}=await supabase.from("map_rfv_decisions").select("id,plan_id,phase,decision,created_at").in("plan_id",ids);
     if(error)throw error;allDecisions.push(...((data||[]) as Decision[]));if(!active)return;
    }
    if(clinical){
     for(let i=0;;i+=500){
      const {data,error}=await supabase.from("map_tim01_prf").select("id,retrospective_id,candidate,status,supersedes").eq("attempt_id",attemptId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(i,i+499);
      if(error)throw error;allPrfs.push(...((data||[]) as Prf[]));if(!active)return;if(!data||data.length<500)break;
     }
     for(let i=0;;i+=500){
      const {data,error}=await supabase.from("map_tim01_retrospective").select("id,uncertainty,supersedes").eq("attempt_id",attemptId).order("created_at",{ascending:true}).order("id",{ascending:true}).range(i,i+499);
      if(error)throw error;allRetros.push(...((data||[]) as Retro[]));if(!active)return;if(!data||data.length<500)break;
     }
    }
    if(active){setPlans(all);setDecisions(allDecisions);setPrfs(allPrfs);setRetros(allRetros);setReady(true);}
   }catch{if(active)setLoadError("Não foi possível carregar o planejamento. Atualize para tentar novamente.");}
  }
  void load();return()=>{active=false;};
 },[attemptId,demo,clinical,refresh]);
 const oldPlans=new Set(plans.map(p=>p.supersedes).filter(Boolean));
 const oldPrfs=new Set(prfs.map(p=>p.supersedes).filter(Boolean));
 const oldRetros=new Set(retros.map(r=>r.supersedes).filter(Boolean));
 const currentPrfs=prfs.filter(p=>p.status==="under_review"&&!oldPrfs.has(p.id)&&!oldRetros.has(p.retrospective_id)&&retros.some(r=>r.id===p.retrospective_id&&r.uncertainty!=="contradicted"));
 const validPrf=currentPrfs.some(p=>p.id===draft.prf_id);
 const usedPrfs=new Set(plans.map(p=>p.prf_id));
 const allowedSource=draft.supersedes?validPrf:validPrf&&!usedPrfs.has(draft.prf_id);
 const canSave=clinical&&ready&&eligibleTime&&!busy&&confirmed&&fields.every(f=>draft[f.key].trim().length>0)&&(draft.status==="proposal"?allowedSource:!!draft.supersedes);
 function patch<K extends keyof Draft>(key:K,value:Draft[K]){setDraft(d=>({...d,[key]:value}));setConfirmed(false);}
 function reset(){setDraft(blank);setConfirmed(false);}
 function revise(p:Plan){setDraft({prf_id:p.prf_id,goal:p.goal,starting_point:p.starting_point,indicator:p.indicator,target:p.target,followup:p.followup,safety_limits:p.safety_limits,review_days:p.review_days,status:p.status,supersedes:p.id});setConfirmed(false);setNotice("Nova versão exige nova decisão do paciente. O histórico permanece.");}
 async function save(){
  if(!canSave)return;setBusy(true);setNotice("");
  const record={...draft,id:crypto.randomUUID(),attempt_id:attemptId||"demo"};
  try{
   if(demo)setPlans(prev=>[...prev,{...record,created_at:new Date().toISOString(),version:"MAP-rfv/1.0"}]);
   else{if(!attemptId)throw Error("attempt");const {data,error}=await supabase.from("map_rfv_plans").insert(record).select(columns).single();if(error||!data)throw Error("save");setPlans(prev=>[...prev,data as Plan]);}
   reset();setNotice(demo?"Versão fictícia salva somente nesta tela.":"Versão registrada. Não inicia acompanhamento automaticamente.");
  }catch{setNotice("Não foi possível confirmar o registro. Confira a fonte, o vínculo e a autorização.");}
  finally{setBusy(false);}
 }
 async function decide(p:Plan,value:"agree"|"decline"|"withdraw"){
  if(clinical||busy)return;
  if(!window.confirm(value==="withdraw"?"Retirar minha concordância com esta versão?":"Registrar sua decisão sobre esta proposta?"))return;
  setBusy(true);setNotice("");
  const row={id:crypto.randomUUID(),plan_id:p.id,phase:value==="withdraw"?"withdrawal":"response",decision:value};
  try{
   if(demo)setDecisions(prev=>[...prev,{...row,created_at:new Date().toISOString()}]);
   else{const {data,error}=await supabase.from("map_rfv_decisions").insert(row).select("id,plan_id,phase,decision,created_at").single();if(error||!data)throw Error("decision");setDecisions(prev=>[...prev,data as Decision]);}
   setNotice(demo?"Decisão fictícia registrada apenas nesta tela.":"Decisão registrada. Converse com seu profissional; isto não inicia tratamento.");
  }catch{setNotice("Não foi possível confirmar a decisão. Atualize e confira o vínculo ou uma possível versão nova.");}
  finally{setBusy(false);}
 }
 return <section className="mt-4 space-y-4 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
  <header><p className="text-xs font-semibold text-[#8A2E2B]">Projeto MAP · MAP-rfv/1.0</p><h3 className="mt-1 text-xl font-semibold">Planejamento da RFV</h3><p className="mt-2 text-sm">{demo?"Demonstração com dados fictícios, sem envio.":"Propostas de acompanhamento compartilhadas com o paciente."} Não é tratamento autônomo, diagnóstico ou comprovação de reorganização. A concordância é voluntária e não substitui consentimento clínico nem de pesquisa.</p></header>
  {!demo&&<button onClick={()=>setRefresh(n=>n+1)} disabled={busy} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm">Atualizar planejamento</button>}
  {!eligibleTime&&<p className="text-sm">O planejamento experimental só é disponibilizado depois da janela de observação de 30 dias e do prazo de registro de um dia. O cuidado clínico habitual não precisa esperar essa janela.</p>}
  {!ready?<p role="status" className="text-sm">{loadError||"Carregando planejamento…"}</p>:<>
   {!plans.length&&<p className="text-sm">Nenhuma proposta registrada.</p>}
   {plans.filter(p=>!oldPlans.has(p.id)).map(p=>{
    const d=decisionLabel(decisions,p.id),stale=clinical&&!currentPrfs.some(r=>r.id===p.prf_id);
    return <article key={p.id} className="space-y-3 rounded-xl bg-white p-4"><p className="text-xs font-semibold">{stateLabel(p.status)} · {d}</p><PlanDetails plan={p}/>
     {stale&&<p className="text-sm font-semibold text-[#8A2E2B]">O PRF está indisponível, substituído ou não está em investigação. Reavalie o plano.</p>}
     {!shared&&!clinical&&<p className="text-sm">Compartilhamento revogado. Não aceite novas propostas sem reavaliar o vínculo e a autorização.</p>}
     {clinical?<button onClick={()=>revise(p)} disabled={busy} className="text-sm font-semibold underline">Revisar / pausar / encerrar</button>:<div className="flex flex-wrap gap-2">
      {p.status==="proposal"&&shared&&d==="Aguardando decisão"&&<><button disabled={busy} onClick={()=>void decide(p,"agree")} className="rounded-xl bg-[#2F2A24] px-3 py-2 text-sm text-white">Concordo com a proposta</button><button disabled={busy} onClick={()=>void decide(p,"decline")} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm">Não concordo</button></>}
      {d==="Concordância registrada"&&<button disabled={busy} onClick={()=>void decide(p,"withdraw")} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm">Retirar concordância</button>}
     </div>}
     <MapRfvFollowup key={p.id} planId={p.id} indicator={p.indicator} reviewDays={p.review_days} clinical={clinical} demo={demo} eligible={shared&&p.status==="proposal"&&d==="Concordância registrada"&&!stale}/>
    </article>;
   })}
   {clinical&&eligibleTime&&<article className="space-y-3 rounded-xl bg-white p-4">
    <h4 className="font-semibold">{draft.supersedes?"Revisar proposta":"Criar proposta de acompanhamento"}</h4>
    <p className="text-xs">Todos os campos abaixo serão visíveis ao paciente. Não inclua gabaritos, hipóteses inconscientes, notas privadas ou dados de terceiros.</p>
    <label className="block text-sm">PRF em investigação<select className={cls} value={draft.prf_id} disabled={!!draft.supersedes} onChange={e=>patch("prf_id",e.target.value)}><option value="">Selecione</option>{draft.prf_id&&(draft.supersedes||!validPrf)&&<option value={draft.prf_id}>Fonte da versão anterior</option>}{!draft.supersedes&&currentPrfs.filter(p=>!usedPrfs.has(p.id)).map(p=><option key={p.id} value={p.id}>{p.candidate}</option>)}</select></label>
    {!draft.supersedes&&!currentPrfs.some(p=>!usedPrfs.has(p.id))&&<p className="text-xs">Registre ou revise um PRF para Em investigação e atualize o planejamento. Cada PRF tem uma cadeia de versões.</p>}
    {fields.map(f=><label className="block text-sm" key={f.key}>{f.label}<textarea className={cls} rows={2} maxLength={f.max} placeholder={f.hint} value={draft[f.key]} onChange={e=>patch(f.key,e.target.value)}/></label>)}
    <label className="block text-sm">Prazo sugerido de revisão<select className={cls} value={draft.review_days} onChange={e=>patch("review_days",Number(e.target.value))}>{[7,14,30,60,90].map(n=><option value={n} key={n}>{n} dias</option>)}</select></label>
    <label className="block text-sm">Situação<select className={cls} value={draft.status} onChange={e=>patch("status",e.target.value)}><option value="proposal">Proposta</option>{draft.supersedes&&<><option value="paused">Pausado</option><option value="closed">Encerrado</option></>}</select></label>
    <label className="flex gap-2 text-xs"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Revisei o texto que será compartilhado, os limites e a necessidade de decisão voluntária. {demo?"Usei dados fictícios.":"Não incluí notas privadas."}</label>
    <div className="flex gap-2 flex-wrap"><button disabled={!canSave} onClick={()=>void save()} className="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40">{busy?"Registrando…":"Registrar versão"}</button><button disabled={busy} onClick={reset} className="rounded-xl border border-[#D8C7B1] px-3 py-2 text-sm">Cancelar / limpar</button></div>
   </article>}
   <details className="rounded-xl bg-white p-3"><summary className="cursor-pointer text-sm font-semibold">Histórico de versões e decisões ({plans.length})</summary>{plans.map(p=><article key={p.id} className="mt-3 space-y-2 border-t border-[#E5DDD2] pt-2"><p className="text-xs">{fmt(p.created_at)} · {oldPlans.has(p.id)?"Versão anterior":stateLabel(p.status)} · {decisionLabel(decisions,p.id)}</p><PlanDetails plan={p}/>{oldPlans.has(p.id)&&<MapRfvFollowup key={p.id} planId={p.id} indicator={p.indicator} reviewDays={p.review_days} clinical={clinical} demo={demo} historical/>}{decisions.filter(d=>d.plan_id===p.id).map(d=><p key={d.id} className="text-xs">{fmt(d.created_at)} · {d.decision==="agree"?"Concordou":d.decision==="decline"?"Não concordou":"Retirou concordância"}</p>)}{!clinical&&oldPlans.has(p.id)&&decisionLabel(decisions,p.id)==="Concordância registrada"&&<button disabled={busy} onClick={()=>void decide(p,"withdraw")} className="text-xs underline">Retirar concordância desta versão anterior</button>}</article>)}</details>
  </>}
  {notice&&<p role="status" className="text-sm">{notice}</p>}
  <p className="text-xs">O acompanhamento longitudinal está vinculado a cada versão. A avaliação permanece descritiva e profissional, sem comprovação automática de RFV.</p>
 </section>;
}
