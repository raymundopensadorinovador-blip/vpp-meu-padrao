"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import {supabase} from "@/lib/supabase";
type Request={code:string;state:string;bound:boolean};
type Status={available:boolean;request:Request|null};
const labels:Record<string,string>={requested:"Aguardando conferência da equipe",approved:"Autorização registrada",closed:"Participação encerrada",withdrawn:"Consentimento retirado"};
export default function CdmEnrollmentRequest(){
 const [status,setStatus]=useState<Status|null>(null);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [demo,setDemo]=useState<Request|null>(null);
 useEffect(()=>{let active=true;async function load(){const {data,error}=await supabase.rpc("map_cdm_request_status_v1");if(active&&!error&&data)setStatus(data as Status);}void load();const {data:s}=supabase.auth.onAuthStateChange(e=>{if(e==="SIGNED_OUT"){setStatus(null);setDemo(null);}});return()=>{active=false;s.subscription.unsubscribe();};},[]);
 async function request(){
  if(busy||!status?.available||status.request)return;
  if(!window.confirm("Solicitar avaliação de participação voluntária? Esta solicitação não é consentimento para pesquisa."))return;
  setBusy(true);
  try{const {data,error}=await supabase.rpc("map_cdm_request_v1");if(error||!data)throw Error("request");setStatus(data as Status);setNotice("Solicitação registrada. Apresente o código somente à equipe responsável.");}catch{setNotice("Solicitação indisponível. Confira a autorização com a equipe.");}finally{setBusy(false);}
 }
 const current=status?.request||demo;
 return <article className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Inscrição no estudo-piloto</h2><p className="text-sm">Solicitar participação não autoriza coleta de dados. A equipe deverá conferir a elegibilidade e o termo de consentimento específico antes de liberar o TIM-01.</p>
 {current&&<><p className="text-sm font-semibold">{demo&&!status?.request?"Código fictício · ":""}{labels[current.state]}</p><p className="break-all rounded-xl bg-[#F7F3EC] p-3 text-sm">{current.code}</p><button className="text-sm underline" onClick={async()=>{try{await navigator.clipboard.writeText(current.code);setNotice("Código copiado.");}catch{setNotice("Copie o código manualmente.");}}}>Copiar código</button>{current.state==="approved"&&<Link href={current.bound?"/map/cdm-01":"/map/tim-01"} className="block text-sm font-semibold underline">{current.bound?"Abrir CDM-01":"Abrir TIM-01"}</Link>}</>}
 {!current&&status?.available&&<button disabled={busy} className="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm text-white disabled:opacity-40" onClick={()=>void request()}>Solicitar inscrição</button>}
 {!status?.available&&!status?.request&&<><p className="text-xs">A pesquisa não está disponível para esta conta. A demonstração não cria inscrição.</p><button className="rounded-xl border px-4 py-3 text-sm" onClick={()=>{setDemo({code:"SIM-"+crypto.randomUUID().slice(0,8),state:"requested",bound:false});setNotice("Solicitação fictícia criada nesta tela.");}}>Simular inscrição</button></>}
 {notice&&<p role="status" className="text-xs">{notice}</p>}</article>;
}
