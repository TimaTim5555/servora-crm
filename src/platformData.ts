import {dayKey} from './model';
export type Term=1|6|12;
export type CompanyPayment={id:string;date:string;amount:number;term:Term;method:string;reference:string;from:string;until:string};
export type PlatformCompany={id:string;name:string;city:string;owner:string;email:string;phone:string;registered:string;trialUntil:string;paidUntil?:string;blocked:boolean;reason:string;payments:CompanyPayment[]};
export type PlatformData={companies:PlatformCompany[];prices:Record<Term,number>};
export const workspaceId='visa-travel';
export const addDays=(date:string,n:number)=>{const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)};
export function addMonths(date:string,n:number){const d=new Date(date+'T12:00:00Z');const day=d.getUTCDate();d.setUTCDate(1);d.setUTCMonth(d.getUTCMonth()+n);const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10)}
export function entitlement(c:PlatformCompany,today=dayKey()){return c.blocked?'Заблокирована':c.paidUntil&&c.paidUntil>today?'Активна':c.trialUntil>today?'Пробный период':'Истекла'}
export const accessAllowed=(c:PlatformCompany)=>['Активна','Пробный период'].includes(entitlement(c));
export const platformDate=(date?:string)=>date?new Date(date+'T12:00:00').toLocaleDateString('ru-RU'):'—';
export const storageKey='visa-platform-v1';
export function loadPlatform():PlatformData{try{const raw=localStorage.getItem(storageKey);if(raw)return JSON.parse(raw)}catch{}const today=dayKey();let name='Visa Travel',city='Алматы';try{const c=JSON.parse(localStorage.getItem('visa-company-settings-v1')||'null');if(c){name=c.name;city=c.city}}catch{}return {prices:{1:25000,6:135000,12:240000},companies:[{id:workspaceId,name,city,owner:'Айдана',email:'',phone:'',registered:today,trialUntil:addDays(today,14),blocked:false,reason:'',payments:[]}]}}
export function savePlatform(data:PlatformData){localStorage.setItem(storageKey,JSON.stringify(data));window.dispatchEvent(new Event('visa-platform-change'))}
export function registerCompany(details:Pick<PlatformCompany,'name'|'city'|'owner'|'email'|'phone'>):PlatformCompany{const today=dayKey();return {...details,id:crypto.randomUUID(),registered:today,trialUntil:addDays(today,14),blocked:false,reason:'',payments:[]}}
export function recordSubscription(c:PlatformCompany,term:Term,amount:number,date:string,method:string,reference:string):PlatformCompany{const from=[date,c.paidUntil||'',c.trialUntil].sort().at(-1)!;const until=addMonths(from,term);return {...c,paidUntil:until,payments:[...c.payments,{id:crypto.randomUUID(),date,amount,term,method,reference,from,until}]}}
