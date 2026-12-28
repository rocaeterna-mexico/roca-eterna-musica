import {getDefaultServiceTime} from "./dateUtils.js";
import {normalizeSearchText} from "./songUtils.js";

export function serviceSlot(schedule) {
  if (!schedule?.date) return "";
  const raw=String(schedule.time || getDefaultServiceTime(schedule));
  const time=raw.match(/^(\d{1,2}):(\d{2})/);
  return time ? schedule.date+"-"+time[1].padStart(2,"0")+time[2] : "";
}

export function occupiedService(current, schedules) {
  const slot=serviceSlot(current);
  if(!slot) return null;
  return schedules.find(s=>s && (!current.id || current.id!==s.id) && !s.deleted &&
    !s.relatedEntityDeleted && s.active!==false &&
    !["cancelado","cancelada","cancelled","canceled","suspendida","suspendido"].includes(normalizeSearchText(s.status)) &&
    serviceSlot(s)===slot) || null;
}

export function scheduleCopy(source) {
  // Start a fresh plan. Leave follow-up, approval and performance data behind.
  const copy={date:"",status:"confirmed",generalNotes:"",sermonFocus:"",specialProgram:[]};
  for (const field of ["time","serviceType","serviceLabel","type","leader","isSpecialService"]) {
    if (source[field]!=null) copy[field]=source[field];
  }
  copy.songs=(source.songs||[]).map(entry=>({
    songId:entry.songId || "", titleSnapshot:entry.titleSnapshot || entry.title || "",
    keySnapshot:entry.keySnapshot || "", pdfUrl:entry.pdfUrl || "", notes:""
  }));
  return copy;
}

export function draftPrefix(user) {
  return "roca:service-draft:"+encodeURIComponent(user)+":";
}
export function readDrafts(storage,user) {
  const prefix=draftPrefix(user),rows=[];
  for(let i=0;i<storage.length;i++){
    const key=storage.key(i);
    if(!key?.startsWith(prefix)) continue;
    try {
      const row=JSON.parse(storage.getItem(key));
      if(row?.data && Array.isArray(row.data.songs)) rows.push({...row,key});
    } catch { /* A damaged entry must not hide other drafts. */ }
  }
  return rows.sort((a,b)=>b.changed-a.changed);
}

export function draftFields(schedule) {
  const data={};
  for(const field of ["id","date","serviceType","serviceLabel","type","leader","time","songs","generalNotes","sermonFocus","isSpecialService","specialProgram"]){
    if(schedule[field]!==undefined) data[field]=schedule[field];
  }
  return data;
}

export function draftVersion(schedule) {
  return JSON.stringify([schedule.updatedAt || "",schedule.status || "",draftFields(schedule)]);
}

export function serviceIssues(review){
  if(!review) return [];
  const missing=(review.alerts||[]).filter(a=>["PDF faltante","Tono faltante","Keynote pendiente"].includes(a.title));
  const groups=[];
  for(const [title,label] of [["PDF faltante","Sin PDF"],["Tono faltante","Sin tono"],["Keynote pendiente","Diapositivas pendientes"]]){
    const items=missing.filter(a=>a.title===title).map(a=>a.message);
    if(items.length) groups.push({label,items});
  }
  const rotation=review.groups?.find(group=>normalizeSearchText(group.title)==="rotacion");
  if(rotation?.items?.length) groups.push({label:"Repeticiones para revisar",items:rotation.items});
  return groups;
}
