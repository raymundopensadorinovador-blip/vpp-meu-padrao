"use client";
import {useEffect,useState} from "react";
import {supabase} from "@/lib/supabase";
type Pref={enabled:boolean;available:boolean;push_ready:boolean};
export default function CdmReminderPreference({demo}:{demo:boolean}){
 const [pref,setPref]=useState<Pref>({enabled:false,available:false,push_ready:false});
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 const [ready,setReady]=useState(demo);
 useEffect(()=>{let alive=true;setReady(false);setPref({enabled:false,available:false,push_ready:false});if(demo){setReady(true);return;}async function load(){const {data,error}=await supabase.rpc("map_cdm_reminder_preference_v1");if(!alive)return;if(error||!data)setNotice("Preferência indisponível.");else setPref(data as Pref);setReady(true);}void load();return()=>{alive=false;};},[demo]);
 async function toggle(){if(busy||(!demo&&!pref.available&&!pref.enabled))return;setBusy(true);setNotice("");try{if(demo){setPref(p=>({...p,enabled:!p.enabled}));setNotice("Preferência simulada, sem envio de push.");}else{const {data,error}=await supabase.rpc("map_cdm_set_reminder_v1",{opt_in:!pref.enabled});if(error||!data)throw Error("preference");setPref(data as Pref);setNotice("Preferência registrada.");}}catch{setNotice("Não foi possível registrar a preferência.");}finally{setBusy(false);}}
 return <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="font-semibold">Lembretes opcionais</h2><p className="text-sm">Um lembrete neutro por janela diária, previsto para as 21h (horário de Brasília), somente se ainda houver tempo para responder. Você pode desativá-lo sem prejudicar a participação.</p><p className="text-xs">Os avisos não apresentam respostas, previsões ou informação clínica. O recebimento também depende da permissão de notificações do aparelho.</p>
 <p className="text-sm font-semibold">{demo?"Demonstração — sem envio":pref.push_ready?"Envio disponível conforme autorização e aparelho":"Envio push ainda desabilitado"}</p>
 <button disabled={!ready||busy||(!demo&&!pref.available&&!pref.enabled)} onClick={()=>void toggle()} className="rounded-xl border border-[#D8C7B1] px-4 py-3 text-sm font-semibold disabled:opacity-40">{pref.enabled?"Desativar lembretes":"Quero receber lembretes"}</button><p className="text-xs">Preferência: {pref.enabled?"ativada":"desativada"}. Não há envio de emergência ou garantia de entrega.</p>
 {notice&&<p role="status" className="text-sm">{notice}</p>}</section>;
}
