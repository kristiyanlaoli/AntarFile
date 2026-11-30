const BASE = 'https://www.googleapis.com/drive/v3';
export const fields = 'id,name,size,createdTime,webContentLink,webViewLink,appProperties,trashed';
let cached;
export async function token(){
 if(cached && cached.until > Date.now()) return cached.value;
 const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN } = process.env;
 if(!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET || !GOOGLE_REFRESH_TOKEN) throw Error('Google Drive belum dikonfigurasi.');
 const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:GOOGLE_CLIENT_ID,client_secret:GOOGLE_CLIENT_SECRET,refresh_token:GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'}),cache:'no-store'});
 const j=await r.json(); if(!r.ok) throw Error('OAuth Google: '+(j.error || r.status));
 cached={value:j.access_token,until:Date.now()+(j.expires_in-60)*1000}; return cached.value;
}
export async function drive(path, options={}){
 const r=await fetch(BASE+path,{...options,cache:'no-store',headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json',...options.headers}});
 if(!r.ok){const j=await r.json().catch(()=>({})); throw Error(j.error?.message || `Drive HTTP ${r.status}`);}
 return r.status===204 ? null : r.json();
}
export async function owned(id){
 if(typeof id!=='string'||! /^[\w-]{1,200}$/.test(id)) throw Error('ID tidak valid.');
 const f=await drive(`/files/${id}?fields=${fields}`);
 if(f.trashed || f.appProperties?.antarfile!=='v2') throw Error('File bukan milik Antarfile.');
 return f;
}
export function failure(e){return e instanceof Error?e.message:'Terjadi kesalahan.';}
