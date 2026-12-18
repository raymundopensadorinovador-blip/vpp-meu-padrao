"use client";
import {useEffect,useState} from "react";
import Link from "next/link";
import CdmEnrollmentRequest from "@/components/CdmEnrollmentRequest";
import {supabase} from "@/lib/supabase";

export default function ResearchConsentPage(){
 const [status,setStatus]=useState<{recorded:boolean;active:boolean}|null>(null);
 const [message,setMessage]=useState("");
 const [busy,setBusy]=useState(false);
 async function load(){
  const {data,error}=await supabase.rpc("map_research_my_status_v1");
  if(error||!data){setStatus(null);setMessage("Entre na conta para consultar sua situação.");return;}
  setStatus(data as {recorded:boolean;active:boolean});
 }
 useEffect(()=>{void load();},[]);
 async function withdraw(){
  if(busy||!status?.active||!window.confirm("Retirar autorização de uso dos seus dados na pesquisa MAP? Isso não encerra o atendimento clínico."))return;
  setBusy(true);setMessage("");
  try{const {data,error}=await supabase.rpc("map_research_withdraw_v1");if(error||data!==true)throw Error("withdraw");setStatus({recorded:true,active:false});setMessage("Retirada registrada. Seus dados deixam de compor novas consultas de pesquisa.");}
  catch{setMessage("Não foi possível confirmar a retirada. Atualize ou contate a equipe responsável.");}
  finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]"><section className="mx-auto max-w-xl space-y-4"><Link href="/painel" className="text-sm underline">Voltar ao painel</Link><article className="rounded-3xl bg-white p-5 space-y-3"><h1 className="text-xl font-semibold">Minha participação na pesquisa MAP</h1><p className="text-sm">A participação em pesquisa é independente do atendimento clínico. Este módulo não substitui o termo completo de consentimento. A inscrição depende da aprovação do protocolo e de consentimento específico, documentado pela equipe.</p>
 {status&&<p className="font-semibold text-sm">{status.active?"Autorização de pesquisa registrada (não significa estudo ativo).":status.recorded?"Autorização retirada.":"Nenhuma autorização de pesquisa registrada."}</p>}
 {status?.active&&<button disabled={busy} onClick={()=>void withdraw()} className="rounded-xl border border-[#D8C7B1] px-4 py-3 text-sm font-semibold">Retirar autorização de pesquisa</button>}
 <p className="text-xs">A retirada bloqueia novas consultas e exportações com seus dados. Arquivos anteriormente exportados exigem gestão pela equipe conforme o protocolo. Isso não altera o vínculo clínico nem equivale à eliminação do prontuário.</p>{message&&<p role="status" className="text-sm">{message}</p>}</article><CdmEnrollmentRequest/></section></main>;
}
