import { authenticated,sameOrigin,noStoreJson } from '@/lib/auth';
import { drive,owned,failure } from '@/lib/drive';
export async function POST(req){
 if(!authenticated(req)||!sameOrigin(req)) return noStoreJson({error:'Akses ditolak.'},401);
 try{
  const {id,name}=await req.json();
  if(typeof name!=='string'||!name.trim()||name.trim().length>255||/[\x00-\x1f\x7f]/.test(name)) return noStoreJson({error:'Nama file tidak valid.'},400);
  await owned(id);
  const file=await drive(`/files/${id}?fields=id,name`,{method:'PATCH',body:JSON.stringify({name:name.trim()})});
  return noStoreJson({file});
 }catch(e){return noStoreJson({error:failure(e)},500);}
}
