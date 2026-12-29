import {defaultPipeline,type PipelineStage,type Deal} from './model';
import {documentTypes} from './clientData';
export type ServicePackage={id:string;name:string;description:string;price:number;active:boolean;allowInstallments:boolean};
export type VisaType={id:string;country:string;name:string;active:boolean};
export type DocumentTemplate={id:string;country:string;visa:string;name:string;items:string[];active:boolean};
export type ContractTemplate={id:string;name:string;body:string;active:boolean};
export type Integration={channel:string;account:string;enabled:boolean;notes:string};
export type CompanySettings={name:string;city:string;email:string;phone:string;currency:string;language:string;packages:ServicePackage[];visaTypes:VisaType[];pipeline:PipelineStage[];documentTemplates:DocumentTemplate[];contractTemplates:ContractTemplate[];integrations:Integration[]};
const countries=['Италия','США','Франция','Германия','Испания','Канада','Великобритания'];
const visaNames=['Туристическая','Учебная','Гостевая','Рабочая'];
export const placeholders:Record<string,string>={'{{company}}':'Название компании','{{client}}':'ФИО клиента','{{phone}}':'Телефон клиента','{{country}}':'Страна назначения','{{visa}}':'Тип визы','{{people}}':'Количество заявителей','{{package}}':'Пакет услуг','{{amount}}':'Стоимость','{{discount}}':'Скидка','{{paid}}':'Оплачено','{{balance}}':'Остаток','{{schedule}}':'График платежей','{{number}}':'Номер договора','{{date}}':'Дата договора','{{branch}}':'Филиал'};
const initialContract='ДОГОВОР ОКАЗАНИЯ УСЛУГ № {{number}}\nДата: {{date}}\n\nИсполнитель: {{company}}\nКлиент: {{client}}\nТелефон: {{phone}}\nФилиал: {{branch}}\n\nСведения об услуге\nСтрана назначения: {{country}}\nТип визы: {{visa}}\nКоличество заявителей: {{people}}\nПакет: {{package}}\n\nСтоимость: {{amount}}\nСкидка: {{discount}}\nОплачено: {{paid}}\nОстаток: {{balance}}\nГрафик платежей: {{schedule}}\n\nПодпись исполнителя: __________________\nПодпись клиента: __________________';
export const defaultCompanySettings:CompanySettings={
 name:'Visa Travel',city:'Алматы',email:'',phone:'',currency:'KZT',language:'Русский',
 packages:[
  {id:'standard',name:'Стандарт',price:50000,description:'Консультация и заполнение анкеты',active:true,allowInstallments:false},
  {id:'premium',name:'Премиум',price:100000,description:'Подготовка документов и запись на подачу',active:true,allowInstallments:false},
  {id:'lux',name:'Люкс',price:150000,description:'Полное визовое сопровождение',active:true,allowInstallments:false}
 ],
 visaTypes:countries.flatMap((country,i)=>visaNames.map((name,j)=>({id:'visa-'+i+'-'+j,country,name,active:true}))),
 pipeline:defaultPipeline.map(s=>({...s})),
 documentTemplates:[{id:'general-docs',country:'',visa:'',name:'Базовый список документов',items:[...documentTypes],active:true}],
 contractTemplates:[{id:'contract-default',name:'Договор визового сопровождения',body:initialContract,active:true}],
 integrations:['WhatsApp','Telegram','Instagram','TikTok','Телефония','Оплата подписки','ИИ'].map(channel=>({channel,account:'',enabled:false,notes:''}))
};
export const checklistFor=(settings:CompanySettings,country:string,visa:string)=>{
 const active=settings.documentTemplates.filter(t=>t.active&&(!t.country||t.country===country)&&(!t.visa||t.visa===visa));
 const score=(t:DocumentTemplate)=>Number(!!t.country)+Number(!!t.visa);
 const template=active.slice().reverse().sort((a,b)=>score(b)-score(a))[0];
 return [...(template?.items||documentTypes)];
};
export const availableCountries=(settings:CompanySettings)=>[...new Set(settings.visaTypes.filter(t=>t.active).map(t=>t.country))].sort((a,b)=>a.localeCompare(b,'ru'));
export const availableVisaTypes=(settings:CompanySettings,country:string)=>[...new Set(settings.visaTypes.filter(t=>t.active&&t.country===country).map(t=>t.name))];
export const documentsForDeal=(deal:Deal)=>deal.documentChecklist||documentTypes;
