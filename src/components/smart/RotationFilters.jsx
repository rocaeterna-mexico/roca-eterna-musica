import { useMemo } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Select } from "../ui/Field";
import { RotationHint } from "./RotationHint";
import { dayRange, defaultRotation, rotationHistory, serviceNames } from "../../services/rotationFilter";

const periods = [
  ["","Todos los cantos"],["recent","Últimos 30 días"],["rest","Más de 30 días o sin registro"],
  ...Array.from({length:12},(_,i)=>[String(i+1),i===0?"Hace 1 mes":i===11?"Hace 12 meses o más":"Hace "+(i+1)+" meses"]),
  ["without","Sin historial"],["with","Con historial"]
];

export function useRotationHistory(songs,schedules,current,scope,now){
  return useMemo(()=>rotationHistory(songs,schedules,current,scope,now),
    [songs,schedules,current.id,current.date,current.time,scope,now]);
}

export function RotationFilters({value,onChange,count,showSort=true,children,moreActive=false}) {
  const {scope,period,sort,longer}=value;
  const range=dayRange(value);
  const update=patch=>onChange({...value,...patch});
  const sortLabel={az:"A–Z",old:"Mayor descanso",recent:"Más recientes"}[sort];
  const summary=[serviceNames[scope],period && periods.find(([v])=>v===period)?.[1]+(longer && period!=="12"?" o más":""),showSort && sortLabel].filter(Boolean).join(" · ");
  return <details className="my-2 rounded-xl border border-ink/10 px-3 text-sm text-ink dark:border-white/15 dark:!text-white">
    <summary className="cursor-pointer py-3 font-semibold">
      <SlidersHorizontal size={15} className="mr-2 inline"/>{children ? "Filtros de rotación, tema y tono" : "Filtros de rotación"}{moreActive && " · activos"}
      {summary && <span className="mt-1 block text-xs font-medium">{summary} · {count} {count===1?"canto":"cantos"}</span>}
    </summary>
    <div className="grid gap-2 pb-3">
      <label>Historial
        <Select aria-label="Historial de rotación" value={scope} onChange={e=>update({scope:e.target.value})}>
          <option value="">Todos los servicios</option>
          {Object.entries(serviceNames).map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </Select>
      </label>
      <label>Última vez
        <Select aria-label="Última vez" value={period} onChange={e=>update({period:e.target.value,longer:false})}>
          {periods.map(([key,label])=><option key={key} value={key}>{label}</option>)}
        </Select>
      </label>
      {range && <div className="flex flex-wrap items-center justify-between gap-1">
        {period!=="12" && <label className="inline-flex min-h-9 items-center gap-2"><input type="checkbox" checked={longer} onChange={e=>update({longer:e.target.checked})}/>O más tiempo</label>}
        <span className="text-xs">{range[0]}{range[1]===Infinity?" días o más":"–"+range[1]+" días"}</span>
      </div>}
      {showSort && <Select aria-label="Orden de rotación" value={sort} onChange={e=>update({sort:e.target.value})}>
        <option value="default">Orden habitual</option><option value="az">Título A–Z</option>
        <option value="old">Más tiempo sin cantar</option><option value="recent">Más recientes</option>
      </Select>}
      <div className="flex items-center justify-between gap-3 text-xs">
        <span>Solo servicios terminados. Se excluye Jóvenes.</span>
        {summary && !children && <button type="button" className="py-2 font-semibold underline" onClick={()=>onChange(defaultRotation)}>Limpiar</button>}
      </div>
    </div>
    {children}
  </details>;
}

export function RotationDates({id,history,scope,latest,nearby}){
  const general=history.general.get(id);
  const previous=latest?.get(id);
  const specific=history.scoped.get(id);
  const same=specific?.service===general?.service;
  return <span className="block">
    {scope && !same && <RotationHint prefix={serviceNames[scope]} use={specific} compact/>}
    <RotationHint prefix={scope ? same ? serviceNames[scope]+" y general" : "General" : ""}
      use={general} nearby={nearby?.get(id)} compact={scope && same}/>
    {previous?.planned && <RotationHint prefix="En agenda" use={previous}/>}
  </span>;
}
