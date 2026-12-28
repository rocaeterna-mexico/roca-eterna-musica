import test from "node:test";
import assert from "node:assert/strict";
import { defaultRotation, filterSongs, matchesRotation, rotationHistory } from "./rotationFilter.js";

const songs=[{id:"a",title:"Vida"},{id:"b",title:"Árbol"},{id:"c",title:"Cielo"}];
const service=(date,serviceType,id="a",time="11:00")=>({
  id:date+time,date,time,serviceType,songs:[{songId:id}]
});
const target={date:"2026-06-17",time:"19:00",id:"edited"};
const now=new Date(2026,5,10,12);
const services=[
  service("2026-02-11","miercoles-oracion"),
  service("2026-06-07","domingo-manana"),
  service("2026-06-07","domingo_pm","b","17:00"),
  service("2026-05-27","Miércoles de oración","b"),
  service("2026-06-14","domingo-manana"),
  service("2026-06-03","Jóvenes"),
  {...service("2026-05-20","miercoles-oracion"),status:"cancelado"},
  {...service("2026-05-13","miercoles-oracion"),id:"edited"},
  {...service("2026-05-06","miercoles-oracion"),deleted:true}
];

test("Un miércoles puede tener más descanso que el historial general",()=>{
  const {scoped,general}=rotationHistory(songs,services,target,"miercoles-oracion",now);
  assert.equal(scoped.get("a").days,126);
  assert.equal(general.get("a").days,10);
  assert.equal(scoped.get("b").days,21);
  assert.equal(scoped.has("c"),false);
  assert.deepEqual(filterSongs(songs,scoped,{...defaultRotation,period:"4"}),[songs[0]]);
  assert.deepEqual(filterSongs(songs,scoped,{...defaultRotation,period:"without"}),[songs[2]]);
  assert.deepEqual(filterSongs(songs,scoped,{...defaultRotation,sort:"old"}).map(x=>x.id),["c","a","b"]);
  assert.deepEqual(filterSongs(songs,scoped,{...defaultRotation,sort:"az"}).map(x=>x.id),["b","c","a"]);
});

test("Domingo AM y PM se separan y al editar se omiten fechas posteriores",()=>{
  const read=(scope,date)=>rotationHistory(songs,services,{...target,date},scope,now).scoped;
  assert.deepEqual([...read("domingo-manana",target.date).keys()],["a"]);
  assert.deepEqual([...read("domingo-tarde",target.date).keys()],["b"]);
  assert.equal(read("domingo-tarde","2026-06-06").size,0);
});

test("Meses en bloques de 30 días, límite abierto desde 12 y sin historial explícito",()=>{
  const match=(period,days,longer=false)=>matchesRotation(days==null?null:{days},{period,longer});
  for(let month=1;month<=12;month++){
    const value=String(month);
    assert.ok(!match(value,month*30-1));
    assert.ok(match(value,month*30));
    assert.ok(match(value,month*30+29));
    assert.equal(match(value,month*30+30),month===12);
    assert.ok(match(value,month*30+30,true));
    assert.ok(!match(value,null,true));
  }
  assert.ok(match("recent",30) && !match("recent",31) && !match("recent",null));
  assert.ok(match("rest",31) && match("rest",null) && !match("rest",30));
});
