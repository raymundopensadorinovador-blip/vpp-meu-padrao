"use client";

import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import {MAP_DOMAINS,summarizeMap,type MapObservation} from "@/lib/map-functional";
import {DEMO_DOMAINS,type Tim01Domain} from "@/components/Tim01Results";

const demoRows:MapObservation[]=[
 {id:"1",attempt_id:"demo",domain_key:"valor",observed_at:"2026-12-01T15:00:00Z",registered_at:"2026-12-01T15:10:00Z",response:"a",criterion_reported:"relationship",effect_reported:"both"},
 {id:"2",attempt_id:"demo",domain_key:"valor",observed_at:"2026-12-02T15:00:00Z",registered_at:"2026-12-02T15:10:00Z",response:"b",criterion_reported:"task",effect_reported:"helped"},
 {id:"3",attempt_id:"demo",domain_key:"relacoes",observed_at:"2026-12-03T15:00:00Z",registered_at:"2026-12-03T15:10:00Z",response:"mixed",criterion_reported:"unknown",effect_reported:"both"},
 {id:"4",attempt_id:"demo",domain_key:"autonomia",observed_at:"2026-12-04T15:00:00Z",registered_at:"2026-12-04T15:10:00Z",response:"b",criterion_reported:"values",effect_reported:"helped"}
];
const stateLabels={insufficient:"Dados insuficientes para descrever recorrência",recurring_a:"Resposta A recorrente nos relatos",recurring_b:"Resposta B recorrente nos relatos",varied:"Respostas variadas nos relatos"};
const fmt=(v:string)=>new Date(v).toLocaleString("pt-BR");

