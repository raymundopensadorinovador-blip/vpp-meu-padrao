"use client";
import {useMemo,useState} from "react";
import Link from "next/link";
import {simulatePilot,simulationChecks,SIM_VERSION} from "@/lib/map-simulation";
import MapPilotPanel from "@/components/MapPilotPanel";
const pct=(v:number|null)=>v===null?"—":(100*v).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
const labels:Record<string,string>={active:"Em acompanhamento",completed:"Concluído",closed:"Encerrado",withdrawn:"Consentimento retirado",submitted:"Enviado",missing:"Ausente",stopped:"Interrompido",future:"Futuro"};
const btn="rounded-xl border border-[#D8C7B1] px-4 py-2 text-sm font-semibold disabled:opacity-40";
export default function Simulation(){
 const [day,setDay]=useState(0);
 const [withdraw,setWithdraw]=useState(false);
 const [person,setPerson]=useState("SIM-001");
 const s=useMemo(()=>simulatePilot(day,withdraw),[day,withdraw]);
 const checks=useMemo(()=>simulationChecks(),[]);
 const selected=s.registry.find(p=>p.code===person);
 const sessions=s.rows.filter(r=>r.kind==="session"&&r.person===person);
 const obs=s.rows.filter(r=>r.kind==="observation"&&r.person===person);
 const [filter,setFilter]=useState("all");
 const exportCsv=()=>{
  const keys=["kind","person","attempt","day","domain","status","response","direction","outcome","version"] as const;
  const csv="\uFEFF"+keys.join(";")+"\r\n"+s.rows.map(r=>keys.map(k=>'"'+String(r[k]??"").replaceAll('"','""')+'"').join(";")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="SIMULACAO-MAP-dia-"+day+".csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 return <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]"><section className="mx-auto max-w-5xl space-y-4">
 <Link href="/map/pesquisa" className="text-sm underline">Voltar à Central de Pesquisa</Link>
 <header className="rounded-3xl bg-white p-5 space-y-2"><p className="text-xs font-semibold text-[#8A2E2B]">{SIM_VERSION} · LABORATÓRIO ISOLADO</p><h1 className="text-2xl font-bold">Simulação científica de 30 dias</h1><p className="text-sm">Cinco participantes inteiramente fictícios. Nenhum dado pessoal, conta real, envio de push ou gravação no banco. O relógio é virtual; não altera o calendário real. Os padrões são construídos para testar o motor e não constituem evidência psicológica.</p></header>
 <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Relógio da simulação</h2><p className="text-2xl font-bold">{day}/30 dias encerrados</p><input aria-label="Dias encerrados" type="range" min="0" max="30" value={day} onChange={e=>setDay(Number(e.target.value))} className="w-full accent-[#8A2E2B]"/><div className="flex flex-wrap gap-2"><button className={btn} disabled={day===30} onClick={()=>setDay(d=>Math.min(30,d+1))}>Avançar 1 dia</button><button className={btn} onClick={()=>setDay(14)}>Final da fase inicial</button><button className={btn} onClick={()=>setDay(30)}>Concluir 30 dias</button><button className={btn} onClick={()=>{setDay(0);setWithdraw(false);setFilter("all");}}>Reiniciar</button></div><p className="text-xs">{day<14?"Fase inicial: sem avaliação posterior concluída.":day<30?"Fase posterior em andamento.":"As duas fases foram encerradas."}</p><label className="flex gap-2 text-sm"><input type="checkbox" checked={withdraw} onChange={e=>setWithdraw(e.target.checked)}/> Simular retirada do consentimento de SIM-005 após o dia 10 (remover dados de novas consultas, manter estado administrativo fictício).</label></section>
 <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Cobertura e auditoria</h2><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{[["Sessões enviadas",s.submitted],["Ausentes",s.missing],["Interrompidas",s.stopped],["Futuras",s.future],["Cobertura operacional",pct(s.coverage)],["Participantes analisáveis",s.analysis.included]].map(([k,v])=><div key={k} className="rounded-xl bg-[#F7F3EC] p-3"><strong className="block text-xl">{v}</strong><span className="text-xs">{k}</span></div>)}</div><p className="text-xs">Cobertura = enviadas / (enviadas + ausentes), sem janelas interrompidas ou futuras. A retirada exclui o participante da consulta; não representa melhora da adesão.</p><p className="text-sm">{s.compatible} compatíveis · {s.incompatible} incompatíveis · {s.inconclusive} inconclusivas (todas as fases).</p></section>
 <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Participantes fictícios</h2>{s.registry.map(p=><button key={p.code} className={"w-full rounded-xl border p-3 text-left "+(person===p.code?"border-[#8A2E2B] bg-[#FFF8EE]":"border-[#E5DDD2]")} onClick={()=>setPerson(p.code)}><strong>{p.code} · {labels[p.state]}</strong><p className="text-xs">{p.description} · {p.sent}/30 sessões administrativas</p></button>)}
 {selected&&<><h3 className="font-semibold">{selected.code} — calendário de pesquisa</h3>{selected.removed?<p className="text-sm">Dados retirados das consultas científicas.</p>:<><div className="grid grid-cols-6 gap-2">{sessions.map(r=><div key={r.day} className={"rounded-lg p-2 text-center text-xs "+(r.status==="submitted"?"bg-[#DDEFE8]":r.status==="missing"?"bg-[#F2E0DC]":"bg-[#F7F3EC]")}><strong>{(r.day??0)+1}</strong><p>{labels[r.status||""]}</p></div>)}</div><label className="block text-sm">Filtrar auditoria<select className="ml-2 rounded-lg border p-2" value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Todos</option><option value="compatible">Compatíveis</option><option value="incompatible">Incompatíveis</option><option value="inconclusive">Inconclusivos</option></select></label><div className="max-h-72 overflow-y-auto space-y-1">{obs.filter(r=>filter==="all"||r.outcome===filter).map((r,i)=><p key={i} className="border-b p-2 text-xs">Dia {(r.day??0)+1} · {r.domain} · {r.response} · {r.outcome}</p>)}</div></>}</>}
 </section>
 <MapPilotPanel rows={s.rows} demo={false} scheduled/>
 <section className="rounded-3xl bg-white p-5 space-y-2"><h2 className="text-lg font-semibold">Verificações do motor</h2><p className="text-xs">Cenário completo fixo, independente do relógio e da opção de retirada.</p>{checks.map(c=><p key={c.label} className="text-sm">{c.ok?"OK":"FALHA"} · {c.label}</p>)}<button className={btn} onClick={exportCsv}>Exportar CSV fictício da etapa atual</button></section>
 <p className="text-xs">Simulação local de dados e motor analítico. Não equivale a teste de autenticação de múltiplas contas, entrega de notificações ou validação científica. Não permite ativar a pesquisa real.</p>
 </section></main>;
}
