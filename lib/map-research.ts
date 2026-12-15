export const HYPOTHESES=[
 {id:1,group:"Fundamentos",title:"Avaliação de compatibilidade",statement:"Experiências podem ser avaliadas em função das referências psíquicas existentes, e não somente de seus benefícios ou prejuízos.",method:"Comparar avaliação declarada, contexto e crenças prévias com consequências posteriores.",counter:"A compatibilidade não acrescenta explicação além de contexto e medidas de referência.",limit:"TIM-01 não mede diretamente o processo de avaliação."},
 {id:2,group:"Fundamentos",title:"Ativação de proteção",statement:"A percepção de ameaça à organização psíquica pode acionar respostas protetivas conscientes ou automáticas.",method:"Observar experiências naturais e respostas em momentos sucessivos; comparar explicações de regulação emocional.",counter:"As respostas não apresentam relação específica com ameaça percebida.",limit:"Autorrelato não estabelece mecanismo causal."},
 {id:3,group:"Fundamentos",title:"Revisão da proteção",statement:"O indivíduo pode revisar estratégias de proteção diante de consequências e novas experiências.",method:"Acompanhar mudanças em estratégias e circunstâncias antes e depois de experiências relevantes.",counter:"Não se observa revisão além da variabilidade habitual.",limit:"Necessita medidas repetidas e comparador."},
 {id:4,group:"Internalizações",title:"Influência das internalizações anteriores",statement:"Internalizações anteriores podem influenciar a direção funcional do MAP.",method:"Medir referências iniciais e comparar com respostas futuras, controlando contexto.",counter:"Referências anteriores não melhoram previsão em dados novos.",limit:"Aceitação declarada não equivale a internalização."},
 {id:5,group:"Internalizações",title:"Modificação dos critérios de filtragem",statement:"Os critérios de avaliação de novas experiências podem ser modificados por internalizações anteriores.",method:"Repetir medidas de crenças e critérios percebidos; examinar sua ordem temporal.",counter:"Critérios não variam como previsto ou variam independentemente das referências.",limit:"Critérios declarados não são filtros inconscientes diretamente medidos."},
 {id:6,group:"Internalizações",title:"Seleção de experiências futuras",statement:"O MAP pode influenciar quais experiências são selecionadas e incorporadas posteriormente.",method:"Acompanhar exposição, aceitação, rejeição e retenção separadamente.",counter:"Não há ganho preditivo além de exposição e aprendizagem conhecidas.",limit:"Instrumentos atuais não medem retenção de forma independente."},
 {id:7,group:"Internalizações",title:"Flexibilidade e integração",statement:"Maior flexibilidade dos critérios de avaliação pode favorecer integração entre estabilidade e bem-estar.",method:"Comparar medidas validadas de flexibilidade e bem-estar com mudanças em vários contextos.",counter:"A flexibilidade não se relaciona ao funcionamento ou produz resultados contrários.",limit:"As escalas RFV atuais são exploratórias."},
 {id:8,group:"Regularidades",title:"Regularidades individuais",statement:"Processos psíquicos automáticos podem apresentar regularidades individuais mensuráveis.",method:"Examinar repetição de respostas em dias distintos, estabilidade e exceções.",counter:"Regularidades não superam variabilidade e comparadores simples.",limit:"Repetição de autorrelatos não demonstra automatismo."},
 {id:9,group:"Regularidades",title:"Identificação indireta",statement:"Regularidades podem ser parcialmente identificadas através de manifestações observáveis, sem acesso direto ao inconsciente.",method:"Comparar mapas descritivos com observação independente, sem revelar previsões.",counter:"Os mapas não apresentam concordância ou ganho sobre descrições simples.",limit:"Observação independente ainda não implementada."},
 {id:10,group:"Regularidades",title:"Previsão individualizada",statement:"Um modelo individualizado pode prever determinadas respostas futuras.",method:"Comparar TIM-01 com regras constantes A/B nas mesmas observações elegíveis e avaliar por participante.",counter:"Não supera comparadores em dados prospectivos independentes.",limit:"Comparadores constantes são preliminares; faltam validação externa e amostra planejada."},
 {id:11,group:"Reorganização",title:"Localização de pontos de RFV",statement:"Identificar mecanismos de manutenção pode favorecer a localização de pontos de reorganização funcional.",method:"Acompanhar PRF, revisões, indicadores iniciais e resultados posteriores sem misturar versões.",counter:"Mudanças não se relacionam às hipóteses propostas ou explicações alternativas são superiores.",limit:"Sem controle de confundidores, associação não demonstra causa."},
 {id:12,group:"Reorganização",title:"Auxílio da inteligência artificial",statement:"A IA pode auxiliar o mapeamento e acompanhamento dessas mudanças.",method:"Comparar processo com e sem IA, usando avaliações cegas, erros, tempo, segurança e qualidade.",counter:"Não melhora desempenho ou introduz riscos relevantes.",limit:"Motor atual é baseado em regras; estudo comparativo de IA ainda não implementado."}
] as const;
export type ResearchRow={kind:string;person:string;attempt?:string;domain?:string;version?:string;answered?:number;direction?:string;beneficial?:number|null;potentially_harmful?:number|null;day?:number;response?:string;criterion?:string|null;effect?:string|null;outcome?:string;prf?:string;plan?:string;status?:string;started?:boolean;withdrawn?:boolean;superseded?:boolean;autonomy?:number|null;discomfort?:number|null;change?:string;context?:string;pause?:boolean;assessment?:string};
export type HypothesisReview={hypothesis:number;verdict:string;evidence:string;limitations:string;created_at:string};
export type Dataset={protocol:string;rows:ResearchRow[];reviews:HypothesisReview[]};
export const DOMAINS=[["valor","Valor pessoal"],["relacoes","Relacionamentos"],["autonomia","Autonomia"],["flexibilidade","Flexibilidade"]] as const;
export const VERDICTS=[["not_tested","Ainda não testada"],["insufficient","Evidência insuficiente"],["compatible","Evidência compatível"],["contrary","Evidência contrária"],["mixed","Resultados mistos"]] as const;
export function compare(rows:ResearchRow[]){
 const obs=rows.filter(r=>r.kind==="observation");
 const eligible=obs.filter(r=>["compatible","incompatible"].includes(r.outcome||"")&&["a","b"].includes(r.response||""));
 const people=Array.from(new Set(eligible.map(r=>r.person)));
 const hits=eligible.filter(r=>r.outcome==="compatible").length;
 const baselineA=eligible.filter(r=>r.response==="a").length;
 const baselineB=eligible.filter(r=>r.response==="b").length;
 const macro=(rule:(r:ResearchRow)=>boolean)=>people.length?people.reduce((s,p)=>{const rs=eligible.filter(r=>r.person===p);return s+rs.filter(rule).length/rs.length;},0)/people.length:null;
 return {total:obs.length,eligible:eligible.length,hits,misses:eligible.length-hits,inconclusive:obs.length-eligible.length,people:people.length,baselineA,baselineB,macroMap:macro(r=>r.outcome==="compatible"),macroA:macro(r=>r.response==="a"),macroB:macro(r=>r.response==="b")};
}
export function makeDemo():Dataset{
 const rows:ResearchRow[]=[];
 for(let i=1;i<=8;i++){
  const person="SIM-"+String(i).padStart(3,"0");rows.push({kind:"participant",person});
  if(i===8)continue;
  const attempt=person+"-T1";rows.push({kind:"attempt",person,attempt,version:"TIM-01/1.0",answered:i===7?14:16});
  DOMAINS.forEach(([domain],j)=>{
   const direction=i===7&&j===3?"incomplete":(i+j)%3===0?"inconclusive":(i+j)%2===0?"preservation":"flexibility";
   rows.push({kind:"prediction",person,attempt,domain,direction,beneficial:direction==="preservation"?25:direction==="flexibility"?75:50,potentially_harmful:direction==="incomplete"?null:direction==="preservation"?75:direction==="flexibility"?25:50,version:"TIM-01-score/1.0"});
   if(i===6)return;
   for(let k=1;k<=3;k++){
    const response=(i+j+k)%5===0?"mixed":(i+j+k)%2===0?"a":"b";
    const outcome=!["preservation","flexibility"].includes(direction)||response==="mixed"?"inconclusive":(direction==="preservation"&&response==="a")||(direction==="flexibility"&&response==="b")?"compatible":"incompatible";
    rows.push({kind:"observation",person,attempt,domain,day:k*7,response,direction,outcome,criterion:k%2?"relationship":"values",effect:k%2?"both":"helped",version:"TIM-01-score/1.0"});
   }
  });
  if(i<=3){
   const prf=person+"-PRF1",plan=person+"-RFV1";
   rows.push({kind:"prf",person,attempt,prf,domain:"valor",status:"under_review",superseded:false},{kind:"plan",person,attempt,prf,plan,domain:"valor",status:"proposal",started:true,withdrawn:i===3});
   [0,7,14,30,60,90].slice(0,i===3?3:6).forEach((day,j)=>rows.push({kind:"rfv",person,attempt,prf,plan,domain:"valor",day,autonomy:i===2?5:Math.min(9,3+j),discomfort:i===2?6:Math.max(2,8-j),change:j===0?"unknown":i===2?"same":j===3?"mixed":"better",context:j>2?"multiple":"one",pause:i===3&&j===2}));
   rows.push({kind:"review",person,attempt,prf,plan,domain:"valor",day:i===3?14:90,assessment:i===2?"no_improvement":i===3?"insufficient":"sustained_candidate"});
  }
 }
 return {protocol:"MAP-research/1.0",rows,reviews:[]};
}
