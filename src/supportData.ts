import {useEffect,useState} from 'react';

export const supportCategories=['Работа с CRM','Ошибка или проблема','Подписка и оплата','Интеграции','Предложение','Другое'] as const;
export const supportStatuses=['Новое','В работе','Ожидает ответа','Решено'] as const;
export type SupportStatus=typeof supportStatuses[number];
export type SupportCategory=typeof supportCategories[number];
export type SupportMessage={id:string;author:string;side:'user'|'admin';text:string;createdAt:string};
export type SupportTicket={id:string;number:string;companyId:string;companyName:string;creatorId:string;creatorName:string;subject:string;category:SupportCategory;status:SupportStatus;createdAt:string;updatedAt:string;messages:SupportMessage[]};
const storageKey='servora-support-v1';
const changeEvent='servora-support-change';
export function readTickets():SupportTicket[]{try{const raw=JSON.parse(localStorage.getItem(storageKey)||'[]');return Array.isArray(raw)?raw:[]}catch{return []}}
function saveTickets(tickets:SupportTicket[]){localStorage.setItem(storageKey,JSON.stringify(tickets));window.dispatchEvent(new Event(changeEvent))}
export function useSupportTickets(){const [tickets,setTickets]=useState(readTickets);useEffect(()=>{const sync=()=>setTickets(readTickets());window.addEventListener(changeEvent,sync);window.addEventListener('storage',sync);return()=>{window.removeEventListener(changeEvent,sync);window.removeEventListener('storage',sync)}},[]);return tickets}
export function createTicket(details:Pick<SupportTicket,'companyId'|'companyName'|'creatorId'|'creatorName'|'subject'|'category'>,text:string){const tickets=readTickets();const now=new Date().toISOString();const id=crypto.randomUUID();const number='SUP-'+String(tickets.length+1).padStart(4,'0');const ticket:SupportTicket={...details,id,number,status:'Новое',createdAt:now,updatedAt:now,messages:[{id:crypto.randomUUID(),author:details.creatorName,side:'user',text,createdAt:now}]};saveTickets([ticket,...tickets]);return ticket;}
export function replyTicket(id:string,author:string,side:SupportMessage['side'],text:string){const tickets=readTickets();const now=new Date().toISOString();saveTickets(tickets.map(t=>t.id===id?{...t,status:side==='admin'?'Ожидает ответа':'В работе',updatedAt:now,messages:[...t.messages,{id:crypto.randomUUID(),author,side,text,createdAt:now}]}:t))}
export function setTicketStatus(id:string,status:SupportStatus){saveTickets(readTickets().map(t=>t.id===id?{...t,status,updatedAt:new Date().toISOString()}:t))}
export function supportDate(value:string){return new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}).format(new Date(value))}
