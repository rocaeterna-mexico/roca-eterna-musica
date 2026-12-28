import { getPastSchedules, inferServiceType } from "./dateUtils.js";
import { previousUses } from "./planning.js";
import { normalizeSearchText } from "./songUtils.js";

export const defaultRotation = { scope:"", period:"", longer:false, sort:"default" };
export const serviceNames = {
  "miercoles-oracion":"Miércoles",
  "domingo-manana":"Domingo AM",
  "domingo-tarde":"Domingo PM"
};

function typeOfService(service) {
  const key = normalizeSearchText(service.serviceType || service.serviceLabel || service.type || "").replace(/[^a-z]/g,"");
  if (["miercoles","miercolesoracion","miercolesdeoracion"].includes(key)) return "miercoles-oracion";
  if (["domingoam","domingomanana"].includes(key)) return "domingo-manana";
  if (["domingopm","domingotarde"].includes(key)) return "domingo-tarde";
  return inferServiceType(service);
}

// An upcoming booking is still a warning, but it isn't a performance.
export function rotationHistory(songs, schedules, current, scope, now=new Date()) {
  const past = getPastSchedules(schedules, now);
  const general = previousUses(past,current,songs,now);
  const scoped = scope ? previousUses(past.filter(s=>typeOfService(s)===scope),current,songs,now) : general;
  return {general,scoped};
}

export function dayRange({period,longer}) {
  const months=Number(period);
  if (!Number.isInteger(months) || months<1 || months>12) return null;
  return [months*30, longer || months===12 ? Infinity : months*30+29];
}

export function matchesRotation(use, filter) {
  switch (filter.period) {
    case "": return true;
    case "without": return !use;
    case "with": return !!use;
    case "recent": return !!use && use.days<=30;
    case "rest": return !use || use.days>30;
    default: {
      const range=dayRange(filter);
      return !!use && !!range && use.days>=range[0] && use.days<=range[1];
    }
  }
}

export function filterSongs(songs, scoped, filter) {
  const rows=songs.filter(s=>matchesRotation(scoped.get(s.id),filter));
  return sortByRotation(rows, scoped, filter.sort);
}

export function sortByRotation(rows, scoped, sort) {
  if (sort==="default") return rows;
  const age=s=>scoped.get(s.id)?.days ?? Infinity;
  return rows.sort((a,b)=>{
    const delta=sort==="old" ? age(b)-age(a) : sort==="recent" ? age(a)-age(b) : 0;
    return delta || a.title.localeCompare(b.title,"es",{sensitivity:"base"});
  });
}
