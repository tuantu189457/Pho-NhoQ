const database=new Promise((resolve,reject)=>{
 const open=indexedDB.open('PhoNho-V8-editor',1);
 open.onupgradeneeded=()=>open.result.createObjectStore('cities');
 open.onerror=()=>reject(open.error);
 open.onsuccess=()=>resolve(open.result)
});
export async function storeCity(slot,value){
 const db=await database;
 return new Promise((resolve,reject)=>{
  const t=db.transaction('cities',value===undefined?'readonly':'readwrite');
  const s=t.objectStore('cities'),q=value===undefined?s.get(slot):s.put(value,slot);
  t.oncomplete=()=>resolve(q.result);t.onabort=()=>reject(t.error)
 })
}
// Atomic multi-slot city switch; manual saves use their existing independent slot.
export async function storeCities(entries){
 const db=await database;
 return new Promise((resolve,reject)=>{
  const t=db.transaction('cities','readwrite'),s=t.objectStore('cities');
  t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error);
  for(const [slot,value] of Object.entries(entries))s.put(value,slot)
 })
}
export function download(name,text){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([text],{type:'application/json'}));
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),3000)
}
