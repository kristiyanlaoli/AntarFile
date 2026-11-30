import {authenticated,noStoreJson} from '@/lib/auth';
import {owned,token,failure} from '@/lib/drive';
export const dynamic='force-dynamic';
export const runtime='nodejs';
const types={pdf:'application/pdf',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',mp4:'video/mp4',webm:'video/webm',mp3:'audio/mpeg',wav:'audio/wav',ogg:'audio/ogg',m4a:'audio/mp4'};
export async function GET(req){
 if(!authenticated(req))return noStoreJson({error:'Silakan login.'},401);
 try{
 const id=new URL(req.url).searchParams.get('id');const f=await owned(id);const ext=f.name.split('.').pop().toLowerCase();const type=Object.hasOwn(types,ext)?types[ext]:null;
 if(!type)return noStoreJson({error:'Format preview tidak didukung.'},415);
 const range=req.headers.get('range');if(range&&!/^bytes=(?:\d+-\d*|-\d+)$/.test(range))return new Response(null,{status:416});
 const upstream=await fetch(`https://www.googleapis.com/drive/v3/files/${encodeURIComponent(id)}?alt=media`,{headers:{Authorization:'Bearer '+await token(),...(range?{Range:range}:{})},cache:'no-store',signal:req.signal});
 if(!upstream.ok){await upstream.body?.cancel();return noStoreJson({error:'Preview Google Drive: HTTP '+upstream.status},upstream.status===416?416:502);}
 const headers=new Headers({'Content-Type':type,'Content-Disposition':'inline','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; sandbox",'Cross-Origin-Resource-Policy':'same-origin','X-Frame-Options':'SAMEORIGIN'});
 for(const key of ['content-range','accept-ranges']){const value=upstream.headers.get(key);if(value)headers.set(key,value);}
 return new Response(upstream.body,{status:upstream.status,headers});
 }catch(e){return noStoreJson({error:failure(e)},500);}
}
