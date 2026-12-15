"use client";

import {useEffect,useMemo,useState} from "react";
import Link from "next/link";
import MapPilotPanel from "@/components/MapPilotPanel";
import CdmResearchPanel from "@/components/CdmResearchPanel";
import {supabase} from "@/lib/supabase";
import {HYPOTHESES,DOMAINS,VERDICTS,compare,makeDemo,type Dataset,type ResearchRow,type HypothesisReview} from "@/lib/map-research";

type Access={authorized:boolean;enabled:boolean;may_export:boolean;protocol:string};
const cls="mt-1 w-full rounded-xl border border-[#D8C7B1] bg-white p-3 text-sm";
const btn="rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40";
const pct=(n:number|null)=>n===null?"—":(n*100).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
const name=(xs:readonly(readonly string[])[],v?:string)=>xs.find(x=>x[0]===v)?.[1]||v||"—";
const kinds=[["participant","Participante"],["attempt","Tentativa"],["prediction","Previsão"],["observation","Observação"],["prf","PRF"],["plan","Plano RFV"],["rfv","Autorrelato RFV"],["review","Revisão RFV"]] as const;
const outcomes=[["compatible","Compatível"],["incompatible","Incompatível"],["inconclusive","Inconclusivo"]] as const;
const directions=[["preservation","Preservação"],["flexibility","Flexibilidade"],["inconclusive","Inconclusiva"],["incomplete","Incompleta"]] as const;
const csvColumns=["kind","person","attempt","domain","version","answered","direction","beneficial","potentially_harmful","day","response","criterion","effect","outcome","prf","plan","status","started","withdrawn","superseded","autonomy","discomfort","change","context","pause","assessment"] as const;
function saveCsv(rows:ResearchRow[],demo:boolean){
 const cell=(value:unknown)=>{let v=value===null||value===undefined?"":String(value);if(typeof value==="string"&&/^[=+\-@\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
 const csv="\uFEFF"+csvColumns.join(";")+"\r\n"+rows.map(r=>csvColumns.map(k=>cell(r[k])).join(";")).join("\r\n");
 const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=(demo?"SIMULACAO-":"")+"MAP-research-v1.csv";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function Stats({rows}:{rows:ResearchRow[]}){
 const people=rows.filter(r=>r.kind==="participant").length;
 const attempts=rows.filter(r=>r.kind==="attempt");
 const preds=rows.filter(r=>r.kind==="prediction");
 const s=compare(rows);
 const withTests=new Set(attempts.map(r=>r.person)).size;
 const withObs=new Set(rows.filter(r=>r.kind==="observation").map(r=>r.person)).size;
 const withRfv=new Set(rows.filter(r=>r.kind==="rfv").map(r=>r.person)).size;
 const noObs=attempts.filter(a=>!rows.some(r=>r.kind==="observation"&&r.attempt===a.attempt)).length;
 return <section className="space-y-4 rounded-3xl bg-white p-5">
 <h2 className="text-xl font-semibold">Coorte e cobertura</h2>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["Participantes",people],["Com tentativa",withTests],["Com observações",withObs],["Com RFV",withRfv],["Tentativas",attempts.length],["Sem observações",noObs],["Previsões",preds.length],["Inconclusivas/incompletas",preds.filter(r=>!["preservation","flexibility"].includes(r.direction||"")).length]].map(([k,v])=><div key={k} className="rounded-xl bg-[#F7F3EC] p-3"><strong className="block text-2xl">{v}</strong><span className="text-xs">{k}</span></div>)}</div>
 <p className="text-xs">Participantes sem tentativa e tentativas sem observações são mantidos no denominador de cobertura. Ausência de registros não é abandono confirmado, e retirada de consentimento exclui a pessoa de novas consultas.</p>
 <h3 className="font-semibold">Previsões versus observações</h3>
 <div className="grid grid-cols-3 gap-2">{[["Compatíveis",s.hits],["Incompatíveis",s.misses],["Inconclusivas",s.inconclusive]].map(([k,v])=><div key={k} className="rounded-xl bg-[#F7F3EC] p-3"><strong className="block text-xl">{v}</strong><span className="text-xs">{k}</span></div>)}</div>
 <p className="text-sm">{s.eligible} de {s.total} observações elegíveis para comparação · {s.people} participantes contribuíram. Todos os comparadores usam exatamente os mesmos episódios.</p>
 <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-2">Modelo</th><th className="p-2">Acertos/episódios</th><th className="p-2">Média por pessoa</th></tr></thead><tbody>{[["MAP / TIM-01",s.hits,s.macroMap],["Referência: sempre A",s.baselineA,s.macroA],["Referência: sempre B",s.baselineB,s.macroB]].map(([k,h,m])=><tr key={k} className="border-t border-[#E5DDD2]"><td className="p-2">{k}</td><td className="p-2">{h}/{s.eligible} · {pct(s.eligible?Number(h)/s.eligible:null)}</td><td className="p-2">{pct(m as number|null)}</td></tr>)}</tbody></table></div>
 <p className="text-xs text-[#5F564C]">A e B são respostas direcionais fixas, não modelos clínicos. Média por pessoa dá peso igual aos participantes com episódios elegíveis. Comparação descritiva, sem teste de significância, intervalo de confiança, validação externa ou comprovação causal.</p>
 <div className="space-y-2">{DOMAINS.map(([k,v])=>{const d=compare(rows.filter(r=>r.domain===k));return <div key={k} className="rounded-xl border border-[#E5DDD2] p-3 text-sm"><strong>{v}</strong><p>{d.hits} compatíveis · {d.misses} incompatíveis · {d.inconclusive} inconclusivas</p><p className="text-xs">MAP: {pct(d.macroMap)} · sempre A: {pct(d.macroA)} · sempre B: {pct(d.macroB)} (média por pessoa)</p></div>;})}</div>
 </section>;
}
function RfvSummary({rows}:{rows:ResearchRow[]}){
 const plans=rows.filter(r=>r.kind==="plan");const rs=rows.filter(r=>r.kind==="rfv");
 const [selected,setSelected]=useState("");
 const plan=plans.find(p=>p.plan===selected);
 const history=rs.filter(r=>r.plan===selected).sort((a,b)=>(a.day??0)-(b.day??0));
 const first=history[0],last=history[history.length-1];
 const summary=rows.filter(r=>r.kind==="review"&&r.plan===selected);
 return <section className="space-y-3 rounded-3xl bg-white p-5"><h2 className="text-xl font-semibold">PRF e acompanhamento da RFV</h2>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{[["PRF registrados",rows.filter(r=>r.kind==="prf").length],["Versões de plano",plans.length],["Iniciados",plans.filter(p=>p.started).length],["Com autorrelatos",new Set(rs.map(r=>r.plan)).size],["Com retirada",plans.filter(p=>p.withdrawn).length],["Pedidos de pausa",rs.filter(r=>r.pause).length],["Sem melhora relatada",rs.filter(r=>r.change==="same").length],["Piora relatada",rs.filter(r=>r.change==="worse").length]].map(([k,v])=><div key={k} className="rounded-xl bg-[#F7F3EC] p-3"><strong className="block text-xl">{v}</strong><span className="text-xs">{k}</span></div>)}</div>
 <label className="block text-sm">Selecionar versão de acompanhamento<select className={cls} value={selected} onChange={e=>setSelected(e.target.value)}><option value="">Selecione uma versão</option>{plans.map(p=><option value={p.plan} key={p.plan}>{p.person.slice(0,12)} · {name(DOMAINS,p.domain)} · {p.plan?.slice(0,12)}</option>)}</select></label>
 {plan&&<div className="space-y-3 rounded-xl border border-[#E5DDD2] p-3 text-sm"><p>PRF: {plan.prf} · situação: {plan.status} · {plan.withdrawn?"concordância retirada":"sem retirada registrada"}</p><p>Período registrado: {first?first.day+" a "+last.day+" dias":"sem medidas"}. Não mistura versões.</p>
 {history.length>0&&<><div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left"><th>Dia</th><th>Autonomia</th><th>Desconforto</th><th>Mudança</th><th>Contexto</th></tr></thead><tbody>{history.map((r,i)=><tr className="border-t border-[#E5DDD2]" key={i}><td className="p-2">{r.day}</td><td>{r.autonomy??"—"}</td><td>{r.discomfort??"—"}</td><td>{r.change}</td><td>{r.context}</td></tr>)}</tbody></table></div><p className="text-xs">Valores ausentes não são zero. Não infere melhora a partir de dias sem registros.</p></>}
 {summary.map((r,i)=><p key={i} className="text-xs">Revisão profissional · dia {r.day} · {r.assessment}</p>)}</div>}
 <p className="text-xs">Relações entre PRF e evolução são observacionais. Comparação de efeitos de intervenção, medidas validadas e controle de confundidores ainda não estão implementados.</p></section>;
}
export default function ResearchPage(){
 const [access,setAccess]=useState<Access|null>(null);
 const [dataset,setDataset]=useState<Dataset|null>(null);
 const [mode,setMode]=useState<"demo"|"live">("demo");
 const [authenticated,setAuthenticated]=useState(false);
 const [ready,setReady]=useState(false);
 const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 const [person,setPerson]=useState("");
 const [kind,setKind]=useState("observation");
 const [domain,setDomain]=useState("");
 const [hyp,setHyp]=useState(10);
 const [verdict,setVerdict]=useState("not_tested");
 const [evidence,setEvidence]=useState("");
 const [limits,setLimits]=useState("");
 const [page,setPage]=useState(0);
 useEffect(()=>{
  let active=true;
  async function load(){
   const {data,error}=await supabase.auth.getUser();if(!active)return;
   if(error||!data.user){setNotice("Entre no aplicativo para acessar a demonstração.");setReady(true);return;}
   setAuthenticated(true);
   const {data:a,error:e}=await supabase.rpc("map_research_access_v1");
   if(!active)return;
   if(e||!a){setNotice("Não foi possível verificar a autorização de pesquisa. Somente demonstração.");setDataset(makeDemo());setReady(true);return;}
   const auth=a as Access;setAccess(auth);
   if(auth.authorized&&auth.enabled){
    const {data:d,error:de}=await supabase.rpc("map_research_dataset_v1",{export_requested:false});
    if(!active)return;
    if(de||!d){setNotice("Dados reais indisponíveis. A demonstração não substitui os dados.");setDataset(makeDemo());}
    else{setMode("live");setDataset(d as Dataset);}
   }else setDataset(makeDemo());
   setReady(true);
  }
  void load();const {data:sub}=supabase.auth.onAuthStateChange((event)=>{if(event==="SIGNED_OUT"){setDataset(null);setAccess(null);setAuthenticated(false);setMode("demo");}});
  return()=>{active=false;sub.subscription.unsubscribe();};
 },[]);
 const rows=dataset?.rows||[];
 const scoped=useMemo(()=>rows.filter(r=>!person||r.person===person),[rows,person]);
 const filtered=scoped.filter(r=>(!kind||r.kind===kind)&&(!domain||r.domain===domain));
 const current=HYPOTHESES.find(h=>h.id===hyp)||HYPOTHESES[0];
 async function reload(){
  if(busy||mode!=="live")return;setBusy(true);setNotice("");setDataset(null);
  try{const {data,error}=await supabase.rpc("map_research_dataset_v1",{export_requested:false});if(error||!data)throw Error("load");setDataset(data as Dataset);setPerson("");setPage(0);}
  catch{setNotice("Consulta bloqueada ou indisponível. Dados anteriores removidos desta tela.");}
  finally{setBusy(false);}
 }
 async function exportData(){
  if(busy||!dataset)return;
  if(mode==="demo"){saveCsv(dataset.rows,true);return;}
  if(!access?.may_export||!window.confirm("Exportar dados pseudonimizados de pesquisa? Eles ainda são dados pessoais sensíveis; use somente no ambiente aprovado. Retiradas futuras não apagam arquivos já exportados."))return;
  setBusy(true);setNotice("");
  try{const {data,error}=await supabase.rpc("map_research_dataset_v1",{export_requested:true});if(error||!data)throw Error("export");saveCsv((data as Dataset).rows,false);}
  catch{setNotice("Exportação bloqueada ou indisponível.");}
  finally{setBusy(false);}
 }
 async function review(){
  if(busy||!evidence.trim()||!limits.trim()||!dataset)return;
  setBusy(true);setNotice("");
  const r:HypothesisReview={hypothesis:hyp,verdict,evidence:evidence.trim(),limitations:limits.trim(),created_at:new Date().toISOString()};
  try{
   if(mode==="live"){const {error}=await supabase.rpc("map_research_review_v1",{h:hyp,v:verdict,e:r.evidence,l:r.limitations});if(error)throw error;}
   setDataset(prev=>prev?{...prev,reviews:[...prev.reviews,r]}:prev);setEvidence("");setLimits("");setVerdict("not_tested");setNotice(mode==="demo"?"Revisão fictícia registrada nesta tela.":"Revisão registrada; não constitui confirmação científica.");
  }catch{setNotice("Não foi possível registrar a revisão. Confira sua autorização.");}
  finally{setBusy(false);}
 }
 return <main className="min-h-screen bg-[#F7F3EC] px-4 py-8 text-[#2F2A24]"><section className="mx-auto max-w-5xl space-y-5">
 <Link href="/clinico/painel" className="text-sm font-semibold underline">Voltar ao painel clínico</Link>
 <header className="rounded-3xl bg-white p-6"><p className="text-xs font-semibold text-[#8A2E2B]">VPP · Projeto MAP · MAP-research/1.0</p><h1 className="mt-2 text-3xl font-bold">Central de Pesquisa</h1><p className="mt-2 text-sm">Laboratório de validação científica. Não confundir concordância descritiva, causalidade e eficácia clínica.</p>
 <p className="mt-3 font-semibold text-sm">{!authenticated?"Acesso autenticado necessário":mode==="demo"?"Demonstração — dados inteiramente fictícios":"Pesquisa autorizada — dados pseudonimizados"}</p>
 {mode==="demo"&&authenticated&&<p className="text-xs mt-1">Acesso real depende de autorização específica do pesquisador, protocolo aprovado e consentimento separado do participante. Ser terapeuta não concede acesso de pesquisa.</p>}</header>
 {notice&&<p role="status" className="rounded-xl bg-white p-3 text-sm">{notice}</p>}
 {!ready?<p>Verificando autorização…</p>:dataset&&authenticated&&<>
 <div className="flex flex-wrap gap-2">{mode==="live"&&<button disabled={busy} onClick={()=>void reload()} className={btn}>Atualizar dados</button>}<button disabled={busy||(mode==="live"&&!access?.may_export)} onClick={()=>void exportData()} className={btn}>Exportar {mode==="demo"?"simulação":"CSV pseudonimizado"}</button></div>
 <Link href="/map/pesquisa/gestao" className="inline-flex rounded-xl bg-[#2F2A24] px-4 py-3 text-sm font-semibold text-white">Gestão de participantes</Link>
 <Link href="/map/pesquisa/simulacao" className="inline-flex rounded-xl border border-[#D8C7B1] px-4 py-3 text-sm font-semibold">Laboratório de simulação</Link>
 <Stats rows={rows}/>
 <MapPilotPanel rows={rows} demo={mode==="demo"}/>
 <CdmResearchPanel demo={mode==="demo"} mayExport={!!access?.may_export}/>
 <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-xl font-semibold">Registro das 12 hipóteses</h2><p className="text-xs">Formulações de trabalho e critérios candidatos a um protocolo. Não são resultados. Revisões preservadas; não ajustar hipóteses depois de observar dados sem registrar nova versão de estudo.</p>
 <div className="grid gap-2 sm:grid-cols-2">{HYPOTHESES.map(h=>{const last=[...dataset.reviews].reverse().find(r=>r.hypothesis===h.id);return <button key={h.id} onClick={()=>{setHyp(h.id);setVerdict("not_tested");setEvidence("");setLimits("");}} aria-pressed={hyp===h.id} className={"rounded-xl border p-3 text-left "+(hyp===h.id?"border-[#8A2E2B] bg-[#FFF8EE]":"border-[#E5DDD2]")}><span className="block text-xs">MAP-H{h.id} · {h.group}</span><strong className="block text-sm">{h.title}</strong><span className="text-xs">{last?name(VERDICTS,last.verdict):"Ainda não testada"}</span></button>;})}</div>
 <article className="rounded-xl bg-[#F7F3EC] p-4 space-y-2 text-sm"><h3 className="font-semibold">MAP-H{current.id} · {current.title}</h3><p>{current.statement}</p><p><strong>Investigação proposta:</strong> {current.method}</p><p><strong>Resultado contrário esperado:</strong> {current.counter}</p><p><strong>Limitação:</strong> {current.limit}</p></article>
 <label className="block text-sm">Resultado provisório<select className={cls} value={verdict} onChange={e=>setVerdict(e.target.value)}>{VERDICTS.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label>
 <label className="block text-sm">Evidência, referência da análise ou resultado contrário<textarea className={cls} rows={3} maxLength={1500} value={evidence} onChange={e=>setEvidence(e.target.value)} placeholder="Sem nomes, relatos clínicos ou dados identificáveis."/></label>
 <label className="block text-sm">Limitações e explicações alternativas<textarea className={cls} rows={2} maxLength={1500} value={limits} onChange={e=>setLimits(e.target.value)}/></label>
 <button className={btn} disabled={busy||!evidence.trim()||!limits.trim()} onClick={()=>void review()}>Registrar revisão da hipótese</button>
 <details><summary className="cursor-pointer text-sm font-semibold">Histórico de revisões H{hyp}</summary>{dataset.reviews.filter(r=>r.hypothesis===hyp).map((r,i)=><div key={i} className="mt-2 rounded-xl bg-[#F7F3EC] p-3 text-sm"><strong>{name(VERDICTS,r.verdict)}</strong><p>{r.evidence}</p><p>Limitações: {r.limitations}</p></div>)}</details>
 </section>
 <section className="rounded-3xl bg-white p-5 space-y-3"><h2 className="text-xl font-semibold">Análise individual</h2><label className="block text-sm">Código do participante<select className={cls} value={person} onChange={e=>{setPerson(e.target.value);setPage(0);}}><option value="">Todos os participantes</option>{rows.filter(r=>r.kind==="participant").map(r=><option value={r.person} key={r.person}>{r.person}</option>)}</select></label>
 {person&&<p className="text-sm">{scoped.filter(r=>r.kind==="attempt").length} tentativa(s) · {compare(scoped).hits} observações compatíveis · {compare(scoped).misses} incompatíveis · {compare(scoped).inconclusive} inconclusivas.</p>}
 <div className="grid grid-cols-2 gap-2"><label className="block text-sm">Tipo de registro<select className={cls} value={kind} onChange={e=>{setKind(e.target.value);setPage(0);}}><option value="">Todos</option>{kinds.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><label className="block text-sm">Dimensão<select className={cls} value={domain} onChange={e=>{setDomain(e.target.value);setPage(0);}}><option value="">Todas</option>{DOMAINS.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
 <p className="text-xs">{filtered.length} registros encontrados. Exibição de 25 por página.</p>
 {filtered.slice(page*25,page*25+25).map((r,i)=><div key={i} className="rounded-xl border border-[#E5DDD2] p-3 text-sm"><p className="font-semibold">{name(kinds,r.kind)} · {r.person.slice(0,12)} · {name(DOMAINS,r.domain)}</p><p className="text-xs">{r.attempt?"Tentativa "+r.attempt.slice(0,12)+" · ":""}{r.day!==undefined?"Dia "+r.day+" · ":""}{r.version||""}</p>{r.direction&&<p>Previsão: {name(directions,r.direction)}</p>}{r.response&&<p>Resposta: {r.response} · {name(outcomes,r.outcome)}</p>}{r.kind==="prediction"&&<p>Aceitação: {r.beneficial??"—"} / {r.potentially_harmful??"—"}</p>}{r.kind==="attempt"&&<p>Itens respondidos: {r.answered}</p>}{r.status&&<p>Situação: {r.status}</p>}{r.kind==="rfv"&&<p>Autonomia: {r.autonomy??"—"} · desconforto: {r.discomfort??"—"} · {r.change}</p>}{r.assessment&&<p>Avaliação: {r.assessment}</p>}</div>)}
 <div className="flex justify-between gap-2"><button className={btn} disabled={page===0} onClick={()=>setPage(p=>p-1)}>Anterior</button><button className={btn} disabled={(page+1)*25>=filtered.length} onClick={()=>setPage(p=>p+1)}>Próxima</button></div></section>
 <RfvSummary rows={scoped}/>
 <section className="rounded-3xl bg-white p-5 space-y-2 text-sm"><h2 className="text-xl font-semibold">Protocolo e limites</h2><p>Antes da coleta: revisão ética, consentimento, plano amostral, desfechos e comparadores definidos antes dos dados, medidas validadas, avaliação independente, gestão de perdas e segurança, análise estatística e replicação. A Central não valida automaticamente a teoria.</p><p>Os dados reais exigem autorização de pesquisa separada. A exportação não inclui nomes, e-mails, identificadores originais, datas exatas, notas clínicas ou textos de revisão. Pseudonimização não é anonimização. O arquivo deve permanecer em ambiente autorizado.</p></section>
 </>}
 </section></main>;
}
