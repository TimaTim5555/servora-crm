import {useState, type ChangeEvent} from 'react';
import {Check, CheckCircle2, Circle, Download, FileText, Upload} from 'lucide-react';
import {documentsForDeal} from './settingsData';
import type {Deal} from './model';

export type DocumentAttachment={
  id:string;
  dealId:string;
  type:string;
  name:string;
  size:number;
  uploadedAt:string;
};

function openDatabase():Promise<IDBDatabase>{
  return new Promise((resolve,reject)=>{
    const request=indexedDB.open('visa-crm-demo-documents',1);
    request.onupgradeneeded=()=>request.result.createObjectStore('files');
    request.onsuccess=()=>resolve(request.result);
    request.onerror=()=>reject(request.error);
  });
}
export async function storeDocument(id:string,file:File){
  const db=await openDatabase();
  try{
    await new Promise<void>((resolve,reject)=>{
      const tx=db.transaction('files','readwrite');
      tx.objectStore('files').put(file,id);
      tx.oncomplete=()=>resolve();
      tx.onerror=()=>reject(tx.error);
      tx.onabort=()=>reject(tx.error);
    });
  }finally{db.close()}
}
async function getDocument(id:string):Promise<Blob|undefined>{
  const db=await openDatabase();
  try{
    return await new Promise((resolve,reject)=>{
      const req=db.transaction('files','readonly').objectStore('files').get(id);
      req.onsuccess=()=>resolve(req.result as Blob|undefined);
      req.onerror=()=>reject(req.error);
    });
  }finally{db.close()}
}
export async function downloadDocument(attachment:DocumentAttachment){
  const file=await getDocument(attachment.id);
  if(!file)throw new Error('Файл недоступен в этом браузере');
  const url=URL.createObjectURL(file);
  const link=document.createElement('a');
  link.href=url;link.download=attachment.name;document.body.append(link);
  link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function fileSize(size:number){return size<1024*1024?Math.max(1,Math.round(size/1024))+' КБ':(size/1024/1024).toFixed(1)+' МБ'}
function formatDate(value:string){return new Date(value).toLocaleDateString('ru-RU')}
type Props={
  deal:Deal;
  checked:Record<string,boolean>;
  attachments:DocumentAttachment[];
  onToggle?:(type:string)=>void;
  onUpload?:(type:string,files:File[])=>Promise<void>;
  onDownload:(attachment:DocumentAttachment)=>void;
};
export function DocumentChecklist({deal,checked,attachments,onToggle,onUpload,onDownload}:Props){
  const [busy,setBusy]=useState<string|null>(null);
  async function selectFiles(type:string,event:ChangeEvent<HTMLInputElement>){
    const files=Array.from(event.target.files||[]);
    event.target.value='';
    if(!files.length||!onUpload)return;
    setBusy(type);
    try{await onUpload(type,files)}finally{setBusy(null)}
  }
  return <div className="document-checklist">
    {documentsForDeal(deal).map(type=>{
      const files=attachments.filter(a=>a.dealId===deal.id&&a.type===type);
      const received=!!checked[deal.id+type];
      return <div className="document-check-item" key={type}><div className="client-document-row">
        {onToggle?<button className={'checkbox '+(received?'checked':'')} aria-label={(received?'Снять отметку: ':'Отметить полученным: ')+type} onClick={()=>onToggle(type)}>{received&&<Check size={14}/>}</button>:<FileText size={17}/>}
        <span>{type}</span>
        <span className={'document-state '+(received?'ready':'pending')}>{received?<CheckCircle2 size={14}/>:<Circle size={14}/>} {received?'Получен':'Ожидается'}</span>
        {onUpload&&<label className={'document-upload '+(busy===type?'upload-busy':'')}><Upload size={15}/><span>{busy===type?'Загрузка…':'Прикрепить'}</span><input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,.docx" multiple aria-label={'Прикрепить файл: '+type} disabled={busy!==null} onChange={e=>void selectFiles(type,e)}/></label>}
      </div>
      {files.map(file=><div className="document-file-row" key={file.id}><FileText size={17}/><div><strong>{file.name}</strong><small>{fileSize(file.size)} · {formatDate(file.uploadedAt)}</small></div><button className="icon-btn" aria-label={'Скачать '+file.name} title="Скачать файл" onClick={()=>onDownload(file)}><Download size={17}/></button></div>)}
      </div>
    })}
  </div>
}