export default function MapFunctional({attemptId,domains,demo=false,ruleVersion,calculatedAt}:{attemptId?:string;domains?:Tim01Domain[];demo?:boolean;ruleVersion?:string;calculatedAt?:string}){
 const [rows,setRows]=useState<MapObservation[]>(demo?demoRows:[]);
 const [status,setStatus]=useState(demo?"":"Carregando mapa…");
 const [ready,setReady]=useState(demo);
 const [selected,setSelected]=useState("valor");
 useEffect(()=>{
  let active=true;
  async function load(){
   if(demo||!attemptId)return;
   setReady(false);setRows([]);setStatus("Carregando mapa…");
   try{
    const all:MapObservation[]=[];
    for(let from=0;;from+=500){
     const {data,error}=await supabase.from("map_tim01_observations").select("id,attempt_id,domain_key,observed_at,registered_at,response,criterion_reported,effect_reported").eq("attempt_id",attemptId).order("observed_at",{ascending:true}).order("id",{ascending:true}).range(from,from+499);
     if(error)throw error;
     all.push(...((data||[]) as MapObservation[]));
     if(!active)return;
     if(!data||data.length<500)break;
    }
    if(active){setRows(all);setStatus("");setReady(true);}
   }catch{if(active)setStatus("Não foi possível carregar o mapa. Os dados não serão interpretados como ausência de padrão.");}
  }
  void load();return()=>{active=false;};
 },[attemptId,demo]);
 const d=MAP_DOMAINS.find(x=>x.key===selected)||MAP_DOMAINS[0];
 const s=summarizeMap(rows,d.key);
 const predicted=(demo?DEMO_DOMAINS:domains||[]).find(x=>x.key===d.key);
 const canSuggest=predicted?.direction==="preservation" && s.state==="recurring_a";
 return <section className="mt-4 space-y-4 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
  <header>
   <p className="text-xs font-semibold text-[#8A2E2B]">Projeto MAP · MAP-funcional/1.0</p>
   <h3 className="mt-1 text-xl font-semibold">Mapa funcional individual</h3>
   <p className="mt-2 text-sm">{demo?"Exemplo fictício, sem dados de paciente.":"Leitura descritiva desta tentativa e de seus relatos posteriores."} O mapa não diagnostica, não identifica causas inconscientes nem confirma um mecanismo de proteção.</p>
   {calculatedAt&&<p className="mt-1 text-xs">Previsão original: {ruleVersion} · {fmt(calculatedAt)}</p>}
  </header>
  {status&&<p role="status" className="rounded-xl bg-white p-3 text-sm">{status}</p>}
  {ready&&<>
   <div className="grid gap-2 sm:grid-cols-2">{MAP_DOMAINS.map(x=>{const v=summarizeMap(rows,x.key);return <button key={x.key} onClick={()=>setSelected(x.key)} aria-pressed={selected===x.key} className={"rounded-xl border p-3 text-left "+(selected===x.key?"border-[#8A2E2B] bg-white":"border-[#E5DDD2] bg-[#F7F3EC]")}><span className="block text-sm font-semibold">{x.label}</span><span className="mt-1 block text-xs">{v.total} relatos · {stateLabels[v.state as keyof typeof stateLabels]}</span></button>})}</div>
   <article className="space-y-3 rounded-xl bg-white p-3">
    <h4 className="font-semibold">{d.label}</h4>
    <div className="rounded-xl bg-[#F7F3EC] p-3 text-sm"><p className="text-xs font-semibold text-[#8A2E2B]">1 · Contexto investigado</p><p>{d.context}</p></div>
    <div className="rounded-xl bg-[#F7F3EC] p-3 text-sm"><p className="text-xs font-semibold text-[#8A2E2B]">2 · Respostas relatadas</p><p>A: {d.a} — {s.a}</p><p>B: {d.b} — {s.b}</p><p>Mistas/outras: {s.mixed} · Sem oportunidade/segurança: {s.none}</p><p className="mt-1 font-semibold">{stateLabels[s.state as keyof typeof stateLabels]}</p><p className="text-xs">Regra de exibição exploratória: pelo menos 3 relatos A/B em 3 datas UTC distintas e 75% de uma resposta entre A/B. Não mede estabilidade psicológica.</p></div>
    <div className="rounded-xl bg-[#F7F3EC] p-3 text-sm"><p className="text-xs font-semibold text-[#8A2E2B]">3 · Critérios declarados pelo participante</p>{s.criteria.length?s.criteria.map(c=><p key={c.key}>{c.label}: {c.n}</p>):<p>Nenhum critério declarado.</p>}<p className="mt-1 text-xs">{s.criterionMissing} relato(s) sem essa informação. Motivo percebido, não filtro inconsciente observado.</p></div>
    <div className="rounded-xl border border-[#D8C7B1] p-3 text-sm"><p className="text-xs font-semibold text-[#8A2E2B]">4 · Hipótese de filtragem e proteção (não confirmada)</p>
     {canSuggest?<><p>{d.filter}.</p><p>{d.protection}.</p></>:<p>Não atribuir uma estratégia de proteção individual com as evidências atuais. Investigar sem induzir respostas.</p>}
     <p className="mt-2 text-xs">Previsão original: {predicted?.prediction||"Não disponível"}.</p><p className="mt-1 text-xs">Explicações alternativas a considerar: {d.alternative}.</p>
    </div>
    <div className="rounded-xl bg-[#F7F3EC] p-3 text-sm"><p className="text-xs font-semibold text-[#8A2E2B]">5 · Consequências percebidas</p>{s.effects.length?s.effects.map(e=><p key={e.key}>{e.label}: {e.n}</p>):<p>Sem avaliação de consequências.</p>}<p className="text-xs mt-1">{s.effectMissing} relato(s) sem essa informação. Não é medida de eficácia ou bem-estar.</p></div>
    <div className="rounded-xl border border-[#D8C7B1] p-3 text-sm"><p className="text-xs font-semibold text-[#8A2E2B]">6 · Próximo foco de investigação</p><p>Em quais circunstâncias essa resposta aparece ou deixa de aparecer? O que a pessoa percebe que está tentando alcançar? Quais alternativas fariam sentido naquele contexto?</p><p className="mt-1 text-xs">A origem histórica e o ponto de RFV não são determinados automaticamente.</p></div>
    <details className="text-sm"><summary className="cursor-pointer font-semibold">Evidências por data ({s.total})</summary>{rows.filter(r=>r.domain_key===d.key).map(r=><p key={r.id} className="mt-2 border-b border-[#E5DDD2] pb-2 text-xs">{fmt(r.observed_at)} · {r.response==="a"?d.a:r.response==="b"?d.b:r.response==="mixed"?"Mista/outra":"Sem oportunidade/segurança"}</p>)}</details>
   </article>
   <p className="text-xs text-[#5F564C]">Mapa recalculado com relatos disponíveis. Não reúne tentativas diferentes, não produz rótulo de personalidade e não comprova o MAP. Não expor hipóteses ao participante durante coleta prospectiva.</p>
  </>}
 </section>;
}
