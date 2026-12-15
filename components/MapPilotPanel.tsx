"use client";
import {useMemo} from "react";
import {analyzePilot,pilotFixture,PILOT_VERSION} from "@/lib/map-pilot";
import {DOMAINS,type ResearchRow} from "@/lib/map-research";
const pct=(v:number|null)=>v===null?"—":(v*100).toLocaleString("pt-BR",{maximumFractionDigits:1})+"%";
const labels={insufficient:"Insuficiente",varied:"Variado na fase inicial",recurring:"Repetiu no período posterior",not_repeated:"Não repetiu no período posterior"};
export default function MapPilotPanel({rows,demo,scheduled=false}:{rows:ResearchRow[];demo:boolean;scheduled?:boolean}){
 const a=useMemo(()=>analyzePilot(demo?pilotFixture():rows),[rows,demo]);
 const sample=a.regularities.filter(r=>r.result!=="insufficient");
 const checked=demo&&a.main.days===14&&a.main.people===4&&Math.abs((a.main.map??0)-29/48)<1e-9&&a.regularities.filter(r=>r.result==="recurring").length===2&&a.regularities.filter(r=>r.result==="not_repeated").length===1;
 return <section className="space-y-4 rounded-3xl bg-white p-5">
 <header><p className="text-xs font-semibold text-[#8A2E2B]">{PILOT_VERSION}</p><h2 className="text-xl font-semibold">Piloto H8 e H10 · análise temporal</h2><p className="mt-2 text-sm">{demo?"Simulação específica com cinco participantes fictícios, separada da demonstração geral.":scheduled?"Análise de sessões CDM programadas, isolada dos relatos espontâneos.":"Análise exploratória de relatos espontâneos disponíveis; não constitui a amostra do piloto programado."}</p></header>
 <div className="grid grid-cols-2 gap-2"><div className="rounded-xl bg-[#F7F3EC] p-3"><strong>Primeiros 14 dias</strong><p className="text-xs">Dias decorridos 0–13: regra histórica individual.</p></div><div className="rounded-xl bg-[#F7F3EC] p-3"><strong>16 dias seguintes</strong><p className="text-xs">Dias 14–29: avaliação em dados posteriores. Nenhuma recalibração.</p></div></div>
 <h3 className="font-semibold">H8 · regularidades relatadas</h3>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">{Object.entries(labels).map(([k,v])=><div key={k} className="rounded-xl bg-[#F7F3EC] p-3"><strong className="block text-xl">{a.regularities.filter(r=>r.result===k).length}</strong><span className="text-xs">{v}</span></div>)}</div>
 <p className="text-xs">{a.included} participantes com uma única tentativa; {a.duplicatePeople} excluídos por múltiplas tentativas. Unidade da H8: pessoa × dimensão. Exigir ≥3 dias direcionais em cada fase e ≥75% de predominância inicial; verificar se a mesma resposta alcança ≥75% na segunda fase. Não prova automatismo.</p>
 <div className="overflow-x-auto"><table className="w-full text-xs"><thead><tr className="text-left"><th className="p-2">Pessoa / dimensão</th><th>Inicial</th><th>Posterior</th><th>Resultado</th></tr></thead><tbody>{sample.map(r=><tr key={r.person+r.domain} className="border-t border-[#E5DDD2]"><td className="p-2">{r.person.slice(0,12)} · {DOMAINS.find(d=>d[0]===r.domain)?.[1]}</td><td>{r.early} dias · {pct(r.earlyAgreement)}</td><td>{r.late} dias · {pct(r.lateAgreement)}</td><td>{labels[r.result]}</td></tr>)}</tbody></table></div>
 <h3 className="font-semibold">H10 · previsão em período posterior</h3>
 <p className="text-sm">{a.main.days} de {a.lateDirectional} dias direcionais posteriores elegíveis à comparação do MAP · {a.main.people} participantes. Média por pessoa, não por número total de registros.</p>
 <div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left"><th className="p-2">Comparador</th><th>Todos os elegíveis</th><th>Subconjunto com histórico</th></tr></thead><tbody>{[["MAP",a.main.map,a.paired.map],["Sempre A",a.main.a,a.paired.a],["Sempre B",a.main.b,a.paired.b],["Histórico inicial",null,a.paired.history]].map(([k,all,pair])=><tr key={String(k)} className="border-t border-[#E5DDD2]"><td className="p-2">{k}</td><td>{pct(all as number|null)}</td><td>{pct(pair as number|null)}</td></tr>)}</tbody></table></div>
 <p className="text-xs">Subconjunto com histórico: {a.paired.days} dias de {a.paired.people} participantes; usa somente regra individual estabelecida antes da segunda fase. Dias com múltiplos relatos são contados uma vez quando unânimes; conflito ou resposta não direcional exclui a comparação daquele dia. A exclusão é informada, não reclassificada como erro ou acerto.</p>
 <p className="text-xs">Relatos em {a.reportedDays} dias-domínio; {a.directionalDays} direcionais. Não confundir quantidade de relatos direcionais com cobertura das sessões. As regras são propostas pré-coleta, sem validação. Sem inferência causal, teste de significância ou conclusão de H8/H10.</p>
 {demo&&<p className="text-xs">Cenário de controle sintético: {checked?"coerente com os resultados esperados":"divergência no cenário de controle; revisar o cálculo"}.</p>}
 </section>;
}
