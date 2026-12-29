import {createContext,useContext} from 'react';
export type Payment = { id: string; amount: number; date: string | null; manager: string; method?: string; kind?: 'advance'|'final'; commission?: number };
export type PaymentTranche = { id:string; dueDate:string; amount:number };
export type Deal = {
  id: string;
  clientId?: string;
  name: string;
  phone?: string;
  country: string;
  flag: string;
  visa: string;
  people: number;
  manager: string;
  amount: number;
  paid: number;
  discount?: number;
  schedule?: PaymentTranche[];
  packageId?: string;
  packageName?: string;
  packageDescription?: string;
  documentChecklist?: string[];
  contracts?: {id:string;templateName:string;date:string;number:string;text:string}[];
  stage: number;
  source: string;
  city: string;
  branch?: string;
  date: string;
  createdAt?: string;
  payments?: Payment[];
};
export type Task = {
  id?: string;
  dealId?: string;
  name: string;
  person: string;
  time: string;
  done: boolean;
  manager?: string;
  dueDate?: string;
  dueTime?: string;
  priority?: 'Обычный' | 'Высокий' | 'Срочный';
  description?: string;
  completedAt?: string;
  createdAt?: string;
};
export type Activity = {
  id: string;
  kind: 'incoming' | 'outgoing' | 'note' | 'system';
  text: string;
  time: string;
  author?: string;
  employee?: string;
  date?: string;
  createdAt?: string;
  call?: CallData;
};
export type CallData = {
  direction: 'outgoing'|'incoming';
  outcome: 'answered'|'no_answer'|'busy'|'rejected';
  durationSeconds: number;
  date: string;
  time: string;
  notes: string;
};
export const callOutcomeLabels:Record<CallData['outcome'],string>={answered:'Дозвон',no_answer:'Не ответил',busy:'Занято',rejected:'Отклонён'};
export const stages = ['Новая заявка','Консультация','Ожидание оплаты','Услуга оплачена','Запись на подачу','Сбор документов','Документы собраны','Подача документов','Ожидание решения','Виза получена','Отказ в визе','Не реализовано'];
export const stageColors = ['#64748b','#4f77e8','#d69733','#178f72','#7e65c9','#4188c1','#139a99','#5966c8','#b57a38','#25986a','#d35d65','#94a3b8'];
export type PipelineStage={id:number;label:string;color:string;enabled:boolean};
export const defaultPipeline:PipelineStage[]=stages.map((label,id)=>({id,label,color:stageColors[id],enabled:true}));
export const PipelineContext=createContext<PipelineStage[]>(defaultPipeline);
export const usePipeline=()=>useContext(PipelineContext);
export const isActiveStage=(stage:number)=>stage>=1&&stage<=8||stage>=12;
export const isOpenStage=(stage:number)=>stage===0||isActiveStage(stage);
export const currency = (n: number) => new Intl.NumberFormat('ru-RU').format(n) + ' ₸';
export const initials = (s: string) => s.split(' ').map(x => x[0]).slice(0,2).join('');
export const dayKey = (date = new Date()) => new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Almaty',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);
export const clockTime = () => new Intl.DateTimeFormat('ru-RU',{timeZone:'Asia/Almaty',hour:'2-digit',minute:'2-digit'}).format(new Date());
export const channelFor = (deal: Deal) => ['WhatsApp','Telegram','Instagram','TikTok'].includes(deal.source) ? deal.source : 'Внутренний диалог';
export const taskMatches = (t: Task, d: Deal) => t.dealId ? t.dealId === d.id : t.person === d.name;
export const taskDueDate = (task: Task) => task.dueDate || (task.time.startsWith('Сегодня')?'2026-12-27':task.time.startsWith('Завтра')?'2026-12-28':'');
export const taskDueTime = (task: Task) => task.dueTime || task.time.match(/\d{2}:\d{2}/)?.[0] || '';
export const taskStatus = (task: Task): 'done'|'overdue'|'open' => {
  if(task.done) return 'done';
  const date=taskDueDate(task), time=taskDueTime(task);
  return date&&(date<dayKey()||date===dayKey()&&!!time&&time<clockTime())?'overdue':'open';
};
export const taskDateLabel = (date: string, time: string) => {
  const now = dayKey();
  const tomorrow = dayKey(new Date(Date.now()+86400000));
  return (date === now ? 'Сегодня' : date === tomorrow ? 'Завтра' : new Date(date+'T12:00:00').toLocaleDateString('ru-RU')) + (time ? ', '+time : '');
};
export function Avatar({name,small=false}:{name:string;small?:boolean}) {
  return <span className={'avatar '+(small?'small':'')} style={{background:['#e9e9fb','#e1f2ec','#f9ead9','#e2edfb'][name.length%4],color:['#6253b7','#26846a','#a66a32','#4876b2'][name.length%4]}}>{initials(name)}</span>;
}
export function Badge({stage}:{stage:number}) {
  const definition=usePipeline().find(s=>s.id===stage)||defaultPipeline.find(s=>s.id===stage);
  const color=definition?.color||'#64748b';
  return <span className="badge" style={{color,background:color+'15'}}><i style={{background:color}}/>{definition?.label||'Неизвестный этап'}</span>;
}
