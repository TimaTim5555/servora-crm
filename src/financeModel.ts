import {dayKey,type Deal,type Payment} from './model';

export type Expense={id:string;date:string;category:string;description:string;amount:number;manager:string};
export type CommissionRule={kind:'percent'|'fixed';value:number};
export type CommissionSettings={default:CommissionRule;overrides:Record<string,CommissionRule>};
export const defaultCommissions:CommissionSettings={default:{kind:'percent',value:5},overrides:{}};
export const expenseCategories=['Аренда','Маркетинг','Зарплата','Связь и сервисы','Офисные расходы','Прочее'];
export const seedExpenses:Expense[]=[
  {id:'expense-1',date:'2026-12-25',category:'Маркетинг',description:'Реклама в социальных сетях',amount:45000,manager:''},
  {id:'expense-2',date:'2026-12-24',category:'Аренда',description:'Аренда офиса',amount:100000,manager:''},
  {id:'expense-3',date:'2026-12-27',category:'Связь и сервисы',description:'Рабочие сервисы отдела продаж',amount:25000,manager:''}
];
export const paymentMethods=['Kaspi','Наличные','Банковский перевод','Карта','Другое'];
export type FinancePeriod='day'|'week'|'month'|'half'|'year'|'all';
export const periodLabels:Record<FinancePeriod,string>={day:'День',week:'Неделя',month:'Месяц',half:'Полгода',year:'Год',all:'Всё время'};
const iso=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
const asDate=(s:string)=>new Date(s+'T12:00:00');
export function periodRange(period:FinancePeriod,anchor:string){
 const date=asDate(anchor), year=date.getFullYear(), month=date.getMonth();
 if(period==='all')return {from:'',to:''};
 if(period==='day')return {from:anchor,to:anchor};
 if(period==='week'){const from=new Date(date);from.setDate(date.getDate()-((date.getDay()+6)%7));const to=new Date(from);to.setDate(from.getDate()+6);return {from:iso(from),to:iso(to)}}
 if(period==='month')return {from:iso(new Date(year,month,1,12)),to:iso(new Date(year,month+1,0,12))};
 if(period==='half'){const first=month<6?0:6;return {from:iso(new Date(year,first,1,12)),to:iso(new Date(year,first+6,0,12))}}
 return {from:year+'-01-01',to:year+'-12-31'};
}
export function shiftPeriod(period:FinancePeriod,anchor:string,direction:number){
 const d=asDate(anchor);
 if(period==='day'||period==='week')d.setDate(d.getDate()+direction*(period==='week'?7:1));
 else if(period==='month'||period==='half'){d.setDate(1);d.setMonth(d.getMonth()+direction*(period==='half'?6:1))}
 else if(period==='year'){d.setMonth(0,1);d.setFullYear(d.getFullYear()+direction)}
 return iso(d);
}
export const formatDate=(value:string|null|undefined)=>value?asDate(value).toLocaleDateString('ru-RU'):'Дата не указана';
export const isInRange=(date:string|null|undefined,range:{from:string;to:string})=>!range.from||!!date&&date>=range.from&&date<=range.to;
export const firstPaidDate=(d:Deal)=>d.payments?.map(p=>p.date).filter((x):x is string=>!!x).sort()[0]||null;
export const saleManager=(d:Deal)=>d.payments?.find(p=>p.date===firstPaidDate(d))?.manager||d.payments?.[0]?.manager||d.manager;
export const outstanding=(d:Deal)=>Math.max(0,d.amount-d.paid);
export function paymentEntries(deals:Deal[]){
 return deals.flatMap(deal=>{let accumulated=0;return (deal.payments||[]).map(payment=>{accumulated+=payment.amount;return {deal,payment,kind:payment.kind||(accumulated<deal.amount?'advance':'final'),commission:payment.commission??Math.round(payment.amount*.05)}})}).sort((a,b)=>(b.payment.date||'').localeCompare(a.payment.date||''));
}
export function makePayment(deal:Deal,amount:number,method:string,date:string,settings:CommissionSettings):Payment{
 const rule=settings.overrides[deal.manager]||settings.default;
 const commission=rule.kind==='percent'?Math.round(amount*rule.value/100):deal.payments?.length?0:rule.value;
 return {id:crypto.randomUUID(),amount,date,manager:deal.manager,method,kind:deal.paid+amount<deal.amount?'advance':'final',commission};
}
export function scheduleRows(deal:Deal){
 let paid=deal.paid;
 return [...(deal.schedule||[])].sort((a,b)=>a.dueDate.localeCompare(b.dueDate)).map(tranche=>{
  const amountPaid=Math.min(tranche.amount,paid);paid-=amountPaid;const remaining=tranche.amount-amountPaid;
  return {tranche,paid:amountPaid,remaining,status:remaining===0?'paid':tranche.dueDate<dayKey()?'overdue':amountPaid>0?'partial':'pending'};
 });
}
