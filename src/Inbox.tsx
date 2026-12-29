import {isOpenStage} from './model';
import {useEffect,useState} from 'react';
import {Search,MessageCircle,Send,Instagram,Music2,ArrowUpRight,Phone,UserRound,Clock,FileText,ChevronLeft,Inbox,CheckCheck} from 'lucide-react';
import {Conversation} from './DealWorkspace';
import {Avatar,Badge,channelFor,currency,taskMatches,type Deal,type Activity,type Task,type CallData} from './model';

const channels=[{name:'WhatsApp',Icon:MessageCircle,color:'#168765'},{name:'Telegram',Icon:Send,color:'#2a82b5'},{name:'Instagram',Icon:Instagram,color:'#b44483'},{name:'TikTok',Icon:Music2,color:'#26343c'}];
type Props={deals:Deal[];activities:Record<string,Activity[]>;tasks:Task[];activeId:string;onSelect:(id:string)=>void;onOpen:(deal:Deal,tab?:string)=>void;onAdd:(id:string,kind:Activity['kind'],text:string,author?:string)=>void;onLogCall:(id:string,call:CallData)=>void};
const incoming=(items:Activity[])=>items.filter(a=>a.kind==='incoming');
const messages=(items:Activity[])=>items.filter(a=>a.kind==='incoming'||a.kind==='outgoing');
function getRead():Record<string,string[]>{try{return JSON.parse(localStorage.getItem('visa-inbox-read-v1')||'{}')}catch{return {}}}
function ChannelBadge({channel}:{channel:string}){const c=channels.find(c=>c.name===channel);const Icon=c?.Icon||MessageCircle;return <span className="inbox-channel" style={{color:c?.color||'#697982'}}><Icon size={13}/>{channel}</span>}
export function InboxWorkspace({deals,activities,tasks,activeId,onSelect,onOpen,onAdd,onLogCall}:Props){
 const [channel,setChannel]=useState('Все');
 const [query,setQuery]=useState('');
 const [unreadOnly,setUnreadOnly]=useState(false);
 const [read,setRead]=useState(getRead);
 const [mobileOpen,setMobileOpen]=useState(false);
 const [activeFilter,setActiveFilter]=useState('all');
 const unread=(id:string)=>incoming(activities[id]||[]).filter(a=>!(read[id]||[]).includes(a.id)).length;
 const markRead=(id:string)=>setRead(old=>{const next={...old,[id]:incoming(activities[id]||[]).map(a=>a.id)};localStorage.setItem('visa-inbox-read-v1',JSON.stringify(next));return next});
 const matching=deals.filter(d=>{const q=query.trim().toLowerCase();const text=[d.name,d.phone,d.id,d.country,channelFor(d)].filter(Boolean).join(' ').toLowerCase();const digits=q.replace(/\D/g,'');const phone=(d.phone||'').replace(/\D/g,'');return (channel==='Все'||channelFor(d)===channel)&&(!q||text.includes(q)||(!/[\p{L}]/u.test(q)&&digits&&phone.includes(digits)))&&(!unreadOnly||unread(d.id)>0||d.id===activeId&&mobileOpen)&&(activeFilter==='all'||isOpenStage(d.stage))});
 const selected=matching.find(d=>d.id===activeId);
 const current=selected||matching[0];
 const select=(id:string)=>{onSelect(id);markRead(id);setMobileOpen(true)};
 const pending=current?tasks.filter(t=>taskMatches(t,current)&&!t.done):[];
 const unreadTotal=deals.reduce((n,d)=>n+unread(d.id),0);
 useEffect(()=>{if(!current&&mobileOpen)setMobileOpen(false)},[current,mobileOpen]);
 return <div className="inbox-page">
  <div className="inbox-connection"><span>Внешние каналы пока не подключены</span></div>
  <div className={'card inbox-grid '+(mobileOpen?'inbox-mobile-open':'')}>
   <section className="inbox-list"><div className="inbox-list-head"><div><h2>Входящие</h2><small>{deals.length} диалогов · {unreadTotal} новых сообщений</small></div><button className="icon-btn" title="Отметить все доступные сообщения прочитанными" aria-label="Отметить все прочитанными" onClick={()=>setRead(prev=>{const next={...prev};deals.forEach(d=>next[d.id]=incoming(activities[d.id]||[]).map(a=>a.id));localStorage.setItem('visa-inbox-read-v1',JSON.stringify(next));return next})}><CheckCheck size={19}/></button></div>
   <div className="inbox-search"><Search size={17}/><input aria-label="Поиск диалогов" placeholder="Имя, телефон, номер заявки" value={query} onChange={e=>setQuery(e.target.value)}/></div>
   <div className="inbox-channels"><button className={channel==='Все'?'active':''} onClick={()=>{setChannel('Все');setMobileOpen(false)}}>Все <b>{deals.length}</b></button>{channels.map(({name,Icon,color})=><button key={name} className={channel===name?'active':''} onClick={()=>{setChannel(name);setMobileOpen(false)}}><Icon size={14} style={{color}}/>{name} <b>{deals.filter(d=>channelFor(d)===name).length}</b></button>)}</div>
   <div className="inbox-list-filter"><button className={!unreadOnly?'active':''} onClick={()=>setUnreadOnly(false)}>Все диалоги</button><button className={unreadOnly?'active':''} onClick={()=>{setUnreadOnly(true);setMobileOpen(false)}}>Непрочитанные <b>{unreadTotal}</b></button></div>
   <div className="inbox-list-footer"><span>{matching.length} диалогов</span><select aria-label="Статус диалогов" value={activeFilter} onChange={e=>setActiveFilter(e.target.value)}><option value="all">Все заявки</option><option value="active">В работе</option></select></div>
   <div className="inbox-threads">{matching.map(d=>{const last=messages(activities[d.id]||[]).at(-1),n=unread(d.id);return <button key={d.id} className={'inbox-thread '+(current?.id===d.id?'active':'')} onClick={()=>select(d.id)}><div className="inbox-thread-avatar"><Avatar name={d.name}/>{n>0&&<span className="inbox-unread-dot"/>}</div><div className="inbox-thread-body"><div className="inbox-thread-title"><strong>{d.name}</strong><small>{last?.time||''}</small></div><div className="inbox-thread-preview">{last?.kind==='outgoing'?'Вы: ':''}{last?.text||'Переписка ещё не началась'}</div><div className="inbox-thread-meta"><ChannelBadge channel={channelFor(d)}/><small>{d.id}</small></div></div>{n>0&&<b className="inbox-unread-count">{n}</b>}</button>})}{!matching.length&&<div className="inbox-empty"><Inbox size={28}/><strong>Диалогов нет</strong><small>Измените фильтр или поисковый запрос.</small></div>}</div></section>
   <section className="inbox-message">{current?<><div className="inbox-dialog-toolbar"><button className="icon-btn inbox-back" onClick={()=>setMobileOpen(false)} aria-label="Назад к диалогам"><ChevronLeft size={20}/></button><ChannelBadge channel={channelFor(current)}/><button className="link" onClick={()=>onOpen(current,'Переписка')}>Открыть заявку </button></div><Conversation key={current.id} deal={current} items={activities[current.id]||[]} onAdd={(kind,text)=>{markRead(current.id);onAdd(current.id,kind,text)}} onLogCall={call=>onLogCall(current.id,call)}/></>:<div className="inbox-empty inbox-large-empty"><MessageCircle size={32}/><strong>Выберите диалог</strong><small>Здесь появится история общения с клиентом.</small></div>}</section>
   {current&&<aside className="inbox-context"><div className="inbox-context-head"><Avatar name={current.name}/><h2>{current.name}</h2><small>{current.phone||'Телефон не указан'}</small></div><div className="inbox-context-section"><h3>Текущая заявка</h3><div className="inbox-context-deal"><strong>{current.flag} {current.country} · {current.visa}</strong><small>{current.id} · {current.people} чел.</small><Badge stage={current.stage}/></div><button className="btn primary inbox-full-btn" onClick={()=>onOpen(current)}>Карточка заявки </button></div><div className="inbox-context-section"><h3>Информация</h3><dl><div><dt>Менеджер</dt><dd>{current.manager||'Не назначен'}</dd></div><div><dt>Город</dt><dd>{current.city}</dd></div><div><dt>Стоимость</dt><dd>{currency(current.amount)}</dd></div><div><dt>Оплачено</dt><dd className="green">{currency(current.paid)}</dd></div><div><dt>Остаток</dt><dd>{currency(current.amount-current.paid)}</dd></div></dl></div><div className="inbox-context-section"><h3>Ближайшие задачи</h3>{pending.length?pending.map((t,i)=><div className="inbox-context-task" key={t.id||i}><Clock size={15}/><div><strong>{t.name}</strong><small>{t.time}</small></div></div>):<small>Активных задач нет.</small>}<button className="link" onClick={()=>onOpen(current,'Задачи')}>Открыть задачи </button></div><div className="inbox-context-section"><button className="link" onClick={()=>onOpen(current,'Документы')}><FileText size={16}/> Документы заявки </button></div></aside>}
  </div>
 </div>
}
