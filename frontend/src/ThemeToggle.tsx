import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';

const initialDark=()=>{try{return JSON.parse(localStorage.getItem('sfera-dark-theme')??'false') as boolean}catch{return false}};
export function ThemeToggle(){
 const[dark,setDark]=useState(initialDark);const[target,setTarget]=useState<HTMLElement|null>(null);
 useEffect(()=>{document.body.classList.toggle('dark',dark);localStorage.setItem('sfera-dark-theme',JSON.stringify(dark))},[dark]);
 useEffect(()=>{const locate=()=>setTarget(document.querySelector<HTMLElement>('.settings-list'));locate();const observer=new MutationObserver(locate);observer.observe(document.body,{childList:true,subtree:true});return()=>observer.disconnect()},[]);
 if(!target)return null;return createPortal(<label className="theme-setting"><span><b>Тёмная тема</b><small>Использовать тёмное оформление интерфейса</small></span><input aria-label="Тёмная тема" type="checkbox" checked={dark} onChange={event=>setDark(event.target.checked)}/></label>,target);
}
