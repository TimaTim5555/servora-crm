import {useEffect,useState} from 'react';
import {type Activity,type Deal,type Task,taskMatches} from './model';
import {type SupportTicket} from './supportData';

export type NoticeKind='deal'|'message'|'task'|'support';
export type Notice={id:string;kind:NoticeKind;title:string;detail:string;date:string;target:string};
const key='servora-notifications-v1';
const eventName='servora-notifications-change';
type ReadState=Record<string,string[]>;
function readState():ReadState{try{return JSON.parse(localStorage.getItem(key)||'{}')}catch{return {}}}
export function useNotificationRead(account:string){
 const [state,setState]=useState(readState);
 useEffect(()=>{const sync=()=>setState(readState());window.addEventListener('storage',sync);window.addEventListener(eventName,sync);return()=>{window.removeEventListener('storage',sync);window.removeEventListener(eventName,sync)}},[]);
 const read=new Set(state[account]||[]);
 const mark=(ids:string[])=>{const latest=readState();const next={...latest,[account]:[...new Set([...(latest[account]||[]),...ids])]};localStorage.setItem(key,JSON.stringify(next));setState(next);window.dispatchEvent(new Event(eventName))};
 return {read,mark};
}
const sortNotices=(items:Notice[])=>items.sort((a,b)=>b.date.localeCompare(a.date)||a.id.localeCompare(b.id));
export function employeeNotices(deals:Deal[],activities:Record<string,Activity[]>,tasks:Task[],tickets:SupportTicket[],employee:{id:string;name:string;manager:boolean;companyId:string},access:{messages:boolean;tasks:boolean}){
 const items:Notice[]=[];
 for(const d of deals){
  if(d.stage===0)items.push({id:'deal:'+d.id,kind:'deal',title:'Новая заявка · '+d.name,detail:d.country+' · '+d.source,date:d.createdAt||'',target:d.id});
  if(access.messages)for(const a of activities[d.id]||[]){if(a.kind==='incoming')items.push({id:'message:'+a.id,kind:'message',title:'Сообщение от '+d.name,detail:a.text,date:a.createdAt||((a.date||d.createdAt||'')+'T'+(a.time||'00:00')),target:d.id})}
 }
 if(access.tasks)for(const t of tasks){const deal=deals.find(d=>taskMatches(t,d));if(t.done||employee.manager&&(t.manager?t.manager!==employee.name:!deal))continue;items.push({id:'task:'+(t.id||[t.name,t.person,t.time].join('|')),kind:'task',title:'Задача · '+t.name,detail:[t.person,t.time].filter(Boolean).join(' · '),date:t.createdAt||t.dueDate||'',target:deal?.id||''})}
 for(const t of tickets){if(t.companyId!==employee.companyId||t.creatorId!==employee.id)continue;for(const m of t.messages){if(m.side==='admin')items.push({id:'support:'+m.id,kind:'support',title:'Ответ поддержки · '+t.number,detail:m.text,date:m.createdAt,target:t.id})}}
 return sortNotices(items);
}
export function adminNotices(tickets:SupportTicket[]):Notice[]{return sortNotices(tickets.flatMap(t=>t.messages.filter(m=>m.side==='user').map((m,i)=>({id:'support-admin:'+m.id,kind:'support' as const,title:(i===0?'Новое обращение · ':'Ответ пользователя · ')+t.number,detail:t.companyName+' · '+m.text,date:m.createdAt,target:t.id}))))}
export function noticeDate(date:string){if(!/^\d{4}-\d{2}-\d{2}/.test(date))return '';const d=new Date(date.length===10?date+'T12:00:00':date);return Number.isNaN(d.getTime())?'':d.toLocaleDateString('ru-RU',{day:'numeric',month:'short'})}
