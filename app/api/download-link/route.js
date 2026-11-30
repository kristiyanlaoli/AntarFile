import { authenticated,sameOrigin,noStoreJson } from '@/lib/auth';
import { drive,owned,failure } from '@/lib/drive';
export async function POST(req){
 if(!authenticated(req)||!sameOrigin(req)) return noStoreJson({error:'Akses ditolak.'},401);
 try{const {id}=await req.json();let f=await owned(id);
 const p=await drive(`/files/${id}/permissions?fields=permissions(id,type,role)`);
 if(!p.permissions?.some(x=>x.type==='anyone')) await drive(`/files/${id}/permissions`,{method:'POST',body:JSON.stringify({type:'anyone',role:'reader',allowFileDiscovery:false})});
 f=await owned(id); return noStoreJson({url:f.webContentLink||`https://drive.google.com/uc?export=download&id=${encodeURIComponent(id)}`});
 }catch(e){return noStoreJson({error:failure(e)},500);}
}
