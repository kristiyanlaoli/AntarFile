import { authenticated,noStoreJson } from '@/lib/auth';
import { drive,failure } from '@/lib/drive';
export const dynamic='force-dynamic';
export async function GET(req){
 if(!authenticated(req))return noStoreJson({error:'Silakan login.'},401);
 try{const {storageQuota:q}=await drive('/about?fields=storageQuota');return noStoreJson({limit:q?.limit==null?null:Number(q.limit),usage:q?.usage==null?null:Number(q.usage),driveUsage:q?.usageInDrive==null?null:Number(q.usageInDrive)});}catch(e){return noStoreJson({error:failure(e)},500);}
}
