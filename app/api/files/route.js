import { authenticated,sameOrigin,noStoreJson } from '@/lib/auth';
import { drive,owned,fields,failure } from '@/lib/drive';
export const dynamic='force-dynamic';
export async function GET(req){
 if(!authenticated(req)) return noStoreJson({error:'Silakan login.'},401);
 try{let pageToken; const files=[];do{const p=new URLSearchParams({q:"trashed = false and appProperties has { key='antarfile' and value='v2' }",fields:`nextPageToken,files(${fields})`,pageSize:'100',orderBy:'createdTime desc',...(pageToken?{pageToken}:{})}); const j=await drive('/files?'+p);files.push(...(j.files||[]).map(({id,name,size,createdTime})=>({id,name,size:Number(size||0),createdTime})));pageToken=j.nextPageToken;}while(pageToken);return noStoreJson({files});}catch(e){return noStoreJson({error:failure(e)},500);}
}
export async function DELETE(req){
 if(!authenticated(req)||!sameOrigin(req)) return noStoreJson({error:'Akses ditolak.'},401);
 try{const {id}=await req.json();await owned(id);await drive(`/files/${id}`,{method:'DELETE'});return noStoreJson({ok:true});}catch(e){return noStoreJson({error:failure(e)},500);}
}
