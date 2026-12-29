import {AnimatedMetricValue} from './DashboardMotion';
import {useState} from 'react';
import {Phone,PhoneCall,PhoneMissed,MessageCircle,Send,Inbox,Clock,Users,Target} from 'lucide-react';
import {currency,dayKey,channelFor,callOutcomeLabels,type Deal,type Activity} from './model';
import {firstPaidDate,formatDate,isInRange,type FinancePeriod,paymentEntries} from './financeModel';

export type ActivityRow={deal:Deal;activity:Activity;employee:string;date:string|null};
type Range={from:string;to:string};
type Receipt=ReturnType<typeof paymentEntries>[number];
const sum=<T,>(rows:T[],value:(r:T)=>number)=>rows.reduce((n,r)=>n+value(r),0);
const ratio=(n:number,d:number)=>d?Math.round(n/d*100):0;
const seedActors:Record<string,string>={'VISA-0154':'Алина','VISA-0153':'Руслан','VISA-0152':'Алина','VISA-0151':'Диана','VISA-0150':'Руслан','VISA-0149':'Диана','VISA-0148':'Алина','VISA-0147':'Руслан','VISA-0108':'Алина'};
export function collectActivity(deals:Deal[],activities:Record<string,Activity[]>,range:Range,managerMatches:(name:string)=>boolean){
 return deals.flatMap(deal=>(activities[deal.id]||[]).flatMap(activity=>{
   if(!activity.call&&activity.kind!=='incoming'&&activity.kind!=='outgoing')return [];
   const seed=activity.id===deal.id+'-in'||activity.id===deal.id+'-out';
   const date=activity.call?.date||activity.date||(seed?deal.createdAt:null)||null;
   const employee=activity.employee||(activity.kind==='outgoing'?activity.author:undefined)||(seed?seedActors[deal.id]:undefined)||deal.manager;
   return managerMatches(employee)&&isInRange(date,range)?[{deal,activity,employee,date}]:[]
 })).sort((a,b)=>((b.date||'')+b.activity.time).localeCompare((a.date||'')+a.activity.time));
}
export function activityStats(rows:ActivityRow[]){
 const calls=rows.filter(r=>r.activity.call),answered=calls.filter(r=>r.activity.call?.outcome==='answered').length;
 const outgoing=rows.filter(r=>r.activity.kind==='outgoing'),incoming=rows.filter(r=>r.activity.kind==='incoming');
 const dialogs=new Set([...outgoing,...incoming].map(r=>r.deal.id));
 const inboundDialogs=new Set(incoming.map(r=>r.deal.id));
 const answeredDialogs=new Set(incoming.filter(i=>outgoing.some(o=>o.deal.id===i.deal.id&&!!i.date&&!!o.date&&(o.date+o.activity.time)>=(i.date+i.activity.time))).map(r=>r.deal.id));
 return {calls:calls.length,answered,missed:calls.length-answered,connect:ratio(answered,calls.length),outgoingCalls:calls.filter(r=>r.activity.call?.direction==='outgoing').length,incomingCalls:calls.filter(r=>r.activity.call?.direction==='incoming').length,seconds:sum(calls,r=>r.activity.call?.durationSeconds||0),outgoing:outgoing.length,incoming:incoming.length,dialogs:dialogs.size,answeredDialogs:answeredDialogs.size,unansweredDialogs:inboundDialogs.size-answeredDialogs.size,replyRate:ratio(answeredDialogs.size,inboundDialogs.size),contacts:new Set(rows.map(r=>r.deal.clientId||r.deal.id)).size};
}
const dayIso=(d:Date)=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
function buckets(range:Range,dates:string[],granularity:'day'|'month'){
 const sorted=dates.filter(Boolean).sort();const from=range.from||sorted[0]||dayKey(),to=range.to||sorted.at(-1)||dayKey();
 const begin=new Date(from+'T12:00:00'),end=new Date(to+'T12:00:00');
 if(granularity==='month')begin.setDate(1);
 const values:string[]=[];
 while(begin<=end){values.push(granularity==='month'?dayIso(begin).slice(0,7):dayIso(begin));if(granularity==='month')begin.setMonth(begin.getMonth()+1);else begin.setDate(begin.getDate()+1)}
 return values;
}
const bucketLabel=(key:string,short=false)=>key.length===7?new Date(key+'-01T12:00:00').toLocaleDateString('ru-RU',{month:short?'short':'long',year:short?undefined:'numeric'}):new Date(key+'T12:00:00').toLocaleDateString('ru-RU',{day:'numeric',month:short?'short':'long',year:short?undefined:'numeric'});
export function SalesTrend({period,range,cohort,sales,payments,onOpen}:{period:FinancePeriod;range:Range;cohort:Deal[];sales:Deal[];payments:Receipt[];onOpen:(d:Deal,tab?:string)=>void}){
 const [group,setGroup]=useState<'auto'|'day'|'month'>('auto');
 const [chosen,setChosen]=useState('');
 const [hovered,setHovered]=useState('');
 const granularity=group==='auto'?(period==='half'||period==='year'||period==='all'?'month':'day'):group;
 const dates=[...cohort.map(d=>d.createdAt||''),...sales.map(d=>firstPaidDate(d)||''),...payments.map(r=>r.payment.date||'')];
 const keys=buckets(range,dates,granularity);
 const matches=(date:string|null|undefined,key:string)=>!!date&&date.startsWith(key);
 const data=keys.map(key=>({key,leads:cohort.filter(d=>matches(d.createdAt,key)),sales:sales.filter(d=>matches(firstPaidDate(d),key)),payments:payments.filter(r=>matches(r.payment.date,key))})).map(r=>({...r,salesAmount:sum(r.sales,d=>d.amount),received:sum(r.payments,p=>p.payment.amount)}));
 const max=Math.max(1,...data.flatMap(r=>[r.salesAmount,r.received]));
 const active=data.find(r=>r.key===hovered)||data.find(r=>r.key===chosen)||data.slice().reverse().find(r=>r.salesAmount||r.received||r.leads.length)||data.at(-1);
 const selected=data.find(r=>r.key===chosen);
 const rows=selected?Array.from(new Map([...selected.leads,...selected.sales,...selected.payments.map(x=>x.deal)].map(d=>[d.id,d])).values()):[];
 const labelStep=Math.max(1,Math.ceil(data.length/12));
 return <section className="card analytics-trend interactive-trend"><div className="card-head"><div><h2>Динамика продаж</h2><p>Выберите столбец, чтобы открыть показатели периода</p></div><div className="segmented trend-group"><button className={group==='day'?'active':''} onClick={()=>{setGroup('day');setChosen('');setHovered('')}}>Дни</button><button className={group==='month'?'active':''} onClick={()=>{setGroup('month');setChosen('');setHovered('')}}>Месяцы</button><button className={group==='auto'?'active':''} onClick={()=>{setGroup('auto');setChosen('');setHovered('')}}>Авто</button></div></div>
 <div className="trend-summary"><div><span>{active?bucketLabel(active.key):'Нет данных'}</span><strong>{currency(active?.salesAmount||0)}</strong><small>Продажи</small></div><div><span>Поступления</span><strong className="green">{currency(active?.received||0)}</strong><small>Платежей: {active?.payments.length||0}</small></div><div><span>Заявки</span><strong>{active?.leads.length||0}</strong><small>Продаж: {active?.sales.length||0}</small></div></div>
 <div className="trend-chart-layout"><div className="trend-axis">{[max,max*.75,max*.5,max*.25,0].map((n,i)=><small key={i}>{new Intl.NumberFormat('ru-RU',{notation:'compact',maximumFractionDigits:1}).format(n)}</small>)}</div><div className="trend-scroll"><div className="trend-columns" style={{minWidth:Math.max(0,data.length*23)}}>{data.map((r,i)=><button key={r.key} className={'trend-column '+(active?.key===r.key?'highlight ':'')+(chosen===r.key?'chosen':'')} onMouseEnter={()=>setHovered(r.key)} onMouseLeave={()=>setHovered('')} onFocus={()=>setHovered(r.key)} onBlur={()=>setHovered('')} aria-label={bucketLabel(r.key)+': продажи '+currency(r.salesAmount)+', оплаты '+currency(r.received)} aria-pressed={chosen===r.key} onClick={()=>setChosen(chosen===r.key?'':r.key)}><div className="trend-bar-pair metric-bar-motion"><i style={{height:r.salesAmount/max*100+'%'}}/><i style={{height:r.received/max*100+'%'}}/></div><small>{i%labelStep===0||i===data.length-1?bucketLabel(r.key,true):''}</small></button>)}</div></div></div><div className="trend-legend"><span><i/> Продажи</span><span><i/> Оплаты</span><span>Нажмите на столбец для детализации</span></div>
 {selected&&<div className="trend-details"><div><h3>Операции за {bucketLabel(selected.key)}</h3><button className="link" onClick={()=>setChosen('')}>Закрыть детали</button></div>{rows.length?<div className="trend-detail-list">{rows.map(d=><button key={d.id} onClick={()=>onOpen(d,'Оплаты')}><span><strong>{d.name}</strong><small>{d.id}</small></span><span>{currency(sum(selected.payments.filter(x=>x.deal.id===d.id),r=>r.payment.amount))}</span></button>)}</div>:<p className="muted">В выбранную дату операций не было.</p>}</div>}</section>
}
export function ActivityPanel({rows,range,managerLabel,onOpen}:{rows:ActivityRow[];range:Range;managerLabel:string;onOpen:(deal:Deal,tab?:string)=>void}){
 const [filter,setFilter]=useState<'all'|'calls'|'answered'|'missed'|'messages'>('all');
 const [limit,setLimit]=useState(12);
 const stat=activityStats(rows);
 const metrics=[{label:'Всего звонков',value:stat.calls,icon:Phone,filter:'calls' as const,hint:stat.outgoingCalls+' исходящих · '+stat.incomingCalls+' входящих'},{label:'Дозвоны',value:stat.answered,icon:PhoneCall,filter:'answered' as const,hint:stat.connect+'% успешных'},{label:'Недозвоны',value:stat.missed,icon:PhoneMissed,filter:'missed' as const,hint:'Не ответил, занято, отклонён'},{label:'Отправлено сообщений',value:stat.outgoing,icon:Send,filter:'messages' as const,hint:stat.incoming+' входящих'},{label:'Диалоги',value:stat.dialogs,icon:MessageCircle,filter:'messages' as const,hint:'С ответом: '+stat.answeredDialogs},{label:'Клиенты в контакте',value:stat.contacts,icon:Users,filter:'all' as const,hint:'Уникальные клиенты со звонками и сообщениями'}];
 const filtered=rows.filter(r=>filter==='all'||filter==='calls'&&r.activity.call||filter==='answered'&&r.activity.call?.outcome==='answered'||filter==='missed'&&r.activity.call&&r.activity.call.outcome!=='answered'||filter==='messages'&&!r.activity.call);
 const recordedDates=rows.map(r=>r.date||'').filter(Boolean);
 const end=range.to&&range.to<dayKey()?range.to:dayKey();
 const days=buckets({from:range.from||recordedDates.sort()[0]||dayKey(),to:end},recordedDates,'day').reverse().map(date=>({date,...activityStats(rows.filter(r=>r.date===date))}));
 const channelNames=['WhatsApp','Telegram','Instagram','TikTok','Внутренний диалог'];
 const channelStats=channelNames.map(name=>({name,...activityStats(rows.filter(r=>!r.activity.call&&channelFor(r.deal)===name))}));
 const duration=(n:number)=>Math.floor(n/60)+' мин '+n%60+' сек';
 return <section className="card activity-report"><div className="card-head"><div><h2>Рабочая активность{managerLabel?' · '+managerLabel:''}</h2><p>Звонки и сообщения, зафиксированные в CRM за выбранный период</p></div><span className="activity-report-note">Звонки вносятся вручную</span></div><div className="activity-kpis">{metrics.map((m,i)=><button className={'activity-kpi '+(filter===m.filter&&(m.filter!=='messages'||i===3)?'active':'')} key={m.label} onClick={()=>{setFilter(m.filter);setLimit(12)}}><m.icon size={19}/><span>{m.label}</span><AnimatedMetricValue value={m.value}/><small>{m.hint}</small></button>)}</div>
 <div className="activity-quality"><div><Clock size={18}/><div><small>Время разговоров</small><AnimatedMetricValue value={stat.seconds} format={duration}/></div></div><div><Target size={18}/><div><small>Доля дозвонов</small><AnimatedMetricValue value={stat.connect+"%"}/></div></div><div><Inbox size={18}/><div><small>Диалоги без ответа</small><AnimatedMetricValue value={stat.unansweredDialogs}/></div></div><div><MessageCircle size={18}/><div><small>Ответы на входящие диалоги</small><AnimatedMetricValue value={stat.replyRate+"%"}/></div></div></div>
 <div className="activity-report-body"><section><h3>Активность по дням</h3><div className="table-scroll"><table><thead><tr><th>Дата</th><th>Звонки</th><th>Дозвоны</th><th>Недозвоны</th><th>Исходящие</th><th>Входящие</th></tr></thead><tbody>{days.map(d=><tr key={d.date}><td>{formatDate(d.date)}</td><td>{d.calls}</td><td className="green">{d.answered}</td><td className={d.missed?'orange':''}>{d.missed}</td><td>{d.outgoing}</td><td>{d.incoming}</td></tr>)}{!days.length&&<tr><td colSpan={6} className="empty">Нет зарегистрированной активности</td></tr>}</tbody></table></div></section><section><div className="activity-history-title"><h3>История контактов</h3><select aria-label="Фильтр истории контактов" value={filter} onChange={e=>{setFilter(e.target.value as typeof filter);setLimit(12)}}><option value="all">Все контакты</option><option value="calls">Звонки</option><option value="answered">Дозвоны</option><option value="missed">Недозвоны</option><option value="messages">Переписка</option></select></div><div className="activity-history-list">{filtered.slice(0,limit).map(r=><button key={r.activity.id} onClick={()=>onOpen(r.deal,'Переписка')}><span className={'activity-history-icon '+(r.activity.call?.outcome==='answered'?'green':'')}>{r.activity.call?<Phone size={16}/>:r.activity.kind==='outgoing'?<Send size={16}/>:<MessageCircle size={16}/>}</span><div><strong>{r.deal.name}</strong><p>{r.activity.call?callOutcomeLabels[r.activity.call.outcome]+' · '+(r.activity.call.direction==='outgoing'?'Исходящий':'Входящий'):r.activity.kind==='outgoing'?'Отправлено сообщение':'Входящее сообщение'}</p><small>{r.employee} · {formatDate(r.date)} · {r.activity.time}</small></div></button>)}{!filtered.length&&<div className="empty">Нет контактов по выбранному фильтру</div>}</div>{filtered.length>limit&&<button className="link activity-more" onClick={()=>setLimit(n=>n+12)}>Показать ещё</button>}</section></div><div className="activity-channel-report"><h3>Переписка по каналам</h3><div className="table-scroll"><table><thead><tr><th>Канал</th><th>Исходящие сообщения</th><th>Входящие сообщения</th><th>Диалоги</th><th>Диалоги с ответом</th><th>Диалоги без ответа</th></tr></thead><tbody>{channelStats.map(c=><tr key={c.name}><td><strong>{c.name}</strong></td><td>{c.outgoing}</td><td>{c.incoming}</td><td>{c.dialogs}</td><td className="green">{c.answeredDialogs}</td><td className={c.unansweredDialogs?'orange':''}>{c.unansweredDialogs}</td></tr>)}</tbody></table></div></div>
 </section>
}
