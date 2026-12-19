import { useEffect, useId, useRef, useState } from 'react';

type Directory = Record<string, Record<string, string[]>>;
type Suggestion = {name:string;city:string};
const normalize = (s:string) => s.normalize('NFD').replace(/\p{M}/gu,'')
  .toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
let sectorDirectory: Promise<Directory> | undefined;

export function CheckoutSector({value,province,city,onChange,onChoose}:{
  value:string;province:string;city:string;onChange:(value:string)=>void;onChoose:(item:Suggestion)=>void;
}){
  const id=useId(), listId=id+'-options', list=useRef<HTMLUListElement>(null);
  const [directory,setDirectory]=useState<Directory|null>(null);
  const [open,setOpen]=useState(false), [active,setActive]=useState(-1);
  useEffect(()=>{
    if(!open||directory)return;
    let keep=true;
    sectorDirectory ??= import('../data/rd-sectors.json').then(data=>data.default as Directory);
    void sectorDirectory.then(data=>{if(keep)setDirectory(data);},()=>{sectorDirectory=undefined;});
    return()=>{keep=false;};
  },[open,directory]);
  const needle=normalize(value);
  const currentCity=normalize(city);
  const towns=directory?.[province];
  const options=towns ? Object.entries(towns).flatMap(([city,names])=>names.flatMap(name=>{
    const n=normalize(name);
    if(needle&&!n.includes(needle)) return [];
    return [{name,city,score:(n===needle?4:n.startsWith(needle)?2:0)+(currentCity===normalize(city)?1:0)}];
  })).sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name,'es')).slice(0,10) : [];
  const visible=open&&options.length>0;
  useEffect(()=>{if(visible&&active>=0)list.current?.children[active]?.scrollIntoView({block:'nearest'});},[active,visible]);
  const pick=(item:Suggestion)=>{onChoose(item);setOpen(false);setActive(-1);};
  return <div className="co-field checkout-sector">
    <label htmlFor={id}>Sector (opcional)</label>
    <input id={id} name="sector" autoComplete="off" role="combobox" aria-autocomplete="list"
      aria-expanded={visible} aria-controls={listId} aria-activedescendant={visible&&active>=0&&options[active]?listId+'-'+active:undefined}
      maxLength={130} value={value} placeholder="Busca o escribe tu sector"
      onFocus={()=>{setOpen(true);setActive(-1);}} onBlur={()=>{setOpen(false);setActive(-1);}}
      onChange={e=>{onChange(e.target.value);setOpen(true);setActive(-1);}}
      onKeyDown={e=>{
        if(e.key==='Escape'&&visible){e.preventDefault();setOpen(false);setActive(-1);}
        else if((e.key==='ArrowDown'||e.key==='ArrowUp')&&options.length){
          e.preventDefault();setOpen(true);
          setActive(i=>i<0?(e.key==='ArrowDown'?0:options.length-1):(i+(e.key==='ArrowDown'?1:-1)+options.length)%options.length);
        } else if(e.key==='Enter'&&visible&&options[active]){e.preventDefault();pick(options[active]);}
      }}/>
    <ul ref={list} id={listId} role="listbox" aria-label="Sectores sugeridos" hidden={!visible}>
      {visible&&options.map((option,i)=><li key={option.city+':'+option.name} role="option" id={listId+'-'+i}
        aria-selected={active===i} onPointerDown={e=>e.preventDefault()} onClick={()=>pick(option)}>
        <span>{option.name}</span><small>{option.city}</small>
      </li>)}
    </ul>
  </div>;
}
