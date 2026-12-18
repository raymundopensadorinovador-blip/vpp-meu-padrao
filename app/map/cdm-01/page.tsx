"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import CdmReminderPreference from "@/components/CdmReminderPreference";
import {supabase} from "@/lib/supabase";
const ITEMS=[
 {label:"Reconhecimento e desempenho",context:"Depois de um esforço, houve crítica ou falta de reconhecimento?",a:"Aumentei meu esforço ou busquei aprovação para recuperar reconhecimento.",b:"Mantive o esforço planejado ou ajustei apenas o necessário."},
 {label:"Relacionamentos",context:"Houve uma discordância com alguém importante, em condição segura?",a:"Evitei expressar minha opinião ou escondi o que sentia.",b:"Expressei minha opinião ou negociei a diferença."},
 {label:"Decisões",context:"Houve uma escolha pessoal que eu tinha condições de tomar?",a:"Adiei a decisão até receber aprovação de alguém.",b:"Decidi assumindo a responsabilidade, com ou sem pedir ajuda."},
 {label:"Aprendizagem",context:"Recebi uma informação nova que contrariava minha forma habitual de agir?",a:"Mantive a estratégia anterior sem experimentar outra.",b:"Considerei a informação e experimentei ou ajustei minha estratégia."}
] as const;
type Session={day:number;answers:string[]};
type Status={active:boolean;version:string;day?:number;window_end?:string|null;sessions?:Session[]};
const btn="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40";
export default function CdmPage(){
 const [status,setStatus]=useState<Status|null>(null);
 const [demo,setDemo]=useState(true);
 const [demoDay,setDemoDay]=useState(0);
 const [demoRows,setDemoRows]=useState<Session[]>([]);
 const [answers,setAnswers]=useState<string[]>(["","","",""]);
 const [busy,setBusy]=useState(false);
 const [ready,setReady]=useState(false);
 const [notice,setNotice]=useState("");
 const [refresh,setRefresh]=useState(0);
 useEffect(()=>{
  let active=true;
  async function load(){
   setReady(false);setStatus(null);setAnswers(["","","",""]);
   try{
    const {data:u,error:ue}=await supabase.auth.getUser();if(ue||!u.user)throw Error("auth");
    const {data,error}=await supabase.rpc("map_cdm_status_v1");if(error||!data)throw Error("status");
    if(active){const s=data as Status;setStatus(s);setDemo(!s.active);setNotice(s.active?"":"Coleta real não disponível para esta conta. Use apenas exemplos fictícios.");}
   }catch{if(active){setDemo(true);setNotice("Não foi possível verificar a inscrição. Nenhum envio real disponível.");}}
   finally{if(active)setReady(true);}
  }
  void load();
  const {data:sub}=supabase.auth.onAuthStateChange(event=>{if(event==="SIGNED_OUT"){setStatus(null);setDemo(true);setAnswers(["","","",""]);setDemoRows([]);setNotice("Sessão encerrada. Somente demonstração.");}});
  return()=>{active=false;sub.subscription.unsubscribe();};
 },[refresh]);
 const day=demo?demoDay:status?.day??-1;
 const rows=demo?demoRows:status?.sessions??[];
 const saved=rows.some(r=>r.day===day);
 const allowed=ready&&day>=0&&day<30&&!saved&&(demo||status?.active===true);
 const complete=answers.every(Boolean);
 async function submit(){
  if(!allowed||!complete||busy)return;
  if(!window.confirm(demo?"Salvar respostas fictícias nesta demonstração?":"Enviar as quatro respostas desta janela? Depois do envio não será possível alterá-las."))return;
  setBusy(true);setNotice("");
  try{
   if(demo)setDemoRows(prev=>[...prev,{day,answers:[...answers]}]);
   else{
    const {data,error}=await supabase.rpc("map_cdm_submit_v1",{expected_day:day,responses:answers});
    if(error||!data)throw Error("submit");
    setStatus(prev=>prev?{...prev,sessions:[...(prev.sessions||[]),data as Session]}:prev);
   }
   setAnswers(["","","",""]);setNotice(demo?"Sessão fictícia registrada apenas nesta tela.":"Sessão registrada. Obrigado por participar.");
  }catch{setNotice("Não foi possível confirmar o envio. Atualize a situação antes de tentar novamente. Uma sessão não pode ser duplicada.");}
  finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]"><section className="mx-auto max-w-2xl space-y-4">
 <Link href="/painel" className="text-sm underline">Voltar ao painel</Link>
 <header className="rounded-3xl bg-white p-5"><p className="text-xs font-semibold text-[#8A2E2B]">Projeto MAP · CDM-01/1.0</p><h1 className="mt-1 text-2xl font-bold">Coleta Diária do MAP</h1><p className="mt-2 text-sm">{demo?"Demonstração: somente informações fictícias, sem envio.":"Participação voluntária na coleta programada."} Não há respostas certas ou erradas. Não é atendimento clínico.</p></header>
 {notice&&<p role="status" className="rounded-xl bg-white p-3 text-sm">{notice}</p>}
 {!ready?<p>Verificando inscrição…</p>:<>
 <div className="rounded-3xl bg-white p-5 space-y-3"><div className="flex justify-between"><strong>{rows.length}/30 sessões registradas</strong><span className="text-sm">{day>=30?"Período encerrado":day<0?"Aguardando início":"Dia "+(day+1)}</span></div>
 <div className="grid grid-cols-6 gap-2">{Array.from({length:30},(_,i)=>{const state=rows.some(r=>r.day===i)?"Registrado":i<day?"Sem registro":i===day?"Disponível":"Futuro";return <div key={i} title={state} className={"rounded-lg p-2 text-center text-xs "+(state==="Registrado"?"bg-[#DDEFE8]":state==="Sem registro"?"bg-[#F2E0DC]":i===day?"border border-[#8A2E2B]":"bg-[#F7F3EC]")}><strong>{i+1}</strong><span className="block text-[10px]">{state==="Registrado"?"Enviado":state==="Sem registro"?"Ausente":state==="Disponível"?"Hoje":"Futuro"}</span></div>;})}</div>
 <p className="text-xs">As primeiras 14 janelas são de observação inicial; as 16 seguintes, de verificação. Não há pontuação nem previsão visível ao participante.</p>
 {!demo&&status?.window_end&&<p className="text-xs">Encerramento da janela: {new Date(status.window_end).toLocaleString("pt-BR")}. A hora do servidor define o prazo.</p>}
 <div className="flex gap-2 flex-wrap">{demo?<><button disabled={busy||demoDay>=30} className={btn} onClick={()=>{setDemoDay(d=>d+1);setAnswers(["","","",""]);setNotice("Dia simulado avançado. Dias não enviados permanecem ausentes.");}}>Avançar dia simulado</button><button disabled={busy} onClick={()=>{setDemoRows([]);setDemoDay(0);setAnswers(["","","",""]);setNotice("Demonstração reiniciada.");}} className="rounded-xl border px-3 py-2 text-sm">Reiniciar</button></>:<button disabled={busy} onClick={()=>setRefresh(v=>v+1)} className="rounded-xl border px-3 py-2 text-sm">Atualizar situação</button>}</div></div>
 <CdmReminderPreference demo={demo}/>
 {allowed&&<article className="rounded-3xl bg-white p-5 space-y-4"><h2 className="font-semibold">Registro desta janela</h2><p className="text-sm">Considere somente o período desde o início da janela atual. Responda de preferência perto do encerramento. Para cada questão, considere a situação natural mais recente, sem provocar situações ou mudar sua conduta. Se não aconteceu ou não era seguro, marque essa opção. Você pode preferir não responder.</p>
 {ITEMS.map((q,i)=><fieldset key={q.label} className="space-y-2 border-t border-[#E5DDD2] pt-3"><legend className="font-semibold text-sm">{i+1}. {q.label}</legend><p className="text-sm">{q.context}</p>{[["a",q.a],["b",q.b],["mixed","Outra reação, ambas ou não sei identificar."],["none","Não houve oportunidade ou não era seguro."],["skip","Prefiro não responder."]].map(([v,l])=><label className="flex gap-2 rounded-xl border border-[#E5DDD2] p-3 text-sm" key={v}><input type="radio" name={"cdm-"+i} checked={answers[i]===v} onChange={()=>setAnswers(prev=>prev.map((a,j)=>i===j?v:a))}/>{l}</label>)}</fieldset>)}
 <p className="text-xs">{answers.filter(Boolean).length}/4 escolhas. Não há preenchimento retroativo de janelas encerradas.</p><button className={btn} disabled={!complete||busy} onClick={()=>void submit()}>{busy?"Registrando…":"Enviar sessão diária"}</button></article>}
 {saved&&<p className="rounded-xl bg-white p-4 text-sm">Sessão desta janela já registrada. Não é possível enviar novamente.</p>}
 <details className="rounded-xl bg-white p-4"><summary className="cursor-pointer font-semibold text-sm">Histórico de minhas sessões ({rows.length})</summary>{[...rows].reverse().map(r=><div key={r.day} className="mt-2 border-t border-[#E5DDD2] pt-2 text-sm"><strong>Dia {r.day+1}</strong>{r.answers.map((a,i)=><p className="text-xs" key={i}>{ITEMS[i].label}: {a==="a"?ITEMS[i].a:a==="b"?ITEMS[i].b:a==="mixed"?"Outra/mista":a==="none"?"Sem oportunidade/segurança":"Prefiro não responder"}</p>)}</div>)}</details>
 <p className="text-xs">A participação não condiciona seu atendimento. Você pode interromper o registro ou <Link className="underline" href="/map/pesquisa/participacao">retirar a autorização de pesquisa</Link>. O aplicativo não é monitorado em tempo real.</p>
 </>}
 </section></main>;
}
