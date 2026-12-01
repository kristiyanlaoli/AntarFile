import { authenticated, sameOrigin, noStoreJson } from '@/lib/auth';
import { drive, token, failure } from '@/lib/drive';
export const dynamic='force-dynamic';
export const runtime='nodejs';
import { randomUUID } from 'node:crypto';
const marker="appProperties has { key='antarfileClipboard' and value='note-v1' }";
const fields='id,description,createdTime,modifiedTime,appProperties,trashed';
const toNote=f=>({id:f.id,text:f.description||'',createdTime:f.createdTime,modifiedTime:f.modifiedTime,pinned:f.appProperties?.pinned==='true'});
const query=(q,fields)=>new URLSearchParams({q,fields,pageSize:'100'});
async function list(q,fields){let pageToken;const out=[];do{const p=query(q,`nextPageToken,files(${fields})`);if(pageToken)p.set('pageToken',pageToken);const r=await drive('/files?'+p);out.push(...(r.files||[]));pageToken=r.nextPageToken;}while(pageToken);return out;}
async function privateFolder(){
 // Use a dedicated private folder in My Drive, not the potentially shared upload folder.
 const folders=await list("trashed = false and mimeType = 'application/vnd.google-apps.folder' and appProperties has { key='antarfileClipboard' and value='folder-v1' }",'id');
 for(const f of folders){const p=await drive(`/files/${f.id}/permissions?fields=nextPageToken,permissions(type,role)&pageSize=100`);if(!p.nextPageToken&&p.permissions?.length&&p.permissions.every(x=>x.type==='user'&&x.role==='owner'))return f.id;}
 const f=await drive('/files?fields=id',{method:'POST',body:JSON.stringify({name:'AntarFile Clipboard',mimeType:'application/vnd.google-apps.folder',appProperties:{antarfileClipboard:'folder-v1'}})});return f.id;
}
async function writeText(id,metadata,text){
 const boundary='antarfile_'+randomUUID();
 const body=`--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(metadata)}\r\n--${boundary}\r\nContent-Type: text/plain; charset=UTF-8\r\n\r\n${text}\r\n--${boundary}--\r\n`;
 const r=await fetch('https://www.googleapis.com/upload/drive/v3/files'+(id?'/'+id:'')+'?uploadType=multipart&fields='+encodeURIComponent(fields),{method:id?'PATCH':'POST',cache:'no-store',headers:{Authorization:'Bearer '+await token(),'Content-Type':'multipart/related; boundary='+boundary},body});
 const j=await r.json();if(!r.ok)throw Error(j.error?.message||'Google Drive upload failed.');return j;
}
async function ownedNote(id){if(typeof id!=='string'||! /^[\w-]{1,200}$/.test(id))throw Error('Invalid note ID.');const f=await drive(`/files/${id}?fields=${fields}`);if(f.trashed||f.appProperties?.antarfileClipboard!=='note-v1')throw Error('Not a clipboard note.');return f;}
function validText(text){return typeof text==='string'&&text.trim()&&Buffer.byteLength(text,'utf8')<=16000;}
function denied(req){return !authenticated(req)||!sameOrigin(req);}
export async function GET(req){if(!authenticated(req))return noStoreJson({error:'Please log in.'},401);try{const notes=(await list('trashed = false and '+marker,fields)).map(toNote);notes.sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.createdTime.localeCompare(a.createdTime));return noStoreJson({notes});}catch(e){return noStoreJson({error:failure(e)},500);}}
export async function POST(req){if(denied(req))return noStoreJson({error:'Access denied.'},401);try{const {text}=await req.json();if(!validText(text))return noStoreJson({error:'Enter text (maximum 16 KB UTF-8).'},400);const parent=await privateFolder();const f=await writeText(null,{name:'Clipboard-'+new Date().toISOString().replace(/:/g,'-')+'.txt',mimeType:'text/plain',description:text,parents:[parent],appProperties:{antarfileClipboard:'note-v1',pinned:'false'}},text);return noStoreJson({note:toNote(f)});}catch(e){return noStoreJson({error:failure(e)},500);}}
export async function PATCH(req){if(denied(req))return noStoreJson({error:'Access denied.'},401);try{const {id,text,pinned}=await req.json();await ownedNote(id);if(text!==undefined&&!validText(text)||pinned!==undefined&&typeof pinned!=='boolean'||text===undefined&&pinned===undefined)return noStoreJson({error:'Invalid note update.'},400);const metadata={...(text!==undefined?{description:text}:{}),...(pinned!==undefined?{appProperties:{antarfileClipboard:'note-v1',pinned:String(pinned)}}:{})};const f=text!==undefined?await writeText(id,metadata,text):await drive(`/files/${id}?fields=${fields}`,{method:'PATCH',body:JSON.stringify(metadata)});return noStoreJson({note:toNote(f)});}catch(e){return noStoreJson({error:failure(e)},500);}}
export async function DELETE(req){if(denied(req))return noStoreJson({error:'Access denied.'},401);try{const {id}=await req.json();await ownedNote(id);await drive(`/files/${id}`,{method:'DELETE'});return noStoreJson({ok:true});}catch(e){return noStoreJson({error:failure(e)},500);}}
