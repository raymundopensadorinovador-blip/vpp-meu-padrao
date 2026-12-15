"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import CdmReminderAdmin from "@/components/CdmReminderAdmin";
import {supabase} from "@/lib/supabase";
type Event={event:string;at:string};
type Row={code:string;state:string;bound:boolean;day:number|null;sessions:number;events:Event[]};
type Result={authorized:boolean;enabled:boolean;rows:Row[]};
const labels:Record<string,string>={requested:"Aguardando análise",approved:"Autorizado",closed:"Encerrado",withdrawn:"Consentimento retirado",completed:"Período concluído"};
const events:Record<string,string>={requested:"Solicitação criada",approved:"Autorização registrada",bound:"TIM-01 vinculado",closed:"Participação encerrada"};
const sample:Row[]=[{code:"SIM-001",state:"approved",bound:true,day:8,sessions:6,events:[]},{code:"SIM-002",state:"requested",bound:false,day:null,sessions:0,events:[]},{code:"SIM-003",state:"completed",bound:true,day:30,sessions:27,events:[]},{code:"SIM-004",state:"closed",bound:true,day:12,sessions:9,events:[]}];
const btn="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40";
export default function Management(){
 const [result,setResult]=useState<Result|null>(null);
 const [rows,setRows]=useState<Row[]>(sample);
 const [ready,setReady]=useState(false);
 const [busy,setBusy]=useState(false);
 const [selected,setSelected]=useState("");
 const [reference,setReference]=useState("");
 const [confirmed,setConfirmed]=useState(false);
 const [notice,setNotice]=useState("");
 const [reload,setReload]=useState(0);
 const demo=!(result?.authorized&&result.enabled);
 useEffect(()=>{let alive=true;async function load(){setReady(false);setResult(null);setRows([]);const {data,error}=await supabase.rpc("map_cdm_manage_v1");if(!alive)return;if(error||!data){setNotice("Acesso real indisponível. Somente demonstração.");setRows(sample);}else{const r=data as Result;setResult(r);setRows(r.authorized&&r.enabled?r.rows:sample);}setReady(true);}void load();const {data:sub}=supabase.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){setResult(null);setRows(sample);setSelected("");setReference("");setConfirmed(false);}});return()=>{alive=false;sub.subscription.unsubscribe();};},[reload]);
 const selectedRow=rows.find(r=>r.code===selected);
 const admitted=rows.filter(r=>r.state!=="requested"&&(r.state!=="closed"||r.bound||r.events.some(e=>e.event==="approved"))).length;
 async function action(type:"approve"|"close"){
  if(busy||!selectedRow)return;
  if(type==="approve"&&(selectedRow.state!=="requested"||!confirmed||!reference.trim()))return;
  if(type==="close"&&!window.confirm("Encerrar esta participação? Não elimina dados anteriores nem o atendimento clínico."))return;
  setBusy(true);setNotice("");
  try{
   if(demo)setRows(prev=>prev.map(r=>r.code===selected?{...r,state:type==="approve"?"approved":"closed",events:[...r.events,{event:type==="approve"?"approved":"closed",at:new Date().toISOString()}]}:r));
   else{const {error}=type==="approve"?await supabase.rpc("map_cdm_approve_v1",{request_code:selected,consent_reference:reference.trim()}):await supabase.rpc("map_cdm_close_v1",{request_code:selected});if(error)throw Error("write");setReload(n=>n+1);}
   setReference("");setConfirmed(false);setNotice(demo?"Alteração fictícia, apenas nesta tela.":"Ação registrada.");
  }catch{setNotice("Não foi possível concluir a ação. Confira autorização, consentimento, situação da inscrição e limite do piloto.");}
  finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]"><section className="mx-auto max-w-4xl space-y-4">
 <Link href="/map/pesquisa" className="text-sm underline">Voltar à Central de Pesquisa</Link>
 <header className="rounded-3xl bg-white p-5"><p className="text-xs font-semibold text-[#8A2E2B]">MAP · gestão de participantes V1.0</p><h1 className="text-2xl font-bold">Participantes do piloto</h1><p className="mt-2 text-sm">{demo?"Demonstração isolada, sem envio. A gestão real exige papel de gestor, protocolo aprovado e pesquisa ativada.":"Gestão autorizada. Utilize apenas códigos do estudo, não dados clínicos."} A aprovação exige verificação externa do consentimento específico e da elegibilidade adulta. Não substitui o TCLE.</p></header>
 {notice&&<p role="status" className="rounded-xl bg-white p-3 text-sm">{notice}</p>}
 {!ready?<p>Verificando autorização…</p>:<>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Solicitações",rows.filter(r=>r.state==="requested").length],["Vagas ocupadas",admitted+"/5"],["TIM-01 vinculados",rows.filter(r=>r.bound).length],["Período concluído",rows.filter(r=>r.state==="completed").length]].map(([k,v])=><div key={k} className="rounded-xl bg-white p-4"><strong className="block text-xl">{v}</strong><span className="text-xs">{k}</span></div>)}</div>
 <p className="text-xs">Limite de cinco admissões no piloto, inclusive participantes que desistirem após admissão. Não substituir perdas silenciosamente.</p>
 <div className="flex flex-wrap gap-2">{demo?<button disabled={busy} className={btn} onClick={()=>{setRows(prev=>[...prev,{code:"SIM-"+crypto.randomUUID().slice(0,8),state:"requested",bound:false,day:null,sessions:0,events:[{event:"requested",at:new Date().toISOString()}]}]);}}>Simular nova solicitação</button>:<button className={btn} disabled={busy} onClick={()=>setReload(n=>n+1)}>Atualizar gestão</button>}</div>
 <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Inscrições</h2>{!rows.length&&<p>Nenhuma solicitação.</p>}{rows.map(r=><button key={r.code} aria-pressed={selected===r.code} onClick={()=>{setSelected(r.code);setReference("");setConfirmed(false);}} className={"block w-full rounded-xl border p-3 text-left "+(selected===r.code?"border-[#8A2E2B] bg-[#FFF8EE]":"border-[#E5DDD2]")}><strong className="block break-all text-sm">{r.code}</strong><span className="block text-xs">{labels[r.state]} · {r.bound?"TIM-01 vinculado":"Sem tentativa vinculada"}</span>{r.bound&&<span className="block text-sm">{r.sessions}/30 sessões · dia {r.day??0}</span>}</button>)}</section>
 {selectedRow&&<section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Detalhes da inscrição</h2><p className="break-all text-xs">{selectedRow.code}</p><p className="font-semibold text-sm">{labels[selectedRow.state]}</p>
 {selectedRow.state==="requested"&&<><label className="block text-sm">Referência documental do TCLE (não inserir conteúdo ou dados pessoais)<input className="mt-1 w-full rounded-xl border p-3" value={reference} maxLength={300} onChange={e=>{setReference(e.target.value);setConfirmed(false);}} placeholder={demo?"Ex.: TCLE-SIM-002":"Código do documento aprovado"}/></label><label className="flex gap-2 text-sm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> Conferi elegibilidade adulta, consentimento livre específico, identidade do participante e protocolo autorizado.</label><button className={btn} disabled={busy||!reference.trim()||!confirmed||admitted>=5} onClick={()=>void action("approve")}>Registrar autorização</button></>}
 {selectedRow.state==="approved"&&!selectedRow.bound&&<p className="text-sm">Aguardando primeira aplicação elegível do TIM-01. A vinculação é automática.</p>}
 {!["closed","withdrawn","completed"].includes(selectedRow.state)&&<button className="block rounded-xl border px-4 py-3 text-sm" disabled={busy} onClick={()=>void action("close")}>Encerrar participação</button>}
 <details><summary className="cursor-pointer text-sm font-semibold">Histórico administrativo</summary>{selectedRow.events.length?selectedRow.events.map((e,i)=><p key={i} className="mt-2 text-xs">{events[e.event]} · {new Date(e.at).toLocaleString("pt-BR")}</p>):<p className="text-xs">Sem eventos no exemplo.</p>}</details></section>}
 <CdmReminderAdmin demo={demo}/><p className="text-xs">Encerramento suspende novos registros, mas conserva histórico consentido. Retirada do consentimento exclui novas consultas científicas. Lembretes push dependem da liberação específica de envio.</p>
 </>}
 </section></main>;
}
