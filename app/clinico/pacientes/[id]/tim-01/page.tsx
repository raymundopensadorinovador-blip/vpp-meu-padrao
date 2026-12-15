import Tim01History from "@/components/Tim01History";
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;return <Tim01History patientId={id}/>;}
