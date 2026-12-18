import { OPTIONS } from "@/lib/tim01-items";

export type Tim01Domain = {key:string;label:string;beneficial:number|null;potentially_harmful:number|null;direction:string;prediction:string};
export type Tim01Prediction = {attempt_id:string;rule_version:string;calculated_at:string;domains:Tim01Domain[]};

export function Tim01ResponseSummary({answers}:{answers:readonly string[]}) {
  return <section className="space-y-3 rounded-2xl border border-[#E5DDD2] bg-[#F7F3EC] p-4">
    <h3 className="font-semibold">Resumo das suas escolhas</h3>
    <p className="text-sm text-[#5F564C]">Distribuição das respostas, sem classificação psicológica.</p>
    {OPTIONS.map(([code,label])=>{
      const n=answers.filter(a=>a===code).length;
      return <div key={code}><div className="flex justify-between gap-2 text-sm"><span>{label}</span><strong>{n}/16</strong></div><div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E5DDD2]"><div className="h-full rounded-full bg-[#8A7A68]" style={{width: n/16*100+"%"}}/></div></div>;
    })}
  </section>;
}

export function Tim01ClinicalResult({domains,version,date,demo=false}:{domains:Tim01Domain[];version:string;date?:string;demo?:boolean}) {
  return <section className="space-y-4 rounded-2xl border border-[#D8C7B1] bg-[#FFF8EE] p-4">
    <h3 className="text-lg font-semibold">{demo?"Exemplo fictício — motor MAP":"Análise experimental reservada"}</h3>
    <p className="text-xs text-[#5F564C]">{version}{date?" · "+new Date(date).toLocaleString("pt-BR"):""}</p>
    <p className="text-sm leading-6">Os índices expressam aceitação declarada de afirmações, não internalizações comprovadas. O contraste mínimo de 25 pontos é uma regra exploratória sem validação. Não constituem diagnóstico nem avaliação de risco.</p>
    {domains.map(d=><div key={d.key} className="space-y-2 rounded-xl bg-white p-3">
      <h4 className="font-semibold">{d.label}</h4>
      {([["Afirmações potencialmente benéficas",d.beneficial,"#29836B"],["Afirmações potencialmente prejudiciais",d.potentially_harmful,"#B85450"]] as const).map(([label,n,color])=><div key={label}><div className="flex justify-between gap-2 text-xs"><span>{label}</span><strong>{n===null?"Incompleto":n+"%"}</strong></div>{n!==null && <div className="mt-1 h-2 overflow-hidden rounded-full bg-[#E5DDD2]"><div className="h-full rounded-full" style={{background:color,width:n+"%"}}/></div>}</div>)}
      <p className="text-sm font-medium">Hipótese para verificar: {d.prediction}</p>
      <p className="text-xs text-[#5F564C]">Não confirmada por observação independente.</p>
    </div>)}
    <p className="text-xs text-[#5F564C]">Não apresentar a previsão ao participante durante a coleta de evidências independentes. Considerar contexto, alternativas e exceções.</p>
  </section>;
}

// Fixed demonstration output only; no item-to-domain scoring key in client code.
export const DEMO_DOMAINS:Tim01Domain[] = [
 {key:"valor",label:"Valor pessoal e reconhecimento",beneficial:25,potentially_harmful:75,direction:"preservation",prediction:"Maior busca de reconhecimento ou compensação diante de críticas; investigar descanso e esforço."},
 {key:"relacoes",label:"Segurança emocional e relacionamentos",beneficial:50,potentially_harmful:50,direction:"inconclusive",prediction:"Contraste insuficiente; sem previsão direcional."},
 {key:"autonomia",label:"Autonomia e capacidade de decisão",beneficial:87.5,potentially_harmful:12.5,direction:"flexibility",prediction:"Possível maior flexibilidade nesta dimensão; verificar em situações reais."},
 {key:"flexibilidade",label:"Aprendizagem e flexibilidade",beneficial:null,potentially_harmful:25,direction:"incomplete",prediction:"Dimensão incompleta; sem previsão."}
];
