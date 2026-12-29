import {useEffect,useRef,useState} from 'react';
import './dashboard-motion.css';

const numberFormat=new Intl.NumberFormat('ru-RU',{maximumFractionDigits:3});
export function AnimatedMetricValue({value,className='',format}:{value:number|string;className?:string;format?:(value:number)=>string}){
 const text=String(value);const suffix=text.includes('₸')?' ₸':text.includes('%')?'%':'';
 const cleaned=text.replace(/[\s₸%]/g,'').replace('−','-').replace(',','.');const target=Number(cleaned);const valid=cleaned!==''&&Number.isFinite(target);
 const targetText=format&&valid?format(target):typeof value==='number'?numberFormat.format(value):text;
 const precision=Math.min(3,cleaned.split('.')[1]?.length||0);const scale=10**precision;
 const initial=valid&&(document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches)?target:0;
 const [display,setDisplay]=useState(initial);const latest=useRef(initial);
 useEffect(()=>{if(!valid)return;const settle=()=>{latest.current=target;setDisplay(target)};if(document.hidden||window.matchMedia('(prefers-reduced-motion: reduce)').matches){settle();return}const from=latest.current;if(from===target)return;const start=performance.now();let frame=0;const animate=(now:number)=>{const progress=Math.min(1,(now-start)/420);const eased=1-Math.pow(1-progress,3);const next=Math.round((from+(target-from)*eased)*scale)/scale;latest.current=next;setDisplay(next);if(progress<1)frame=requestAnimationFrame(animate)};frame=requestAnimationFrame(animate);const finish=()=>{cancelAnimationFrame(frame);settle()};const timer=window.setTimeout(finish,460);const visibility=()=>{if(document.hidden)finish()};document.addEventListener('visibilitychange',visibility);return()=>{cancelAnimationFrame(frame);window.clearTimeout(timer);document.removeEventListener('visibilitychange',visibility)}},[target,valid,scale]);
 return <strong aria-label={targetText} className={'animated-metric-number '+className}><span aria-hidden="true">{!valid||display===target?targetText:format?format(display):numberFormat.format(display)+suffix}</span></strong>;
}
