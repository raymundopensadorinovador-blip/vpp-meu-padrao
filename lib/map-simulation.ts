import type {ResearchRow} from "./map-research";
import {analyzePilot} from "./map-pilot";

export const SIM_VERSION="MAP-simulation/1.0";
export const SIM_PEOPLE=[
 {code:"SIM-001",description:"Regularidade com previsão compatível",stop:30,miss:[]},
 {code:"SIM-002",description:"Regularidade com previsão incompatível",stop:30,miss:[4,19]},
 {code:"SIM-003",description:"Mudança de direção entre as fases",stop:30,miss:[]},
 {code:"SIM-004",description:"Respostas variadas e ausências",stop:30,miss:[1,5,9,13,17,21,25,29]},
 {code:"SIM-005",description:"Encerramento antecipado após 10 dias",stop:10,miss:[3]}
] as const;
const dimensions=["valor","relacoes","autonomia","flexibilidade"];
const choices=(p:number,d:number,j:number):string=>{
 if(p===0)return "a";
 if(p===1)return "b";
 if(p===2)return d<14?"a":"b";
 if(p===3)return j===1?"none":j===2?"skip":j===3?"mixed":d%2===0?"a":"b";
 return "b";
};
export function simulatePilot(elapsed:number,withdraw=false){
 const day=Math.max(0,Math.min(30,Math.floor(elapsed)));
 const rows:ResearchRow[]=[];
 const registry=SIM_PEOPLE.map((p,i)=>{
  const sent=Array.from({length:Math.min(day,p.stop)},(_,d)=>d).filter(d=>!(p.miss as readonly number[]).includes(d)).length;
  const removed=withdraw&&i===4&&day>=10;
  const state=removed?"withdrawn":day>=p.stop?(p.stop===30?"completed":"closed"):"active";
  if(!removed){
   const attempt=p.code+"-T01";
   rows.push({kind:"participant",person:p.code},{kind:"attempt",person:p.code,attempt,version:"TIM-01/1.0",answered:16});
   for(let d=0;d<30;d++){
    const status=d>=p.stop&&day>=p.stop?"stopped":d>=day?"future":(p.miss as readonly number[]).includes(d)?"missing":"submitted";
    rows.push({kind:"session",person:p.code,attempt,day:d,status,version:"CDM-01/1.0"});
    if(status==="submitted")dimensions.forEach((domain,j)=>{
     const response=choices(i,d,j);
     const direction=i===3?"inconclusive":i===4?"flexibility":"preservation";
     const outcome=direction==="inconclusive"||!["a","b"].includes(response)?"inconclusive":response===(direction==="preservation"?"a":"b")?"compatible":"incompatible";
     rows.push({kind:"observation",person:p.code,attempt,domain,day:d,response,direction,outcome,version:"CDM-01/1.0"});
    });
   }
  }
  return {...p,state,sent,removed};
 });
 const sessions=rows.filter(r=>r.kind==="session"),obs=rows.filter(r=>r.kind==="observation");
 const count=(s:string)=>sessions.filter(r=>r.status===s).length;
 const submitted=count("submitted"),missing=count("missing"),stopped=count("stopped"),future=count("future");
 return {day,registry,rows,submitted,missing,stopped,future,coverage:submitted+missing?submitted/(submitted+missing):null,compatible:obs.filter(r=>r.outcome==="compatible").length,incompatible:obs.filter(r=>r.outcome==="incompatible").length,inconclusive:obs.filter(r=>r.outcome==="inconclusive").length,analysis:analyzePilot(rows)};
}
export function simulationChecks(){
 const a=simulatePilot(30),b=simulatePilot(30,true),start=simulatePilot(0);
 const count=(result:string)=>a.analysis.regularities.filter(r=>r.result===result).length;
 return [
 {label:"150 janelas originais; 119 enviadas, 11 ausentes, 20 interrompidas",ok:a.submitted===119&&a.missing===11&&a.stopped===20&&a.future===0},
 {label:"476 escolhas; resultados favoráveis, contrários e inconclusivos",ok:a.compatible===212&&a.incompatible===176&&a.inconclusive===88},
 {label:"H8: 8 recorrentes, 4 não repetidas, 1 variada e 7 insuficientes",ok:count("recurring")===8&&count("not_repeated")===4&&count("varied")===1&&count("insufficient")===7},
 {label:"H10: 124 dias-dimensão; MAP 33,3%, histórico 66,7%",ok:a.analysis.main.days===124&&a.analysis.main.people===3&&Math.abs((a.analysis.main.map??0)-1/3)<1e-9&&Math.abs((a.analysis.paired.history??0)-2/3)<1e-9},
 {label:"Retirada exclui todas as linhas do participante da consulta",ok:b.registry[4].removed&&!b.rows.some(r=>r.person==="SIM-005")&&b.submitted===110&&b.stopped===0},
 {label:"Início não antecipa respostas futuras",ok:start.submitted===0&&start.future===150&&start.analysis.main.days===0}
 ];
}
