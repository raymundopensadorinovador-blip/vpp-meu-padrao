// Optional self-reported reflections, separate from the original TIM-01 key.
export const CRITERIA = [
 ["relationship","A relação ou a opinião de alguém"],
 ["task","A tarefa ou o resultado prático"],
 ["safety","Minha segurança ou as condições do ambiente"],
 ["values","Meus valores ou objetivos pessoais"],
 ["comfort","Meu conforto ou desconforto naquele momento"],
 ["habit","O que eu costumo fazer"],
 ["other","Outro motivo ou vários motivos"],
 ["unknown","Não sei identificar"]
] as const;
export const EFFECTS = [
 ["helped","Ajudou"],["hindered","Dificultou"],["both","Ajudou e dificultou"],["neither","Não percebi mudança"],["unknown","Ainda não sei"]
] as const;
export type MapObservation={id:string;attempt_id:string;domain_key:string;observed_at:string;response:string;registered_at:string;criterion_reported?:string|null;effect_reported?:string|null};
export const MAP_DOMAINS = [
 {key:"valor",label:"Valor pessoal e reconhecimento",context:"Crítica ou falta de reconhecimento",a:"Buscar aprovação ou aumentar esforço",b:"Ajustar o esforço ao necessário",filter:"Reconhecimento como possível referência de avaliação",protection:"Possível tentativa de preservar aceitação ou valor percebido",alternative:"Exigência real da tarefa, prazo, incentivo ou necessidade econômica"},
 {key:"relacoes",label:"Segurança emocional e relacionamentos",context:"Discordância em contexto seguro",a:"Evitar expressão ou ocultar sentimentos",b:"Expressar opinião ou negociar",filter:"Possível avaliação do risco ao vínculo",protection:"Possível preservação do vínculo ou redução de conflito",alternative:"Escolha contextual, privacidade, segurança ou normas de convivência"},
 {key:"autonomia",label:"Autonomia e capacidade de decisão",context:"Escolha pessoal possível",a:"Adiar até obter aprovação",b:"Decidir assumindo responsabilidade",filter:"Possível peso da aprovação externa",protection:"Possível redução da incerteza ou busca de apoio",alternative:"Decisão complexa, cooperação ou falta de informação"},
 {key:"flexibilidade",label:"Aprendizagem e flexibilidade",context:"Informação contrária à estratégia habitual",a:"Manter estratégia anterior",b:"Considerar e ajustar a estratégia",filter:"Possível peso de referências e estratégias conhecidas",protection:"Possível preservação da estabilidade diante de mudança",alternative:"Informação pouco confiável, custo da mudança ou experiência anterior relevante"}
] as const;

export function summarizeMap(rows:MapObservation[],key:string){
 const scoped=rows.filter(r=>r.domain_key===key);
 const a=scoped.filter(r=>r.response==="a").length;
 const b=scoped.filter(r=>r.response==="b").length;
 const mixed=scoped.filter(r=>r.response==="mixed").length;
 const none=scoped.filter(r=>r.response==="none").length;
 const days=new Set(scoped.filter(r=>r.response==="a"||r.response==="b").map(r=>r.observed_at.slice(0,10))).size;
 const directional=a+b;
 // Descriptive display rule only. At least three directional episodes on three UTC dates.
 const state=directional<3||days<3?"insufficient":a/directional>=0.75?"recurring_a":b/directional>=0.75?"recurring_b":"varied";
 const criteria=CRITERIA.map(([key,label])=>({key,label,n:scoped.filter(r=>r.criterion_reported===key).length})).filter(c=>c.n>0);
 const effects=EFFECTS.map(([key,label])=>({key,label,n:scoped.filter(r=>r.effect_reported===key).length})).filter(c=>c.n>0);
 return {a,b,mixed,none,total:scoped.length,days,state,criteria,effects,criterionMissing:scoped.filter(r=>!r.criterion_reported).length,effectMissing:scoped.filter(r=>!r.effect_reported).length};
}
