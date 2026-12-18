"use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
import MapPilotPanel from "@/components/MapPilotPanel";
import {pilotFixture} from "@/lib/map-pilot";
import type {ResearchRow} from "@/lib/map-research";
function samples(){
 const rows=pilotFixture();
 const people=rows.filter(r=>r.kind==="attempt");
 const observations=rows.filter(r=>r.kind==="observation"&&r.day!==undefined);
 // The demonstration uses one session per day and four dimension choices.
 const unique=new Map<string,ResearchRow>();
 for(const r of observations)unique.set(JSON.stringify([r.person,r.day,r.domain]),{...r,version:"CDM-01/1.0"});
 const sessions:ResearchRow[]=[];
 for(const a of people)for(let day=0;day<30;day++){
  const sent=Array.from(unique.values()).some(r=>r.person===a.person&&r.day===day);
  sessions.push({kind:"session",person:a.person,attempt:a.attempt,day,status:sent?"submitted":"missing",version:"CDM-01/1.0"});
  if(sent)for(const domain of ["valor","relacoes","autonomia","flexibilidade"])if(!unique.has(JSON.stringify([a.person,day,domain])))unique.set(JSON.stringify([a.person,day,domain]),{kind:"observation",person:a.person,attempt:a.attempt,day,domain,response:"none",outcome:"inconclusive",version:"CDM-01/1.0"});
 }
 return [...people.map(a=>({kind:"participant",person:a.person})),...people,...sessions,...unique.values()];
}
const fields=["kind","person","attempt","day","domain","status","response","direction","outcome","version"] as const;
function download(rows:ResearchRow[],demo:boolean){
 const safe=(v:unknown)=>{let s=v==null?"":String(v);if(/^[=+@\-\t\r\n]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
 const blob=new Blob(["\uFEFF"+fields.join(";")+"\r\n"+rows.map(r=>fields.map(k=>safe(r[k])).join(";")).join("\r\n")],{type:"text/csv;charset=utf-8"});
 const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=(demo?"SIMULACAO-":"")+"CDM-01-v1.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
export default function CdmResearchPanel({demo,mayExport}:{demo:boolean;mayExport:boolean}){
 const [rows,setRows]=useState<ResearchRow[]|null>(demo?samples():null);
 const [message,setMessage]=useState("");
 const [refresh,setRefresh]=useState(0);
 const [busy,setBusy]=useState(false);
 useEffect(()=>{let active=true;async function load(){if(demo){setRows(samples());return;}setRows(null);setMessage("");const {data,error}=await supabase.rpc("map_cdm_research_v1",{export_requested:false});if(active){if(error||!data)setMessage("Dados CDM indisponíveis ou não autorizados.");else setRows((data as {rows:ResearchRow[]}).rows);}}void load();return()=>{active=false;};},[demo,refresh]);
 const sessions=(rows||[]).filter(r=>r.kind==="session");
 const obs=(rows||[]).filter(r=>r.kind==="observation");
 const sent=sessions.filter(r=>r.status==="submitted").length;
 const missing=sessions.filter(r=>r.status==="missing").length;
 const open=sessions.filter(r=>r.status==="open").length;
 const future=sessions.filter(r=>r.status==="future").length;
 const stopped=sessions.filter(r=>r.status==="stopped").length;
 async function exportRows(){if(!rows||busy)return;if(demo){download(rows,true);return;}if(!mayExport||!window.confirm("Exportar registros CDM pseudonimizados? Use apenas no ambiente autorizado."))return;setBusy(true);try{const {data,error}=await supabase.rpc("map_cdm_research_v1",{export_requested:true});if(error||!data)throw Error("export");download((data as {rows:ResearchRow[]}).rows,false);}catch{setMessage("Exportação CDM bloqueada ou indisponível.");}finally{setBusy(false);}}
 return <section className="space-y-4 rounded-3xl bg-white p-5"><header><p className="text-xs font-semibold text-[#8A2E2B]">CDM-01/1.0 · Coleta programada</p><h2 className="text-xl font-semibold">Cobertura diária do piloto</h2><p className="text-sm">{demo?"Dados fictícios de quatro participantes inscritos.":"Dados de participantes inscritos e autorizados."} Não mistura observações espontâneas. Uma sessão por dia e quatro dimensões por sessão.</p></header>
 {message&&<p role="status" className="text-sm">{message}</p>}{!demo&&<button className="text-sm underline" onClick={()=>setRefresh(x=>x+1)}>Atualizar CDM</button>}
 {rows&&<><div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Enviadas",sent],["Ausentes",missing],["Abertas",open],["Futuras",future],["Após encerramento",stopped]].map(([k,v])=><div className="rounded-xl bg-[#F7F3EC] p-3" key={k}><strong className="block text-xl">{v}</strong><span className="text-xs">{k}</span></div>)}</div>
 <p className="text-sm">Cobertura das sessões concluídas ou encerradas: {sent+missing?((sent/(sent+missing))*100).toFixed(1)+"%":"—"}. Abertas não enviadas, futuras e janelas interrompidas pelo encerramento não entram nesse denominador. A interrupção permanece visível.</p>
 <p className="text-xs">{obs.filter(r=>r.response==="none").length} escolhas sem oportunidade/segurança · {obs.filter(r=>r.response==="skip").length} recusas de item · {obs.filter(r=>r.response==="mixed").length} mistas · {obs.filter(r=>r.response==="a"||r.response==="b").length} direcionais. Sessão enviada não significa quatro respostas direcionais.</p>
 <button disabled={busy||(!demo&&!mayExport)} className="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm text-white disabled:opacity-40" onClick={()=>void exportRows()}>Exportar CDM {demo?"fictício":"pseudonimizado"}</button>
 <MapPilotPanel rows={rows} demo={false} scheduled/></>}
 </section>;
}
