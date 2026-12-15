import {NextRequest,NextResponse} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {timingSafeEqual} from "node:crypto";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=60;
const APP_ORIGIN="https://vpp-meu-padrao.vercel.app";
function equal(a:string,b:string){const x=Buffer.from(a),y=Buffer.from(b);return x.length===y.length&&timingSafeEqual(x,y);}
export async function GET(req:NextRequest){
 const secret=process.env.CRON_SECRET;
 if(!secret||!equal(req.headers.get("authorization")||"","Bearer "+secret))return NextResponse.json({error:"unauthorized"},{status:401});
 // Never send from previews, or until explicit deployment and database release gates are enabled.
 if(process.env.VERCEL_ENV!=="production"||process.env.MAP_CDM_PUSH_ENABLED!=="true")return NextResponse.json({enabled:false});
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL,key=process.env.SUPABASE_SERVICE_ROLE_KEY,apiKey=process.env.ONESIGNAL_REST_API_KEY,appId=process.env.ONESIGNAL_APP_ID;
 if(!url||!key||!apiKey||!appId)return NextResponse.json({error:"configuration_missing"},{status:503});
 const db=createClient(url,key,{auth:{persistSession:false,autoRefreshToken:false}});
 const {data,error}=await db.rpc("map_cdm_claim_reminders_v1");
 if(error)return NextResponse.json({error:"claim_failed"},{status:503});
 const counts={accepted:0,failed:0,skipped:0,unknown:0};
 for(const claim of (data||[]) as {id:string}[]){
  let state:keyof typeof counts="unknown";
  try{
   // Re-check opt-in, consent, window and response immediately before sending.
   const {data:target,error:e}=await db.rpc("map_cdm_check_reminder_v1",{claim_id:claim.id});
   if(e)throw Error("recheck");
   if(!target||!target.recipient){state="skipped";}
   else{
    const response=await fetch("https://api.onesignal.com/notifications",{
     method:"POST",headers:{"Authorization":"Key "+apiKey,"Content-Type":"application/json"},
     body:JSON.stringify({app_id:appId,target_channel:"push",include_aliases:{external_id:[target.recipient]},headings:{en:"Meu Padrão",pt:"Meu Padrão"},contents:{en:"You have an optional update available in the app.",pt:"Há um registro opcional disponível no aplicativo."},url:APP_ORIGIN+"/painel",ttl:Math.min(900,Number(target.ttl)),idempotency_key:claim.id}),
     signal:AbortSignal.timeout(7000)
    });
    if(!response.ok)state="failed";
    else{const body=await response.json();state=typeof body.id==="string"&&body.id.length>0?"accepted":"failed";}
   }
  }catch{state="unknown";}
  const {error:e}=await db.rpc("map_cdm_finish_reminder_v1",{claim_id:claim.id,outcome:state});
  counts[e?"unknown":state]++;
 }
 return NextResponse.json({enabled:true,...counts});
}
