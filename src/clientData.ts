import type { Deal } from './model';

export type Client = {
  id: string;
  name: string;
  phone: string;
  city: string;
  manager: string;
  source: string;
  createdAt: string;
};

export const demoPhones: Record<string,string> = {
  'VISA-0154': '+7 700 000 01 54',
  'VISA-0153': '+7 700 000 01 53',
  'VISA-0152': '+7 700 000 01 52',
  'VISA-0151': '+7 700 000 01 51',
  'VISA-0150': '+7 700 000 01 50',
  'VISA-0149': '+7 700 000 01 49',
  'VISA-0148': '+7 700 000 01 48',
  'VISA-0147': '+7 700 000 01 47',
  'VISA-0146': '+7 700 000 01 46',
  'VISA-0145': '+7 700 000 01 45'
};

const demoDates:Record<string,string> = {
  'VISA-0154':'2026-12-27','VISA-0153':'2026-12-27','VISA-0152':'2026-12-26','VISA-0151':'2026-12-26',
  'VISA-0150':'2026-12-25','VISA-0149':'2026-12-25','VISA-0148':'2026-12-24','VISA-0147':'2026-12-24',
  'VISA-0146':'2026-12-23','VISA-0145':'2026-12-22','VISA-0108':'2026-06-15'
};

export const normalizeName = (value:string) => value.toLowerCase().replace(/ё/g,'е').trim().replace(/\s+/g,' ');
export function normalizePhone(value:string) {
  const digits=value.replace(/\D/g,'');
  if(digits.length===11&&digits.startsWith('8')) return '7'+digits.slice(1);
  if(digits.length===10) return '7'+digits;
  return digits;
}
export function matchesClient(client: Client, query: string) {
  const text=normalizeName(query);
  if(!text) return true;
  if(text.split(' ').every(word=>normalizeName(client.name).includes(word))) return true;
  const digits=normalizePhone(query);
  return digits.length>0&&!/[\p{L}]/u.test(query)&&normalizePhone(client.phone).includes(digits);
}
export function makeClient(deal: Deal, id = 'CL-'+crypto.randomUUID()): Client {
  return {id,name:deal.name,phone:deal.phone||'',city:deal.city,manager:deal.manager,source:deal.source,createdAt:deal.createdAt||deal.date};
}
export function migrateClients(rawDeals: Deal[], rawClients: Client[]) {
  const clients=[...rawClients];
  const deals=rawDeals.map(raw=>{
    const deal={...raw,phone:raw.phone||demoPhones[raw.id]||'',createdAt:raw.createdAt||demoDates[raw.id]};
    let client=clients.find(c=>c.id===deal.clientId);
    if(!client){
      client=clients.find(c=>normalizeName(c.name)===normalizeName(deal.name)&&normalizePhone(c.phone)===normalizePhone(deal.phone||'')&&(!!c.phone||c.id==='CL-'+deal.id));
    }
    if(!client){
      client=makeClient(deal,deal.clientId||'CL-'+deal.id);
      clients.push(client);
    }else if(deal.createdAt&&(!/^\d{4}-\d{2}-\d{2}$/.test(client.createdAt)||deal.createdAt<client.createdAt)){
      const earlier={...client,createdAt:deal.createdAt};
      clients[clients.indexOf(client)]=earlier;
      client=earlier;
    }
    return {...deal,clientId:client.id,phone:client.phone||deal.phone};
  });
  return {deals,clients};
}

export function clientDeals(deals:Deal[],clientId:string) {
  return deals.filter(d=>d.clientId===clientId).sort((a,b)=>(b.createdAt||'').localeCompare(a.createdAt||''));
}

export const documentTypes=['Паспорт','Анкета','Фотография','Справка с места работы','Подтверждение финансов'];
