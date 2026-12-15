"use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
type Summary={authorized:boolean;push_ready?:boolean;opted_in?:number;accepted?:number;failed?:number;skipped?:number;unknown?:number};
export default function CdmReminderAdmin({demo}:{demo:boolean}){
 const [data,setData]=useState<Summary|null>(null);
 const [err,setErr]=useState(false);
 const [refresh,setRefresh]=useState(0);
 useEffect(()=>{let active=true;setData(null);setErr(false);if(demo){setData({authorized:true,push_ready:false,opted_in:3,accepted:12,failed:1,skipped:2,unknown:1});return;}async function load(){const {data,error}=await supabase.rpc("map_cdm_reminder_admin_v1");if(active){if(error||!data)setErr(true);else setData(data as Summary);}}void load();return()=>{active=false;};},[demo,refresh]);
 return <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-lg font-semibold">Auditoria de lembretes</h2><p className="text-xs">{demo?"Dados fictícios independentes.":"Contagens administrativas agregadas."} Aceito pelo provedor não significa recebido ou lido no aparelho.</p>
 {err?<p className="text-sm">Consulta indisponível.</p>:!data?<p className="text-sm">Consultando…</p>:!data.authorized?<p className="text-sm">Acesso não autorizado.</p>:<><p className="font-semibold text-sm">{data.push_ready?"Liberação do banco ativa; entrega depende do serviço":"Envio push bloqueado"}</p><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{[["Preferências ativas",data.opted_in],["Aceitos pelo provedor",data.accepted],["Falhas",data.failed],["Cancelados antes do envio",data.skipped],["Indeterminados / reservados",data.unknown]].map(([k,v])=><div key={k} className="rounded-xl bg-[#F7F3EC] p-3"><strong className="block text-xl">{v??"—"}</strong><span className="text-xs">{k}</span></div>)}</div></>}
 {!demo&&<button className="text-sm underline" onClick={()=>setRefresh(n=>n+1)}>Atualizar auditoria</button>}<p className="text-xs">Um envio tentado por janela. Não repetir automaticamente uma tentativa de resultado incerto.</p></section>;
}
