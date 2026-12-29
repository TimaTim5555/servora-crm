export type EmployeeRole='Владелец'|'РОП'|'Менеджер';
export type EmployeeAccess='clients'|'messages'|'calendar'|'tasks'|'finance'|'analytics'|'assign';
export type Employee={id:string;name:string;email:string;phone:string;role:EmployeeRole;branch:string;active:boolean;access:Record<EmployeeAccess,boolean>};
export const accessLabels:Record<EmployeeAccess,string>={clients:'Клиентская база',messages:'Сообщения',calendar:'Календарь',tasks:'Задачи',finance:'Финансовый раздел',analytics:'Аналитика',assign:'Распределение заявок'};
export function roleAccess(role:EmployeeRole):Employee['access']{
 return {clients:true,messages:true,calendar:true,tasks:true,finance:true,analytics:true,assign:role!=='Менеджер'};
}
export const seedEmployees:Employee[]=[
 {id:'owner',name:'Айдана',email:'',phone:'',role:'Владелец',branch:'Алматы',active:true,access:roleAccess('Владелец')},
 {id:'rop',name:'Руководитель отдела',email:'',phone:'',role:'РОП',branch:'Алматы',active:true,access:roleAccess('РОП')},
 {id:'manager-1',name:'Алина',email:'',phone:'',role:'Менеджер',branch:'Алматы',active:true,access:roleAccess('Менеджер')},
 {id:'manager-2',name:'Руслан',email:'',phone:'',role:'Менеджер',branch:'Алматы',active:true,access:roleAccess('Менеджер')},
 {id:'manager-3',name:'Диана',email:'',phone:'',role:'Менеджер',branch:'Алматы',active:true,access:roleAccess('Менеджер')}
];
export const pageAccess:Record<string,EmployeeAccess>={'Клиенты':'clients','Сообщения':'messages','Календарь':'calendar','Задачи':'tasks','Финансы':'finance','Аналитика':'analytics'};
