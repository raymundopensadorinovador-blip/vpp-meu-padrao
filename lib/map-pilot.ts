import type { ResearchRow } from "./map-research";

export const PILOT_VERSION="MAP-pilot-analysis/0.1";
const DOMAINS=["valor","relacoes","autonomia","flexibilidade"] as const;
type Direction="a"|"b";
type Day={person:string;attempt:string;domain:string;day:number;response:Direction|null;map:Direction|null};
type Trial={person:string;domain:string;day:number;actual:Direction;map:Direction;history:Direction|null};
export type Regularity={person:string;domain:string;early:number;late:number;earlyAgreement:number|null;expected:Direction|null;lateAgreement:number|null;result:"insufficient"|"varied"|"recurring"|"not_repeated"};
function directional(v:unknown):v is Direction{return v==="a"||v==="b";}
function unanimous(values:(Direction|null)[]):Direction|null{return values.length&&values.every(v=>v!==null&&v===values[0])?values[0]:null;}
function macro<T extends {person:string}>(rows:T[],hit:(r:T)=>boolean){
 const groups=new Map<string,{n:number;hits:number}>();
 for(const r of rows){const v=groups.get(r.person)||{n:0,hits:0};v.n++;if(hit(r))v.hits++;groups.set(r.person,v);}
 return groups.size?Array.from(groups.values()).reduce((s,v)=>s+v.hits/v.n,0)/groups.size:null;
}
function metrics(rows:Trial[],withHistory=false){
 return {days:rows.length,people:new Set(rows.map(r=>r.person)).size,map:macro(rows,r=>r.actual===r.map),a:macro(rows,r=>r.actual==="a"),b:macro(rows,r=>r.actual==="b"),history:withHistory?macro(rows,r=>r.actual===r.history):null};
}
export function analyzePilot(rows:ResearchRow[]){
 // This is exploratory until scheduled daily collection is implemented.
 // One attempt per participant; do not choose a favorable attempt post hoc.
 const attempts=new Map<string,Set<string>>();
 for(const r of rows){if(r.kind==="attempt"&&r.attempt){const s=attempts.get(r.person)||new Set<string>();s.add(r.attempt);attempts.set(r.person,s);}}
 const included=new Map(Array.from(attempts).filter(([,s])=>s.size===1).map(([p,s])=>[p,Array.from(s)[0]]));
 const duplicatePeople=Array.from(attempts.values()).filter(s=>s.size>1).length;
 const daily=new Map<string,ResearchRow[]>();
 for(const r of rows){
  if(r.kind!=="observation"||!r.attempt||included.get(r.person)!==r.attempt||!DOMAINS.some(k=>k===r.domain)||typeof r.day!=="number"||!Number.isInteger(r.day)||r.day<0||r.day>=30)continue;
  const key=JSON.stringify([r.person,r.attempt,r.domain,r.day]);const a=daily.get(key)||[];a.push(r);daily.set(key,a);
 }
 const days:Day[]=Array.from(daily.values()).map(rs=>{
  const r=rs[0];
  const actual=unanimous(rs.map(x=>directional(x.response)?x.response:null));
  const pred=unanimous(rs.map(x=>{
   const m=x.direction==="preservation"?"a":x.direction==="flexibility"?"b":null;
   // Only a concordant/incompatible row proves audit considered prediction earlier.
   return m&&directional(x.response)&&x.outcome===(x.response===m?"compatible":"incompatible")?m:null;
  }));
  return {person:r.person,attempt:r.attempt!,domain:r.domain!,day:r.day!,response:actual,map:actual?pred:null};
 });
 const regularities:Regularity[]=[];const trials:Trial[]=[];
 for(const [person] of included){
  for(const domain of DOMAINS){
   const ds=days.filter(r=>r.person===person&&r.domain===domain);
   const early=ds.filter(r=>r.day<14&&r.response!==null);
   const late=ds.filter(r=>r.day>=14&&r.response!==null);
   const a=early.filter(r=>r.response==="a").length;
   const majority:Direction=a>early.length/2?"a":"b";
   const earlyAgreement=early.length?Math.max(a,early.length-a)/early.length:null;
   const expected=early.length>=3&&earlyAgreement!==null&&earlyAgreement>=0.75?majority:null;
   const lateAgreement=expected&&late.length>=3?late.filter(r=>r.response===expected).length/late.length:null;
   const result=early.length<3||late.length<3?"insufficient":!expected?"varied":lateAgreement!==null&&lateAgreement>=0.75?"recurring":"not_repeated";
   regularities.push({person,domain,early:early.length,late:late.length,earlyAgreement,expected,lateAgreement,result});
   for(const r of late){if(r.response&&r.map)trials.push({person,domain,day:r.day,actual:r.response,map:r.map,history:expected});}
  }
 }
 const paired=trials.filter(r=>r.history!==null);
 return {participants:rows.filter(r=>r.kind==="participant").length,included:included.size,duplicatePeople,reportedDays:days.length,directionalDays:days.filter(r=>r.response!==null).length,lateDirectional:days.filter(r=>r.day>=14&&r.response!==null).length,regularities,main:metrics(trials),paired:metrics(paired,true),byDomain:DOMAINS.map(domain=>({domain,...metrics(trials.filter(t=>t.domain===domain))}))};
}
export function pilotFixture():ResearchRow[]{
 const rows:ResearchRow[]=[];
 function add(person:string,early:Direction[],late:Direction[],map:Direction){
  const attempt=person+"-T";rows.push({kind:"participant",person},{kind:"attempt",person,attempt,answered:16,version:"TIM-01/1.0"});
  [...early.map((response,i)=>({day:i+1,response})),...late.map((response,i)=>({day:i+15,response}))].forEach(({day,response})=>rows.push({kind:"observation",person,attempt,domain:"valor",day,response,direction:map==="a"?"preservation":"flexibility",outcome:response===map?"compatible":"incompatible"}));
 }
 add("SIM-P01",["a","a","a","b"],["a","a","a","b"],"a");
 add("SIM-P02",["b","b","b","b"],["b","b","b","b"],"a");
 add("SIM-P03",["a","a","a"],["b","b","b"],"b");
 add("SIM-P04",["a"],["a","b","b"],"b");
 rows.push({kind:"participant",person:"SIM-P05"});
 // Duplicates on the same day must not inflate sample; disagreement removes that day.
 rows.push({...rows.find(r=>r.person==="SIM-P01"&&r.kind==="observation"&&r.day===1)!});
 rows.push({kind:"observation",person:"SIM-P01",attempt:"SIM-P01-T",domain:"valor",day:29,response:"mixed",outcome:"inconclusive"});
 return rows;
}
